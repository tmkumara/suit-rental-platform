export const PLATFORM_NAME = "Suit Rental Platform";
export const DEFAULT_CURRENCY = "LKR";
export const BUSINESS_TIMEZONE = "Asia/Colombo";

export interface PlatformInfo {
  name: typeof PLATFORM_NAME;
  currency: typeof DEFAULT_CURRENCY;
  timezone: typeof BUSINESS_TIMEZONE;
}
