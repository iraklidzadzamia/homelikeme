export const GOOGLE_ADS_TAG_ID = "AW-18436519359";

export const GOOGLE_ADS_CONVERSION_LABELS = {
  calculatorLanding: "LDcoCOvxvPEcEL_rm9dE",
  calculatorFirstStep: "FaNHCO7xvPEcEL_rm9dE",
  calculatorResult: "EFy8CL_8xfEcEL_rm9dE",
} as const;

type GoogleAdsConversionLabel = (typeof GOOGLE_ADS_CONVERSION_LABELS)[keyof typeof GOOGLE_ADS_CONVERSION_LABELS];

declare global {
  interface Window {
    gtag?: (command: "event", eventName: "conversion", parameters: { send_to: string }) => void;
  }
}

export function trackGoogleAdsConversion(label: GoogleAdsConversionLabel): void {
  if (typeof window === "undefined") return;
  window.gtag?.("event", "conversion", { send_to: `${GOOGLE_ADS_TAG_ID}/${label}` });
}
