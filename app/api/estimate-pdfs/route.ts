import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { fetchOfficialUsdRate } from "../../../lib/calculator/exchange-rate";
import { createEstimatePdf } from "../../../lib/server/estimate-pdf";
import { handleCreateTemporaryEstimatePdf } from "../../../lib/server/temporary-pdf-api";
import { vercelTemporaryPdfStore } from "../../../lib/server/vercel-pdf-store";

export const runtime = "nodejs";

function createToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export async function POST(request: Request): Promise<Response> {
  return handleCreateTemporaryEstimatePdf(request, {
    store: vercelTemporaryPdfStore,
    now: () => new Date(),
    createToken,
    getOfficialRate: fetchOfficialUsdRate,
    buildPdf: async (input) => {
      const [georgianFont, unicodeFont] = await Promise.all([
        readFile(join(process.cwd(), "public/fonts/sanet-georgian.otf")),
        readFile(join(process.cwd(), "public/fonts/noto-sans-regular.ttf")),
      ]);
      return createEstimatePdf({ ...input, georgianFont, unicodeFont });
    },
  });
}
