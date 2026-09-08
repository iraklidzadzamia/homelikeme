import { Buffer } from "node:buffer";

import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from "pdf-lib";

import { CALCULATOR_COPY } from "../calculator/copy";
import { formatGel } from "../calculator/money";
import {
  formatEstimateDate,
  formatCategoryName,
  formatLineMath,
  formatScopeName,
  formatUsd,
  getEstimatePerM2,
} from "../calculator/outputs";
import type { EstimateSnapshot } from "../calculator/snapshot";
import type { CalculatorLocale } from "../calculator/types";

export interface CreateEstimatePdfInput {
  snapshot: EstimateSnapshot;
  locale: CalculatorLocale;
  customerName: string;
  propertyAddress: string;
  georgianFont: Uint8Array;
  unicodeFont: Uint8Array;
}

export interface EstimatePdfViewModel {
  catalogVersion: string;
  categoryRows: readonly { category: string; label: string; totalTetri: number }[];
}

export function createEstimatePdfViewModel(
  snapshot: EstimateSnapshot,
  locale: CalculatorLocale,
): EstimatePdfViewModel {
  return {
    catalogVersion: snapshot.catalogVersion,
    categoryRows: Object.entries(snapshot.categorySubtotals).map(([category, totalTetri]) => ({
      category,
      label: formatCategoryName(category as keyof typeof CALCULATOR_COPY.en.work.categories, locale),
      totalTetri,
    })),
  };
}

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 44;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const DARK = rgb(0.07, 0.085, 0.08);
const PAPER = rgb(0.96, 0.945, 0.91);
const ACID = rgb(0.79, 0.86, 0.31);
const MUTED = rgb(0.38, 0.4, 0.38);
const LINE = rgb(0.78, 0.76, 0.71);

function safePdfText(value: string): string {
  return value
    .replaceAll("\u00a0", " ")
    .replace(/[—–−‑]/g, "-")
    .replaceAll("→", "->")
    .replaceAll("×", "x")
    .replaceAll("₾", "GEL")
    .replace(/[„“”]/g, '"')
    .replaceAll("…", "...");
}

function isGeorgian(char: string): boolean {
  const code = char.codePointAt(0) ?? 0;
  return code >= 0x10a0 && code <= 0x10ff;
}

function fontForCharacter(char: string, latin: PDFFont, georgian: PDFFont, unicode: PDFFont): PDFFont {
  if (isGeorgian(char)) return georgian;
  const code = char.codePointAt(0) ?? 0;
  return code >= 0x20 && code <= 0x7e ? latin : unicode;
}

function textWidth(text: string, latin: PDFFont, georgian: PDFFont, unicode: PDFFont, size: number): number {
  return [...safePdfText(text)].reduce(
    (width, char) => width + fontForCharacter(char, latin, georgian, unicode).widthOfTextAtSize(char, size),
    0,
  );
}

