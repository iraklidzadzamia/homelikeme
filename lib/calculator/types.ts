export type CalculatorLocale = "ka" | "en";
export type RoomType = "living" | "bedroom" | "kitchen" | "hall" | "bathroom" | "balcony" | "storage" | "other";
export type CatalogCurrency = "GEL" | "USD";
export type CatalogUnit = "m2" | "linear_m" | "piece" | "point" | "room";
export type CatalogCategory =
  | "project"
  | "design"
  | "flooring"
  | "ceiling"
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
}

export interface DeprecatedCatalogItem extends CatalogItemBase {
  status: "deprecated";
  unit: null;
  price: null;
  currency: null;
}

export type CatalogItem = ActiveCatalogItem | DeprecatedCatalogItem;
