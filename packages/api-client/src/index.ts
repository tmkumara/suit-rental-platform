import { healthSchema, platformInfoSchema } from "@suit-rental/validation";

export function createApiClient(
  baseUrl: string,
  fetcher: typeof fetch = fetch,
) {
  async function get(path: string, signal?: AbortSignal): Promise<unknown> {
    const response = await fetcher(new URL(path, baseUrl), {
      headers: { accept: "application/json" },
      signal,
    });
    if (!response.ok) {
      throw new Error(`API request failed (${response.status})`);
    }
    return response.json();
  }

  return {
    async health(signal?: AbortSignal) {
      return healthSchema.parse(await get("/health", signal));
    },
    async info(signal?: AbortSignal) {
      return platformInfoSchema.parse(await get("/api/v1/info", signal));
    },
  };
}
