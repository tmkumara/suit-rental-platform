import { randomUUID } from "node:crypto";
import cors from "@fastify/cors";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import {
  BUSINESS_TIMEZONE,
  DEFAULT_CURRENCY,
  PLATFORM_NAME,
} from "@suit-rental/shared";
import { healthSchema, platformInfoSchema } from "@suit-rental/validation";
import Fastify from "fastify";
import { z } from "zod";
import type { ApiConfig } from "./config";

export function buildApp(config: ApiConfig) {
  const app = Fastify({
    logger: { level: config.LOG_LEVEL },
    genReqId: () => randomUUID(),
    requestIdHeader: false,
  });

  app.addHook("onRequest", async (request, reply) => {
    reply.header("x-request-id", request.id);
  });

  app.setErrorHandler((error, request, reply) => {
    const status =
      error instanceof Error &&
      "statusCode" in error &&
      typeof error.statusCode === "number" &&
      error.statusCode >= 400 &&
      error.statusCode <= 599
        ? error.statusCode
        : 500;
    if (status >= 500) {
      request.log.error({ err: error }, "Request failed");
    }
    return reply.code(status).send({
      message:
        status < 500 && error instanceof Error
          ? error.message
          : "Internal server error",
      requestId: request.id,
    });
  });

  app.setNotFoundHandler((request, reply) =>
    reply.code(404).send({ message: "Route not found", requestId: request.id }),
  );

  if (config.CORS_ORIGINS.length > 0) {
    app.register(cors, {
      origin: config.CORS_ORIGINS,
      methods: ["GET"],
      exposedHeaders: ["x-request-id"],
    });
  }

  if (config.NODE_ENV === "development") {
    app.register(swagger, {
      openapi: { info: { title: PLATFORM_NAME, version: "0.0.0" } },
    });
    app.register(swaggerUi, { routePrefix: "/docs" });
  }

  app.register(async (routes) => {
    routes.get(
      "/health",
      {
        schema: {
          response: {
            200: z.toJSONSchema(healthSchema, { target: "openapi-3.0" }),
          },
        },
      },
      async () => ({ status: "ok" }),
    );

    routes.get(
      "/api/v1/info",
      {
        schema: {
          response: {
            200: z.toJSONSchema(platformInfoSchema, { target: "openapi-3.0" }),
          },
        },
      },
      async () => ({
        name: PLATFORM_NAME,
        currency: DEFAULT_CURRENCY,
        timezone: BUSINESS_TIMEZONE,
      }),
    );
  });

  return app;
}
