export async function POST(): Promise<Response> {
  return Response.json(
    { error: "durable_storage_unavailable" },
    { status: 503, headers: { "cache-control": "no-store" } },
  );
}
