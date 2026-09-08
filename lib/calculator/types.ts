export type CalculatorLocale = "ka" | "en" | "ru";
export type RoomType = "living" | "bedroom" | "kitchen" | "hall" | "bathroom" | "wc" | "balcony" | "storage" | "other";
export type CatalogCurrency = "GEL" | "USD";
export type CatalogUnit = "m2" | "linear_m" | "piece" | "point" | "room" | "section" | "segment";
export type CatalogCategory =
  | "project"
  | "design"
  | "flooring"
  | "ceiling"
  | "heating"
  | "walls"
  | "wet_zone"
  | "decor"
  | "skirting"
  | "doors"
  | "plumbing"
  | "electrical"
  | "demolition";

export interface LocalizedText {
  ka: string;
  en: string;
  ru: string;
}

interface CatalogItemBase {
  id: string;
  category: CatalogCategory;
  label: LocalizedText;
  variant: LocalizedText;
  customerNote?: LocalizedText;
  includes?: readonly string[];
  excludes?: readonly string[];
}

export interface ActiveCatalogItem extends CatalogItemBase {
  status: "active";
  unit: CatalogUnit;
  price: number;
  currency: CatalogCurrency;
  coverageM2PerSection?: string;
}

export interface DeprecatedCatalogItem extends CatalogItemBase {
  status: "deprecated";
  unit: null;
  price: null;
  currency: null;
}

export type CatalogItem = ActiveCatalogItem | DeprecatedCatalogItem;
