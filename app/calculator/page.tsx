import type { Metadata } from "next";

import { CalculatorApp } from "../../components/calculator/CalculatorApp";

export const metadata: Metadata = {
  title: "რემონტის კალკულატორი — Home Like Me",
  description: "გამოთვალეთ რემონტის სამუშაოებისა და მასალების წინასწარი ღირებულება.",
  alternates: { canonical: "/calculator", languages: { ka: "/calculator", en: "/en/calculator", ru: "/ru/calculator" } },
};

export default function GeorgianCalculatorPage() {
  return <CalculatorApp locale="ka" />;
}
