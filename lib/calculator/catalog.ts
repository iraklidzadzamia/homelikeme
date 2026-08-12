import type {
  ActiveCatalogItem,
  CatalogCategory,
  CatalogCurrency,
  CatalogItem,
  CatalogUnit,
  DeprecatedCatalogItem,
  LocalizedText,
} from "./types";

export const CATALOG_VERSION = "2026-08-13.v1";

const text = (ka: string, en: string): LocalizedText => ({ ka, en });

function active(
  id: string,
  category: CatalogCategory,
  labelKa: string,
  labelEn: string,
  variantKa: string,
  variantEn: string,
  unit: CatalogUnit,
  price: number,
  currency: CatalogCurrency,
  options: Pick<ActiveCatalogItem, "customerNote" | "includes" | "excludes"> = {},
): ActiveCatalogItem {
  return {
    id,
    category,
    label: text(labelKa, labelEn),
    variant: text(variantKa, variantEn),
    unit,
    price,
    currency,
    status: "active",
    ...options,
  };
}

function deprecated(
  id: string,
  category: CatalogCategory,
  labelKa: string,
  labelEn: string,
): DeprecatedCatalogItem {
  return {
    id,
    category,
    label: text(labelKa, labelEn),
    variant: text("ამოღებულია", "Removed"),
    unit: null,
    price: null,
    currency: null,
    status: "deprecated",
  };
}

