import { describe, expect, it, vi } from "vitest";

import {
  handleCreateTemporaryEstimatePdf,
  handleGetTemporaryEstimatePdf,
  purgeExpiredTemporaryPdfs,
  type TemporaryPdfDependencies,
  type TemporaryPdfStore,
} from "../../lib/server/temporary-pdf-api";
import type { EstimateCreatePayload } from "../../lib/server/estimate-api";

const estimate: EstimateCreatePayload = {
  locale: "en",
  project: { area: "20", city: "tbilisi", condition: "new" },
  rooms: [],
  selections: [{ scopeId: "project", itemId: "AR-001", quantity: "20", provenance: "manual", sourceItemIds: [] }],
  needsReview: [],
  existingPlumbingPoints: {},
};

function setup(now = new Date("2026-08-26T10:00:00.000Z")) {
  const files = new Map<string, Uint8Array>();
  const store: TemporaryPdfStore = {
    put: vi.fn(async (pathname, bytes) => { files.set(pathname, bytes); }),
    get: vi.fn(async (pathname) => files.get(pathname) ?? null),
    delete: vi.fn(async (pathname) => { files.delete(pathname); }),
  };
  const dependencies: TemporaryPdfDependencies = {
    store,
    now: () => now,
    createToken: () => "abcdefghijklmnopqrstuvwxyzABCDEF",
    getOfficialRate: vi.fn(async () => ({
      gelPerUsd: "2.6281",
      source: "National Bank of Georgia",
      retrievedAt: now.toISOString(),
      validFor: "2026-08-26",
    })),
    buildPdf: vi.fn(async ({ customerName, propertyAddress }) =>
      new TextEncoder().encode(`%PDF-${customerName}-${propertyAddress}`)),
  };
  return { dependencies, files, store };
}

describe("temporary estimate PDF API", () => {
  it("creates a private seven-day PDF link without returning personal data", async () => {
    const { dependencies, files } = setup();
    const response = await handleCreateTemporaryEstimatePdf(
      new Request("https://homelikeme.vercel.app/api/estimate-pdfs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ estimate, customerName: "Nino", propertyAddress: "Tbilisi, Vake" }),
      }),
      dependencies,
    );

    expect(response.status).toBe(201);
    const body = await response.json() as Record<string, string>;
    expect(body.url).toMatch(/^https:\/\/homelikeme\.vercel\.app\/api\/estimate-pdfs\/pdf_[a-z0-9]+_[A-Za-z0-9_-]{32}$/);
    expect(body.expiresAt).toBe("2026-09-02T10:00:00.000Z");
    expect(JSON.stringify(body)).not.toContain("Nino");
    expect(JSON.stringify(body)).not.toContain("Vake");
    expect(files.size).toBe(1);
  });

  it("serves the PDF before expiry and deletes it after expiry", async () => {
    const active = setup();
    const createResponse = await handleCreateTemporaryEstimatePdf(
      new Request("https://homelikeme.vercel.app/api/estimate-pdfs", {
        method: "POST",
        body: JSON.stringify({ estimate, customerName: "Nino", propertyAddress: "Tbilisi, Vake" }),
      }),
      active.dependencies,
    );
    const token = new URL((await createResponse.json() as { url: string }).url).pathname.split("/").pop()!;

    const download = await handleGetTemporaryEstimatePdf(token, active.dependencies);
    expect(download.status).toBe(200);
    expect(download.headers.get("content-type")).toBe("application/pdf");
    expect(download.headers.get("cache-control")).toBe("private, no-store");

    const expiredDependencies = { ...active.dependencies, now: () => new Date("2026-09-02T10:00:00.001Z") };
    const expired = await handleGetTemporaryEstimatePdf(token, expiredDependencies);
    expect(expired.status).toBe(410);
    expect(active.store.delete).toHaveBeenCalledTimes(1);
  });

  it("expires the link at the exact seven-day boundary", async () => {
    const active = setup();
    const createResponse = await handleCreateTemporaryEstimatePdf(
      new Request("https://homelikeme.vercel.app/api/estimate-pdfs", {
        method: "POST",
        body: JSON.stringify({ estimate, customerName: "Nino", propertyAddress: "Tbilisi, Vake" }),
      }),
      active.dependencies,
    );
    const token = new URL((await createResponse.json() as { url: string }).url).pathname.split("/").pop()!;
    const boundaryDependencies = { ...active.dependencies, now: () => new Date("2026-09-02T10:00:00.000Z") };

    expect((await handleGetTemporaryEstimatePdf(token, boundaryDependencies)).status).toBe(410);
  });

  it("rejects missing customer name or property address", async () => {
    const { dependencies } = setup();
    const response = await handleCreateTemporaryEstimatePdf(
      new Request("https://homelikeme.vercel.app/api/estimate-pdfs", {
        method: "POST",
        body: JSON.stringify({ estimate, customerName: "", propertyAddress: "" }),
      }),
      dependencies,
    );
    expect(response.status).toBe(400);
  });

  it("rejects declared, streamed, and structurally excessive payloads before PDF work", async () => {
    const { dependencies } = setup();
    const declared = await handleCreateTemporaryEstimatePdf(
      new Request("https://homelikeme.vercel.app/api/estimate-pdfs", {
        method: "POST",
        headers: { "content-length": String(100 * 1024) },
        body: "{}",
      }),
      dependencies,
    );
    expect(declared.status).toBe(413);

    const streamed = await handleCreateTemporaryEstimatePdf(
      new Request("https://homelikeme.vercel.app/api/estimate-pdfs", {
        method: "POST",
        body: JSON.stringify({ padding: "x".repeat(100 * 1024) }),
      }),
      dependencies,
    );
    expect(streamed.status).toBe(413);

    const rooms = Array.from({ length: 31 }, (_, index) => ({
      id: `room-${index}`,
      name: "",
      type: "bedroom",
      isWetRoom: false,
      floorArea: "1",
      wallArea: "3",
      ceilingArea: "1",
      perimeter: "4",
    }));
    const excessive = await handleCreateTemporaryEstimatePdf(
      new Request("https://homelikeme.vercel.app/api/estimate-pdfs", {
        method: "POST",
        body: JSON.stringify({
          estimate: { ...estimate, rooms },
          customerName: "Nino",
          propertyAddress: "Tbilisi, Vake",
        }),
      }),
      dependencies,
    );
    expect(excessive.status).toBe(400);
    expect(dependencies.getOfficialRate).not.toHaveBeenCalled();
    expect(dependencies.buildPdf).not.toHaveBeenCalled();
  });

  it("purges only expired temporary PDFs during scheduled maintenance", async () => {
    const deleted: string[] = [];
    const expired = `temporary-estimates/pdf_${new Date("2026-08-25T10:00:00.000Z").getTime().toString(36)}_${"a".repeat(32)}.pdf`;
    const boundary = `temporary-estimates/pdf_${new Date("2026-08-26T10:00:00.000Z").getTime().toString(36)}_${"c".repeat(32)}.pdf`;
    const active = `temporary-estimates/pdf_${new Date("2026-08-27T10:00:00.000Z").getTime().toString(36)}_${"b".repeat(32)}.pdf`;
    const result = await purgeExpiredTemporaryPdfs(
      {
        list: async () => [expired, boundary, active, "temporary-estimates/unrelated.pdf"],
        delete: async (pathname) => { deleted.push(pathname); },
      },
      new Date("2026-08-26T10:00:00.000Z"),
    );
    expect(result).toEqual({ deleted: 2 });
    expect(deleted).toEqual([expired, boundary]);
  });
});
