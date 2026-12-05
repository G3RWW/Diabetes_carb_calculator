// Kliento pusės užklausos su suprantamais klaidų pranešimais (NF7).
import { MSG } from "./validation";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; field?: string; status: number };

export async function api<T = unknown>(url: string, init?: RequestInit & { json?: unknown }): Promise<ApiResult<T>> {
  const { json, ...rest } = init ?? {};
  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      headers: json !== undefined ? { "Content-Type": "application/json", ...rest.headers } : rest.headers,
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    return { ok: false, error: MSG.networkError, status: 0 };
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* tuščias atsakymas */
  }
  if (!res.ok) {
    const d = data as { error?: string; field?: string } | null;
    return { ok: false, error: d?.error || MSG.serverError, field: d?.field, status: res.status };
  }
  return { ok: true, data: data as T };
}
