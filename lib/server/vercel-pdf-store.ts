import { Buffer } from "node:buffer";

import { del, get, list, put } from "@vercel/blob";

import type { TemporaryPdfMaintenanceStore, TemporaryPdfStore } from "./temporary-pdf-api";

async function streamBytes(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    length += value.byteLength;
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

export const vercelTemporaryPdfStore: TemporaryPdfStore = {
  async put(pathname, bytes) {
    await put(pathname, Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: false,
      contentType: "application/pdf",
      cacheControlMaxAge: 60,
    });
  },
  async get(pathname) {
    const result = await get(pathname, { access: "private", useCache: false });
    return result?.statusCode === 200 ? streamBytes(result.stream) : null;
  },
  async delete(pathname) {
    await del(pathname);
  },
};

export const vercelTemporaryPdfMaintenanceStore: TemporaryPdfMaintenanceStore = {
  async list() {
    const pathnames: string[] = [];
    let cursor: string | undefined;
    do {
      const result = await list({ prefix: "temporary-estimates/", cursor, limit: 1_000 });
      pathnames.push(...result.blobs.map((blob) => blob.pathname));
      cursor = result.hasMore ? result.cursor : undefined;
    } while (cursor);
    return pathnames;
  },
  delete: vercelTemporaryPdfStore.delete,
};
