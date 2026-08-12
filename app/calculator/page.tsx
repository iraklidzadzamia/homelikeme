import type { Metadata } from "next";

import { CalculatorApp } from "../../components/calculator/CalculatorApp";

export const metadata: Metadata = {
  title: "რემონტის კალკულატორი — Home Like Me",
  description: "გამოთვალეთ რემონტის სამუშაოებისა და მასალების წინასწარი ღირებულება.",
};

export default function GeorgianCalculatorPage() {
  return <CalculatorApp locale="ka" />;
}
