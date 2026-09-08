import type { Metadata } from "next";

import { CalculatorApp } from "../../../components/calculator/CalculatorApp";

export const metadata: Metadata = {
  title: "Renovation Calculator — Home Like Me",
  description: "Calculate a preliminary cost for renovation work and materials.",
  alternates: { canonical: "/en/calculator", languages: { ka: "/calculator", en: "/en/calculator", ru: "/ru/calculator" } },
};

export default function EnglishCalculatorPage() {
  return <CalculatorApp locale="en" />;
}
