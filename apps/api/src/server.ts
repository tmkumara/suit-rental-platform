import { buildApp } from "./app";
import { readConfig } from "./config";

const config = readConfig();
const app = buildApp(config);

async function shutdown(signal: string) {
  app.log.info({ signal }, "Stopping API");
  try {
    await app.close();
  } catch (error) {
    app.log.error({ err: error }, "Shutdown failed");
    process.exitCode = 1;
  }
}

try {
  await app.listen({ host: config.API_HOST, port: config.API_PORT });
  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
} catch (error) {
  app.log.error({ err: error }, "Startup failed");
  await app.close();
  process.exitCode = 1;
}
