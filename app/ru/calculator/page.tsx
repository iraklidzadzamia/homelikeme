import type { Metadata } from "next";

import { CalculatorApp } from "../../../components/calculator/CalculatorApp";

export const metadata: Metadata = {
  title: "Калькулятор ремонта — Home Like Me",
  description: "Рассчитайте предварительную стоимость ремонта, работ и материалов.",
  alternates: { canonical: "/ru/calculator", languages: { ka: "/calculator", en: "/en/calculator", ru: "/ru/calculator" } },
};

export default function RussianCalculatorPage() {
  return <CalculatorApp locale="ru" />;
}
