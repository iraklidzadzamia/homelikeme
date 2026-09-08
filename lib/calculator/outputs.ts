import { CALCULATOR_COPY } from "./copy";
import { formatGel, parseGelPerUsd, parseQuantity } from "./money";
import { formatRoomDisplayName } from "./rooms";
import type { EstimateLine } from "./calculate";
import type { EstimateSnapshot, NeedsReviewEntry } from "./snapshot";
import type { CalculatorLocale, CatalogCategory } from "./types";

export const COMPANY_WHATSAPP_NUMBER = "995568100801";

export function formatEstimateDate(createdAt: string): string {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return createdAt.slice(0, 10);
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Tbilisi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

export function formatUsd(cents: number, alwaysDecimals = false): string {
  const decimals = alwaysDecimals || Math.abs(cents) % 100 !== 0 ? 2 : 0;
  return `USD ${(cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function roundRatio(numerator: bigint, denominator: bigint): number {
  if (denominator <= 0n) throw new RangeError("invalid_ratio");
  const value = (numerator + denominator / 2n) / denominator;
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError("money_too_large");
  return Number(value);
}

export function getEstimatePerM2(snapshot: EstimateSnapshot): { gelTetri: number; usdCents?: number } {
  const projectArea = parseQuantity(snapshot.project.area);
  if (projectArea <= 0) throw new RangeError("invalid_project_area");
  const gelTetri = roundRatio(BigInt(snapshot.totalTetri) * 1_000n, BigInt(projectArea));
  if (!snapshot.exchangeRate) return { gelTetri };
  const scaledRate = parseGelPerUsd(snapshot.exchangeRate.gelPerUsd);
  const usdCents = roundRatio(
    BigInt(snapshot.totalTetri) * 10_000_000n,
    BigInt(scaledRate) * BigInt(projectArea),
  );
  return { gelTetri, usdCents };
}

export function formatScopeName(snapshot: EstimateSnapshot, scopeId: string, locale: CalculatorLocale): string {
  if (scopeId === "project") return CALCULATOR_COPY[locale].result.projectScope;
  return formatRoomDisplayName(snapshot.rooms, scopeId, locale);
}

export function formatCategoryName(category: CatalogCategory, locale: CalculatorLocale): string {
  return CALCULATOR_COPY[locale].work.categories[category];
}

export function formatLineMath(line: EstimateLine, locale: CalculatorLocale): string {
  const unit = CALCULATOR_COPY[locale].work.units[line.unit];
  if (line.currency === "USD") {
    return `${line.quantity} ${unit} × ${formatUsd(line.unitPrice * 100)} = ${formatUsd(line.originalTotalMinor, true)} → ${formatGel(line.totalTetri, locale)}`;
  }
  if (line.heating?.kind === "sections") {
    const room = locale === "ka" ? `${line.heating.roomArea} მ² ოთახი` : locale === "ru" ? `помещение ${line.heating.roomArea} м²` : `${line.heating.roomArea} m² room`;
    const sections = locale === "ka"
      ? `საჭიროა ${line.heating.requiredSections} ${unit}`
      : locale === "ru" ? `нужно секций: ${line.heating.requiredSections}` : `${line.heating.requiredSections} sections required`;
    return `${room} → ${sections} × ${formatGel(line.unitPrice * 100, locale)} = ${formatGel(line.totalTetri, locale)}`;
  }
  return `${line.quantity} ${unit} × ${formatGel(line.unitPrice * 100, locale)} = ${formatGel(line.totalTetri, locale)}`;
}

export function formatReviewEntry(
  entry: NeedsReviewEntry,
  snapshot: EstimateSnapshot,
  locale: CalculatorLocale,
): string {
  const copy = CALCULATOR_COPY[locale];
  const scope = formatScopeName(snapshot, entry.scopeId, locale);
  if (entry.code === "demolition_manual_quote") return `${scope}: ${copy.result.demolitionReview}`;
  if (entry.category === "project") return `${scope}: ${entry.note || copy.result.manualReview}`;
  return `${scope} / ${formatCategoryName(entry.category, locale)}: ${entry.note || copy.result.manualReview}`;
}

function conditionLabel(snapshot: EstimateSnapshot, locale: CalculatorLocale): string {
  return CALCULATOR_COPY[locale].conditions[snapshot.project.condition];
}

function outputLines(snapshot: EstimateSnapshot, locale: CalculatorLocale): string[] {
  const copy = CALCULATOR_COPY[locale];
  const perM2 = getEstimatePerM2(snapshot);
  const lines = [
    copy.title,
    `ID: ${snapshot.calculationId}`,
    `${copy.result.calculationDate}: ${formatEstimateDate(snapshot.createdAt)}`,
    `${copy.result.area}: ${snapshot.project.area} m²`,
    `${copy.result.city}: ${copy.cities[snapshot.project.city]}`,
    `${copy.result.condition}: ${conditionLabel(snapshot, locale)}`,
    "",
    copy.result.byRoom,
    ...Object.entries(snapshot.scopeSubtotals).map(
      ([scopeId, total]) => `${formatScopeName(snapshot, scopeId, locale)}: ${formatGel(total, locale)}`,
    ),
    "",
    copy.result.byCategory,
    ...Object.entries(snapshot.categorySubtotals).map(
      ([category, total]) => `${formatCategoryName(category as CatalogCategory, locale)}: ${formatGel(total, locale)}`,
    ),
    "",
    copy.result.details,
    ...snapshot.lines.map(
      (line) => `${formatScopeName(snapshot, line.scopeId, locale)} — ${line.label[locale]}${line.variant[locale] ? ` — ${line.variant[locale]}` : ""}: ${formatLineMath(line, locale)}`,
    ),
    "",
    `${copy.result.grandTotal}: ${formatGel(snapshot.totalTetri, locale)}`,
    `${copy.result.gelPerM2}: ${formatGel(perM2.gelTetri, locale)}`,
    ...(typeof perM2.usdCents === "number" ? [`${copy.result.usdPerM2}: ${formatUsd(perM2.usdCents, true)}`] : []),
  ];

  if (snapshot.lines.some((line) => line.category === "heating")) {
    lines.push("", copy.heating.boilerNote);
  }

  if (snapshot.exchangeRate) {
    lines.push(
      `${copy.rate.label}: 1 USD = ${snapshot.exchangeRate.gelPerUsd} GEL · ${snapshot.exchangeRate.validFor} · ${snapshot.exchangeRate.source}`,
    );
  }

  if (snapshot.needsReview.length > 0) {
    lines.push(
      "",
      copy.summary.unresolved,
      ...snapshot.needsReview.map((entry) => formatReviewEntry(entry, snapshot, locale)),
    );
  }

  lines.push("", copy.result.preliminary);
  return lines;
}

export function formatEstimateDocument(snapshot: EstimateSnapshot, locale: CalculatorLocale = snapshot.locale): string {
  return outputLines(snapshot, locale).join("\n");
}

export function formatWhatsAppMessage(
  snapshot: EstimateSnapshot,
  locale: CalculatorLocale = snapshot.locale,
  shareUrl?: string,
): string {
  const message = outputLines(snapshot, locale);
  if (shareUrl) message.push("", `${CALCULATOR_COPY[locale].result.shareUrl}: ${shareUrl}`);
  return message.join("\n");
}

export function createWhatsAppUrl(message: string): string {
  return `https://wa.me/${COMPANY_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function formatPdfWhatsAppMessage({
  locale,
  customerName,
  propertyAddress,
  pdfUrl,
  expiresAt,
}: {
  locale: CalculatorLocale;
  customerName: string;
  propertyAddress: string;
  pdfUrl: string;
  expiresAt: string;
}): string {
  const expiry = formatEstimateDate(expiresAt);
  return locale === "ka"
    ? [
        "Home Like Me - რემონტის სმეტა",
        `დამკვეთი: ${customerName}`,
        `ობიექტის მისამართი: ${propertyAddress}`,
        `PDF სმეტა: ${pdfUrl}`,
        `ბმული მოქმედებს: ${expiry}-მდე`,
      ].join("\n")
    : locale === "ru" ? [
        "Home Like Me — смета на ремонт",
        `Клиент: ${customerName}`,
        `Адрес объекта: ${propertyAddress}`,
        `PDF со сметой: ${pdfUrl}`,
        `Ссылка действует до: ${expiry}`,
      ].join("\n")
    : [
        "Home Like Me - Renovation estimate",
        `Customer: ${customerName}`,
        `Property address: ${propertyAddress}`,
        `PDF estimate: ${pdfUrl}`,
        `Link valid until: ${expiry}`,
      ].join("\n");
}
