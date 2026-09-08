import type { Metadata } from "next";

import { PublicEstimate } from "../../../../components/calculator/PublicEstimate";

export const metadata: Metadata = { title: "Сохранённая смета — Home Like Me" };

export default async function RussianEstimatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PublicEstimate locale="ru" estimateId={id} />;
}
