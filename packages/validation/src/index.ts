import {
  BUSINESS_TIMEZONE,
  DEFAULT_CURRENCY,
  PLATFORM_NAME,
} from "@suit-rental/shared";
import { z } from "zod";

export const healthSchema = z.object({ status: z.literal("ok") });
export const platformInfoSchema = z.object({
  name: z.literal(PLATFORM_NAME),
  currency: z.literal(DEFAULT_CURRENCY),
  timezone: z.literal(BUSINESS_TIMEZONE),
});
