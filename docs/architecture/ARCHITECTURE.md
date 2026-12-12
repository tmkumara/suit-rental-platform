# Architecture

The public website builds to static Astro files. The backoffice builds to a static Vite application. Nginx can serve both artifact sets directly. The Expo staff application runs on staff devices. All applications use the Fastify REST API for future business operations.

The API separates application construction from process startup. Fastify assigns correlation IDs, returns them in response headers, and records them in structured logs. Process startup validates environment variables. SIGINT and SIGTERM initiate Fastify shutdown. CORS allows explicitly configured web origins. Swagger UI and OpenAPI are enabled in development.

`GET /health` reports process liveness without a database. `GET /api/v1/info` exposes the platform name and proposed defaults of LKR and Asia/Colombo. MySQL 8 is the future persistence layer. Drizzle is configured for the MySQL dialect with an empty schema. Phase 00 does not open a database connection.

The shared packages provide platform defaults, Zod response schemas, and a fetch-based HTTP client. The mobile service screen uses that client to check API liveness. Web applications can adopt the same client when they require API data.
