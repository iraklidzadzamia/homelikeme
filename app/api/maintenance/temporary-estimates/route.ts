import { purgeExpiredTemporaryPdfs } from "../../../../lib/server/temporary-pdf-api";
import { vercelTemporaryPdfMaintenanceStore } from "../../../../lib/server/vercel-pdf-store";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401, headers: { "cache-control": "no-store" } });
  }
  try {
    return Response.json(await purgeExpiredTemporaryPdfs(vercelTemporaryPdfMaintenanceStore, new Date()), {
      headers: { "cache-control": "no-store" },
    });
  } catch {
    return Response.json({ error: "maintenance_failed" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
