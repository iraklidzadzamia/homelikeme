import type { Metadata } from "next";

import { CalculatorApp } from "../../../components/calculator/CalculatorApp";

export const metadata: Metadata = {
  title: "Renovation Calculator — Home Like Me",
  description: "Calculate a preliminary cost for renovation work and materials.",
};

export default function EnglishCalculatorPage() {
  return <CalculatorApp locale="en" />;
}
