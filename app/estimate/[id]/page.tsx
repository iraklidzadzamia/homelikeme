import type { Metadata } from "next";

import { PublicEstimate } from "../../../components/calculator/PublicEstimate";

export const metadata: Metadata = { title: "შენახული სმეტა — Home Like Me" };

export default async function GeorgianEstimatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PublicEstimate locale="ka" estimateId={id} />;
}