export const ACTIVE_CATALOG: readonly ActiveCatalogItem[] = [
  active("AR-001", "project", "არქიტექტურა", "Architecture", "არჩევითი", "Optional service", "m2", 10, "USD"),
  active(
    "DS-001",
    "design",
    "ინტერიერის დიზაინი და რენდერები",
    "Interior design and renders",
    "სრული მომსახურება",
    "Complete service",
    "m2",
    20,
    "USD",
    { includes: ["AR-001"], customerNote: text("ფასი მოიცავს არქიტექტურას.", "The price includes architecture.") },
  ),
  active("FL-001", "flooring", "ლამინატი", "Laminate", "ჩვეულებრივი დაგება", "Standard installation", "m2", 75, "GEL"),
  active(
    "FL-002",
    "flooring",
    "ლამინატი",
    "Laminate",
    "ნაძვისებური / Herringbone",
    "Herringbone",
    "m2",
    130,
    "GEL",
    {
      excludes: ["FL-005"],
      customerNote: text(
        "ამ ტიპის ლამინატს ცალკე თვითსწორებადი იატაკი სჭირდება.",
        "This laminate requires a separately priced self-leveling floor.",
      ),
    },
  ),
  active("FL-003", "flooring", "კერამიკული ფილა / მეტლახი", "Ceramic floor tile", "იატაკი", "Floor", "m2", 130, "GEL"),
  active("FL-004", "flooring", "კერამოგრანიტი", "Porcelain floor tile", "იატაკი", "Floor", "m2", 180, "GEL"),
  active("FL-005", "flooring", "თვითსწორებადი იატაკი", "Self-leveling floor", "სტანდარტული", "Standard", "m2", 25, "GEL"),
  active("FL-006", "flooring", "მოჭიმული იატაკი / სტიაშკა", "Floor screed", "სტანდარტული", "Standard", "m2", 35, "GEL"),
  active("CE-001", "ceiling", "თაბაშირ-მუყაოს ჭერი", "Gypsum-board ceiling", "ერთდონიანი", "Single-level", "m2", 47, "GEL"),
  active("CE-002", "ceiling", "თაბაშირ-მუყაოს ჭერი", "Gypsum-board ceiling", "რთული / მრავალდონიანი", "Complex / multi-level", "m2", 60, "GEL"),
  active(
    "CE-003",
    "ceiling",
    "თაბაშირ-მუყაოში დასრულებული LED განათების გადაწყვეტა",
    "Finished gypsum-board LED lighting solution",
    "დასრულებული გადაწყვეტა",
    "Finished solution",
    "m2",
    80,
    "GEL",
    {
      includes: ["EL-003"],
      excludes: ["CE-001", "CE-002"],
      customerNote: text("მოიცავს LED სისტემასა და საბოლოო მიერთებას.", "Includes the LED system and final connection."),
    },
  ),
  active("WL-001", "walls", "კედლის მომზადება და შეღებვა", "Wall preparation and painting", "სრული სამუშაო", "Complete work", "m2", 72, "GEL"),
  active("WL-002", "walls", "შპალერი", "Wallpaper", "სტანდარტული", "Standard", "m2", 150, "GEL"),
  active(
    "WL-003",
    "walls",
    "კედლის თაბაშირ-მუყაო",
    "Gypsum-board wall",
    "სტანდარტული",
    "Standard",
    "m2",
    47,
    "GEL",
    { excludes: ["WL-001", "WL-002"], customerNote: text("საბოლოო შეღებვა ან შპალერი ცალკე ითვლება.", "Final paint or wallpaper is priced separately.") },
  ),
  active("WL-004", "walls", "კედლის კერამიკული ფილა", "Ceramic wall tile", "კედელი", "Wall", "m2", 130, "GEL"),
  active("WL-005", "walls", "კედლის კერამოგრანიტი", "Porcelain wall tile", "კედელი", "Wall", "m2", 180, "GEL"),
  active("WT-001", "wet_zone", "ჰიდროიზოლაცია", "Waterproofing", "სტანდარტული", "Standard", "m2", 80, "GEL"),
  active("DC-001", "decor", "მოლდინგი", "Moulding", "სტანდარტული", "Standard", "linear_m", 20, "GEL"),
  active("DC-002", "decor", "აკუპანელი", "Acoustic panel", "სტანდარტული", "Standard", "m2", 20, "GEL"),
  active("PL-001", "skirting", "ჩვეულებრივი პლინტუსი", "Standard skirting", "სტანდარტული", "Standard", "linear_m", 15, "GEL"),
  active("PL-002", "skirting", "ფარული / ჩასაშენებელი პლინტუსი", "Concealed skirting", "სტანდარტული", "Standard", "linear_m", 40, "GEL"),
  active("DR-001", "doors", "ჩვეულებრივი შიდა კარი", "Standard interior door", "სრული კომპლექტი", "Complete set", "piece", 800, "GEL"),
  active("DR-002", "doors", "ფარული კარი", "Concealed door", "სრული კომპლექტი", "Complete set", "piece", 1400, "GEL"),
  active("PLB-001", "plumbing", "უნიტაზი", "Toilet", "ჩვეულებრივი", "Standard", "piece", 850, "GEL"),
  active("PLB-002", "plumbing", "უნიტაზი", "Toilet", "ჩასაშენებელი", "Concealed", "piece", 1400, "GEL"),
  active("PLB-003", "plumbing", "ხელსაბანი", "Washbasin", "სტანდარტული", "Standard", "piece", 300, "GEL"),
  active("PLB-004", "plumbing", "შხაპის სისტემა / შემრევი", "Shower system / mixer", "ჩვეულებრივი", "Standard", "piece", 800, "GEL"),
  active("PLB-005", "plumbing", "შხაპის სისტემა / შემრევი", "Shower system / mixer", "ჩასაშენებელი", "Concealed", "piece", 1350, "GEL"),
  active("PLB-006", "plumbing", "სარეცხი მანქანის სანტექნიკური წერტილი", "Washing-machine plumbing point", "მხოლოდ წერტილი", "Point only", "point", 200, "GEL"),
  active("PLB-007", "plumbing", "ჭურჭლის სარეცხი მანქანის წერტილი", "Dishwasher plumbing point", "მხოლოდ წერტილი", "Point only", "point", 150, "GEL"),
  active("PLB-008", "plumbing", "სამზარეულოს ნიჟარის წერტილი", "Kitchen-sink plumbing point", "მხოლოდ წერტილი", "Point only", "point", 200, "GEL"),
  active("PLB-009", "plumbing", "ჰიგიენური დუში", "Hygienic shower", "სტანდარტული", "Standard", "piece", 300, "GEL"),
  active("PLB-010", "plumbing", "ჰიგიენური დუში", "Hygienic shower", "ჩასაშენებელი", "Concealed", "piece", 500, "GEL"),
  active(
    "PLB-011",
    "plumbing",
    "ბოილერის მოწყობა და მონტაჟი",
    "Boiler setup and installation",
    "ბოილერის გარეშე",
    "Boiler excluded",
    "piece",
    800,
    "GEL",
  ),
  active(
    "PLB-012",
    "plumbing",
    "სამზარეულოს ნიჟარის სრული კომპლექტი სტანდარტული შემრევით",
    "Complete kitchen sink with standard mixer",
    "სრული კომპლექტი",
    "Complete set",
    "piece",
    650,
    "GEL",
    { includes: ["STANDARD-KITCHEN-MIXER"] },
  ),
  active(
    "PLB-013",
    "plumbing",
    "ვანის სანტექნიკური წერტილი და მონტაჟისთვის მომზადება",
    "Bathtub plumbing point and installation preparation",
    "ვანის გარეშე",
    "Bathtub excluded",
    "point",
    150,
    "GEL",
  ),
  active(
    "PLB-014",
    "plumbing",
    "ვანის საბოლოო მონტაჟი",
    "Final bathtub installation",
    "დამკვეთის ვანა",
    "Customer-supplied bathtub",
    "piece",
    100,
    "GEL",
  ),
  active("EL-001", "electrical", "როზეტი", "Power outlet", "სრული წერტილი", "Complete point", "point", 65, "GEL"),
  active("EL-002", "electrical", "ჩამრთველი", "Switch", "სრული წერტილი", "Complete point", "point", 65, "GEL"),
  active("EL-003", "electrical", "განათების წერტილი", "Lighting point", "სრული წერტილი", "Complete point", "point", 100, "GEL"),
  active("EL-004", "electrical", "ოთახი ცალკე ავტომატზე", "Room on a separate circuit", "თითო ოთახი", "Per room", "room", 100, "GEL"),
  active("EL-006", "electrical", "ელექტრო ფარის აწყობის ხელობა", "Electrical-panel assembly labor", "მხოლოდ ხელობა", "Labor only", "piece", 200, "GEL"),
  active("EL-007", "electrical", "კონდიციონერის წერტილი", "Air-conditioner point", "სრული წერტილი", "Complete point", "point", 800, "GEL"),
  active("EL-008", "electrical", "ინტერნეტ / TV წერტილი", "Internet / TV point", "სრული წერტილი", "Complete point", "point", 60, "GEL"),
  active("EL-009", "electrical", "ავტომატი", "Circuit breaker", "ელექტრო ფარის კომპონენტი", "Panel component", "piece", 70, "GEL"),
  active("EL-010", "electrical", "დამცავი ამომგდები მოწყობილობა", "Residual-current device", "RCD / УЗО", "RCD", "piece", 70, "GEL"),
  active("EL-011", "electrical", "ელექტრო ფარის ყუთი", "Electrical-panel enclosure", "ფარის ყუთი", "Panel enclosure", "piece", 60, "GEL"),
] as const;

const DEPRECATED_CATALOG: readonly DeprecatedCatalogItem[] = [
  deprecated("EL-005", "electrical", "ძველი საშუალო ელექტრო ფარის პაკეტი", "Old averaged electrical-panel package"),
  deprecated("DM-001", "demolition", "დემონტაჟის სამუშაოები", "Demolition work"),
] as const;

export const CATALOG: readonly CatalogItem[] = [...ACTIVE_CATALOG, ...DEPRECATED_CATALOG];

const CATALOG_BY_ID = new Map(CATALOG.map((item) => [item.id, item]));

export function getCatalogItem(id: string): CatalogItem | undefined {
  return CATALOG_BY_ID.get(id);
}

export function getSelectableCatalog(category?: CatalogCategory): readonly ActiveCatalogItem[] {
  return category ? ACTIVE_CATALOG.filter((item) => item.category === category) : ACTIVE_CATALOG;
}
