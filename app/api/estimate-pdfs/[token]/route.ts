import { handleGetTemporaryEstimatePdf } from "../../../../lib/server/temporary-pdf-api";
import { vercelTemporaryPdfStore } from "../../../../lib/server/vercel-pdf-store";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> {
  return handleGetTemporaryEstimatePdf((await params).token, {
    store: vercelTemporaryPdfStore,
    now: () => new Date(),
  });
}
