import { createApiClient } from "@suit-rental/api-client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../src/app";
import { readConfig } from "../src/config";

describe("Phase 00 API", () => {
  let app: ReturnType<typeof buildApp>;

  beforeEach(() => {
    app = buildApp(
      readConfig({
        NODE_ENV: "test",
        LOG_LEVEL: "silent",
        CORS_ORIGINS: "http://localhost:4321",
      }),
    );
  });

  afterEach(async () => {
    await app.close();
  });

  it("reports health without connecting to MySQL", async () => {
    const response = await app.inject("/health");
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
    expect(response.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("provides typed platform defaults through the shared client", async () => {
    const client = createApiClient("http://localhost", async (url) => {
      const result = await app.inject(String(url));
      return new Response(result.body, { status: result.statusCode });
    });
    await expect(client.info()).resolves.toEqual({
      name: "Suit Rental Platform",
      currency: "LKR",
      timezone: "Asia/Colombo",
    });
  });

  it("returns a correlated 404 and hides development docs", async () => {
    const response = await app.inject("/docs/json");
    expect(response.statusCode).toBe(404);
    expect(response.json().requestId).toBe(response.headers["x-request-id"]);
  });

  it("only returns CORS headers for configured origins", async () => {
    const allowed = await app.inject({
      url: "/health",
      headers: { origin: "http://localhost:4321" },
    });
    const denied = await app.inject({
      url: "/health",
      headers: { origin: "https://example.com" },
    });
    expect(allowed.headers["access-control-allow-origin"]).toBe(
      "http://localhost:4321",
    );
    expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("publishes both endpoints in development OpenAPI", async () => {
    const dev = buildApp(readConfig({ LOG_LEVEL: "silent" }));
    try {
      const response = await dev.inject("/docs/json");
      expect(response.statusCode).toBe(200);
      expect(Object.keys(response.json().paths).sort()).toEqual([
        "/api/v1/info",
        "/health",
      ]);
    } finally {
      await dev.close();
    }
  });

  it("rejects invalid ports", () => {
    expect(() => readConfig({ API_PORT: "0" })).toThrow();
  });
});
