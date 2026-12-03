// src/lib/api-client.ts
import "server-only";
import { z } from "zod";
import { env } from "./env";
import { ApiError } from "./error";

type Options = RequestInit & {
  timeoutMs?: number;
  retries?: number;
  next?: { revalidate?: number | false; tags?: string[] };
};

export async function apiFetch<T>(
  path: string,
  schema: z.ZodType<T>,
  { timeoutMs = 8000, retries = 2, ...init }: Options = {}
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(`${env.EXTERNAL_API_URL}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.EXTERNAL_API_KEY}`,
          ...init.headers,
        },
      });

      if (!res.ok) {
        // don't retry client errors
        if (res.status < 500) {
          throw new ApiError(res.status, res.statusText, await res.text());
        }
        throw new Error(`Upstream ${res.status}`);
      }

      return schema.parse(await res.json()); // validate upstream data
    } catch (err) {
      lastError = err;
      if (err instanceof ApiError) throw err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 2 ** attempt * 300)); // backoff
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw new ApiError(502, "Upstream service unavailable", lastError);
}