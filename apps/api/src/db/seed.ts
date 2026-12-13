import { eq, sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import { newPublicId } from "./public-id.js";
import {
  actors,
  features,
  planFeatures,
  planLimits,
  planPrices,
  plans,
  resourceLimits,
} from "./schema.js";

export const systemCodes = [
  "SYSTEM_BOOTSTRAP",
  "SYSTEM_WORKER",
  "SYSTEM_MIGRATION",
] as const;

const commonFeatures = {
  CORE_BRANCHES: ["Branches", "TENANCY"],
  CUSTOMER_MANAGEMENT: ["Customer management", "CUSTOMERS"],
  STAFF_MANAGEMENT: ["Staff management", "IDENTITY"],
  CATALOGUE: ["Catalogue", "CATALOGUE"],
  INVENTORY: ["Inventory", "INVENTORY"],
  QR_SELF_PRINT: ["Self-printed QR labels", "INVENTORY"],
  QR_EXISTING_LINK: ["Link existing QR labels", "INVENTORY"],
  RENTALS: ["Rentals", "RENTALS"],
  AVAILABILITY: ["Availability calendar", "RENTALS"],
  PAYMENTS: ["Payments", "FINANCE"],
  SECURITY_DEPOSIT: ["Security deposits", "FINANCE"],
  STANDARD_DOCUMENTS: ["Standard rental documents", "DOCUMENTS"],
  EMAIL_NOTIFY: ["Email notifications", "NOTIFICATIONS"],
  IN_APP_NOTIFY: ["In-app notifications", "NOTIFICATIONS"],
  STANDARD_WEBSITE: ["Standard customer website", "WEBSITE"],
  EXCEL_SETUP: ["Excel setup import", "INVENTORY"],
  MANUAL_DISCOUNTS: ["Manual discounts", "RENTALS"],
  BASIC_REPORTS: ["Basic reports", "REPORTING"],
} as const;

const basicFeatures = {
  CROSS_BRANCH: ["Cross-branch operations", "TENANCY"],
  TRANSFERS: ["Transfers", "TRANSFERS"],
  CASHIER_SHIFTS: ["Cashier shifts", "FINANCE"],
  SIMPLE_EXPENSES: ["Simple expenses", "FINANCE"],
  MAINTENANCE_JOBS: ["Maintenance jobs", "MAINTENANCE"],
  ADVANCED_WEBSITE: ["Advanced website customization", "WEBSITE"],
  ADVANCED_DOCUMENT_LAYOUT: ["Advanced document layouts", "DOCUMENTS"],
  ADVANCED_AUDIT_EXPORT: ["Advanced audit export", "AUDIT"],
  ADVANCED_REPORT_EXPORT: ["Advanced report export", "REPORTING"],
} as const;

const reservedFeatures = {
  STOCK_COUNT: ["Stock count", "INVENTORY"],
  BUSINESS_MOBILE: ["Staff mobile access", "IDENTITY"],
  CUSTOM_DOMAIN: ["Custom domain activation", "WEBSITE"],
  PAYMENT_GATEWAY: ["Payment gateway", "FINANCE"],
  PLATFORM_QR_FULFILLMENT: ["Platform QR fulfilment", "INVENTORY"],
  TAILORING: ["Tailoring", "TAILORING"],
  DIRECT_SALES: ["Direct sales", "SALES"],
  PURCHASING: ["Purchasing", "PURCHASING"],
  ADVANCED_FINANCE: ["Advanced finance", "FINANCE"],
  FABRIC_INVENTORY: ["Fabric inventory", "INVENTORY"],
  SMS: ["SMS notifications", "NOTIFICATIONS"],
  WHATSAPP: ["WhatsApp notifications", "NOTIFICATIONS"],
  PUSH: ["Push notifications", "NOTIFICATIONS"],
  GOOGLE_LOGIN: ["Google sign-in", "IDENTITY"],
  OTP: ["One-time passwords", "IDENTITY"],
  MFA: ["Multi-factor authentication", "IDENTITY"],
} as const;

const limits = [
  { code: "BRANCHES", name: "Branches", unit: "count" },
  { code: "CUSTOMER_PROFILES", name: "Customer profiles", unit: "count" },
  { code: "RENTAL_TRANSACTIONS", name: "Rental transactions", unit: "count" },
] as const;

export async function seedFoundation(db: MySql2Database) {
  await db.transaction(async (tx) => {
    await tx
      .insert(actors)
      .values(
        systemCodes.map((systemCode) => ({
          systemCode,
          actorType: "SYSTEM",
          publicId: newPublicId(),
        })),
      )
      .onDuplicateKeyUpdate({ set: { id: sql`${actors.id}` } });

    const [bootstrap] = await tx
      .select()
      .from(actors)
      .where(eq(actors.systemCode, "SYSTEM_BOOTSTRAP"));
    if (!bootstrap || bootstrap.actorType !== "SYSTEM")
      throw new Error("Bootstrap actor is missing");
    const audit = { createdBy: bootstrap.id, updatedBy: bootstrap.id };

    await tx
      .insert(plans)
      .values([
        {
          ...audit,
          code: "FREE",
          name: "Free",
          publicId: newPublicId(),
          isDefault: true,
          isPublic: true,
          displayOrder: 0,
          status: "ACTIVE",
        },
        {
          ...audit,
          code: "BASIC",
          name: "Basic",
          publicId: newPublicId(),
          isPublic: true,
          displayOrder: 1,
          status: "ACTIVE",
        },
      ])
      .onDuplicateKeyUpdate({ set: { id: sql`${plans.id}` } });

    const catalogue = {
      ...commonFeatures,
      ...basicFeatures,
      ...reservedFeatures,
    };
    await tx
      .insert(features)
      .values(
        Object.entries(catalogue).map(([code, [name, module]]) => ({
          ...audit,
          code,
          name,
          module,
          status: Object.hasOwn(reservedFeatures, code) ? "INACTIVE" : "ACTIVE",
        })),
      )
      .onDuplicateKeyUpdate({ set: { id: sql`${features.id}` } });

    await tx
      .insert(resourceLimits)
      .values(
        limits.map((limit) => ({
          ...audit,
          ...limit,
          status: "ACTIVE",
        })),
      )
      .onDuplicateKeyUpdate({ set: { id: sql`${resourceLimits.id}` } });

    const featureIds = new Map(
      (await tx.select().from(features)).map(({ code, id }) => [code, id]),
    );
    const limitIds = new Map(
      (await tx.select().from(resourceLimits)).map(({ code, id }) => [
        code,
        id,
      ]),
    );
    for (const code of ["FREE", "BASIC"] as const) {
      const [plan] = await tx
        .select()
        .from(plans)
        .where(eq(plans.code, code))
        .for("update");
      if (!plan) throw new Error(`Missing baseline plan ${code}`);
      const enabled = Object.keys(
        code === "FREE"
          ? commonFeatures
          : { ...commonFeatures, ...basicFeatures },
      );
      await tx
        .insert(planFeatures)
        .values(
          enabled.map((feature) => ({
            ...audit,
            planId: plan.id,
            featureId: featureIds.get(feature)!,
            isEnabled: true,
          })),
        )
        .onDuplicateKeyUpdate({ set: { id: sql`${planFeatures.id}` } });

      await tx
        .insert(planLimits)
        .values(
          limits.flatMap(({ code: limitCode }) => {
            if (code === "BASIC" && limitCode === "BRANCHES") return [];
            const branchLimit = limitCode === "BRANCHES";
            return [
              {
                ...audit,
                planId: plan.id,
                resourceLimitId: limitIds.get(limitCode)!,
                limitValue: branchLimit ? 3n : null,
                isUnlimited: !branchLimit,
              },
            ];
          }),
        )
        .onDuplicateKeyUpdate({ set: { id: sql`${planLimits.id}` } });

      if (code === "FREE") {
        const prices = await tx.select({ id: planPrices.id }).from(planPrices)
          .where(sql`
          ${planPrices.planId} = ${plan.id} AND ${planPrices.billingCycle} = 'LIFETIME'
          AND ${planPrices.currencyCode} = 'LKR'
        `);
        if (prices.length === 0) {
          await tx.insert(planPrices).values({
            planId: plan.id,
            publicId: newPublicId(),
            billingCycle: "LIFETIME",
            currencyCode: "LKR",
            amount: "0.0000",
            effectiveFrom: "1970-01-01 00:00:00.000000",
            status: "ACTIVE",
            createdBy: bootstrap.id,
          });
        }
      }
    }
  });
}