function wrapText(
  text: string,
  latin: PDFFont,
  georgian: PDFFont,
  unicode: PDFFont,
  size: number,
  maxWidth: number,
): string[] {
  const words = safePdfText(text).split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && textWidth(candidate, latin, georgian, unicode, size) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawMixedLine(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  size: number,
  latin: PDFFont,
  georgian: PDFFont,
  unicode: PDFFont,
  color = DARK,
): void {
  let cursor = x;
  for (const char of safePdfText(text)) {
    const font = fontForCharacter(char, latin, georgian, unicode);
    page.drawText(char, { x: cursor, y, size, font, color });
    cursor += font.widthOfTextAtSize(char, size);
  }
}

export async function createEstimatePdf({
  snapshot,
  locale,
  customerName,
  propertyAddress,
  georgianFont,
  unicodeFont,
}: CreateEstimatePdfInput): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  document.registerFontkit(fontkit);
  document.setTitle(`Home Like Me - Estimate ${snapshot.calculationId}`);
  document.setAuthor("Home Like Me");
  document.setSubject("Preliminary renovation estimate");
  document.setCreationDate(new Date(snapshot.createdAt));
  document.setModificationDate(new Date(snapshot.createdAt));

  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  // A base64 string avoids Uint8Array realm mismatches in server/test runtimes.
  const georgianFontBase64 = Buffer.from(georgianFont).toString("base64");
  const georgian = await document.embedFont(georgianFontBase64, { subset: false });
  const unicode = await document.embedFont(Buffer.from(unicodeFont).toString("base64"), { subset: true });
  const copy = CALCULATOR_COPY[locale];
  const perM2 = getEstimatePerM2(snapshot);
  const viewModel = createEstimatePdfViewModel(snapshot, locale);

  let page = document.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  const addPage = () => {
    page = document.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    y = PAGE_HEIGHT - MARGIN;
    page.drawText("HOME LIKE ME", { x: MARGIN, y, size: 9, font: bold, color: DARK });
    y -= 28;
  };

  const ensure = (height: number): boolean => {
    if (y - height >= 52) return false;
    addPage();
    return true;
  };

  const paragraph = (
    text: string,
    options: { size?: number; color?: ReturnType<typeof rgb>; font?: PDFFont; maxWidth?: number; lineHeight?: number; gap?: number } = {},
  ) => {
    const size = options.size ?? 9;
    const latin = options.font ?? regular;
    const maxWidth = options.maxWidth ?? CONTENT_WIDTH;
    const lineHeight = options.lineHeight ?? size * 1.45;
    const lines = wrapText(text, latin, georgian, unicode, size, maxWidth);
    ensure(lines.length * lineHeight + (options.gap ?? 0));
    for (const line of lines) {
      drawMixedLine(page, line, MARGIN, y, size, latin, georgian, unicode, options.color ?? DARK);
      y -= lineHeight;
    }
    y -= options.gap ?? 0;
  };

  page.drawText("HOME LIKE ME", { x: MARGIN, y, size: 11, font: bold, color: DARK });
  const idText = `ID ${snapshot.calculationId}`;
  page.drawText(idText, {
    x: PAGE_WIDTH - MARGIN - regular.widthOfTextAtSize(idText, 7),
    y: y + 1,
    size: 7,
    font: regular,
    color: MUTED,
  });
  y -= 24;

  page.drawRectangle({ x: MARGIN, y: y - 148, width: CONTENT_WIDTH, height: 148, color: DARK });
  drawMixedLine(page, copy.title, MARGIN + 20, y - 30, 15, bold, georgian, unicode, PAPER);
  drawMixedLine(page, copy.result.grandTotal, MARGIN + 20, y - 58, 7, bold, georgian, unicode, PAPER);
  const pdfMoneyLocale = locale === "ru" ? "ru" : "en";
  drawMixedLine(page, formatGel(snapshot.totalTetri, pdfMoneyLocale), MARGIN + 20, y - 94, 28, bold, georgian, unicode, ACID);
  const gelUnit = `${copy.result.gelPerM2}: ${formatGel(perM2.gelTetri, pdfMoneyLocale)}`;
  const usdUnit = typeof perM2.usdCents === "number" ? `${copy.result.usdPerM2}: ${formatUsd(perM2.usdCents, true)}` : "";
  drawMixedLine(page, gelUnit, MARGIN + 20, y - 124, 8, bold, georgian, unicode, PAPER);
  if (usdUnit) drawMixedLine(page, usdUnit, MARGIN + 230, y - 124, 8, bold, georgian, unicode, PAPER);
  y -= 172;

  const labels = locale === "ka"
    ? { customer: "დამკვეთი", address: "ობიექტის მისამართი", project: "პროექტის მონაცემები", details: "ოთახების მიხედვით", categories: "კატეგორიების მიხედვით", priceList: "ფასების ვერსია", rate: "გამოყენებული კურსი", continued: "გაგრძელება" }
    : locale === "ru"
      ? { customer: "Клиент", address: "Адрес объекта", project: "Данные по объекту", details: "Смета по помещениям", categories: "По видам работ", priceList: "Версия прайс-листа", rate: "Зафиксированный курс", continued: "продолжение" }
    : { customer: "Customer", address: "Property address", project: "Project details", details: "Room-by-room estimate", categories: "By category", priceList: "Price-list version", rate: "Exchange-rate snapshot", continued: "continued" };
  paragraph(`${labels.customer}: ${customerName}`, { font: bold, size: 10, gap: 2 });
  paragraph(`${labels.address}: ${propertyAddress}`, { size: 9, gap: 8 });
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_WIDTH - MARGIN, y }, thickness: 0.7, color: LINE });
  y -= 15;
  paragraph(labels.project, { font: bold, size: 11, gap: 5 });
  paragraph(`${copy.result.area}: ${snapshot.project.area} m²`, { size: 8 });
  paragraph(`${copy.result.city}: ${copy.cities[snapshot.project.city]}`, { size: 8 });
  paragraph(`${copy.result.calculationDate}: ${formatEstimateDate(snapshot.createdAt)}`, { size: 8, gap: 12 });
  paragraph(`${labels.priceList}: ${viewModel.catalogVersion}`, { size: 8, gap: 12 });

  paragraph(labels.categories, { font: bold, size: 11, gap: 5 });
  for (const row of viewModel.categoryRows) {
    paragraph(`${row.label}: ${formatGel(row.totalTetri, pdfMoneyLocale)}`, { size: 8, gap: 2 });
  }
  y -= 8;

  paragraph(labels.details, { font: bold, size: 14, gap: 8 });
  for (const [scopeId, subtotal] of Object.entries(snapshot.scopeSubtotals)) {
    const drawScopeHeader = (continued = false) => {
      ensure(54);
      page.drawRectangle({ x: MARGIN, y: y - 27, width: CONTENT_WIDTH, height: 27, color: PAPER });
      const scopeLabel = `${formatScopeName(snapshot, scopeId, locale)}${continued ? ` - ${labels.continued}` : ""}`;
      drawMixedLine(page, scopeLabel, MARGIN + 10, y - 18, 10, bold, georgian, unicode, DARK);
      const subtotalText = formatGel(subtotal, pdfMoneyLocale);
      drawMixedLine(page, subtotalText, PAGE_WIDTH - MARGIN - 10 - textWidth(subtotalText, bold, georgian, unicode, 9), y - 18, 9, bold, georgian, unicode, DARK);
      y -= 39;
    };

    drawScopeHeader();
    for (const line of snapshot.lines.filter((candidate) => candidate.scopeId === scopeId)) {
      const label = `${line.label[locale]}${line.variant[locale] ? ` - ${line.variant[locale]}` : ""}`;
      const labelHeight = wrapText(label, bold, georgian, unicode, 8.5, CONTENT_WIDTH * 0.58).length * 8.5 * 1.45;
      const mathHeight = wrapText(formatLineMath(line, locale), regular, georgian, unicode, 7.5, CONTENT_WIDTH).length * 7.5 * 1.45;
      if (y - labelHeight - mathHeight - 15 < 52) {
        addPage();
        drawScopeHeader(true);
      }
      paragraph(label, { font: bold, size: 8.5, maxWidth: CONTENT_WIDTH * 0.58 });
      paragraph(formatLineMath(line, locale), { size: 7.5, color: MUTED, gap: 7 });
      page.drawLine({ start: { x: MARGIN, y: y + 3 }, end: { x: PAGE_WIDTH - MARGIN, y: y + 3 }, thickness: 0.4, color: LINE });
      y -= 8;
    }
    y -= 6;
  }

  if (snapshot.needsReview.length) {
    paragraph(copy.summary.unresolved, { font: bold, size: 11, gap: 5 });
    for (const entry of snapshot.needsReview) {
      paragraph(`- ${formatScopeName(snapshot, entry.scopeId, locale)}: ${entry.note || copy.result.manualReview}`, { size: 8, gap: 2 });
    }
    y -= 8;
  }

  if (snapshot.exchangeRate) {
    paragraph(labels.rate, { font: bold, size: 10, gap: 3 });
    paragraph(`1 USD = ${snapshot.exchangeRate.gelPerUsd} GEL | ${snapshot.exchangeRate.validFor} | ${snapshot.exchangeRate.source}`, { size: 7.5, gap: 10 });
  }
  paragraph(copy.result.preliminary, { size: 7.5, color: MUTED });

  const pages = document.getPages();
  pages.forEach((pdfPage, index) => {
    pdfPage.drawLine({ start: { x: MARGIN, y: 38 }, end: { x: PAGE_WIDTH - MARGIN, y: 38 }, thickness: 0.5, color: LINE });
    const footer = `HOME LIKE ME  |  ${index + 1}/${pages.length}`;
    pdfPage.drawText(footer, { x: MARGIN, y: 24, size: 6.5, font: regular, color: MUTED });
  });

  return document.save({ useObjectStreams: false });
}
