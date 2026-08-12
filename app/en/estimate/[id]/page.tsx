import type { Metadata } from "next";

import { PublicEstimate } from "../../../../components/calculator/PublicEstimate";

export const metadata: Metadata = { title: "Saved estimate — Home Like Me" };

export default async function EnglishEstimatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PublicEstimate locale="en" estimateId={id} />;
}
