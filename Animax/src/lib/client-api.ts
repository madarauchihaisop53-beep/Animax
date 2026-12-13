/**
 * Client-side fetch helper for the /api/catalog proxy.
 */

export class ApiError extends Error {
  status: number;
  kind: "rate_limited" | "catalog_error" | "network" | "unsupported" | "internal" | "not_found";
  constructor(
    message: string,
    status: number,
    kind: ApiError["kind"] = "catalog_error",
  ) {
    super(message);
    this.status = status;
    this.kind = kind;
  }
}

export async function apiGet<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
): Promise<T> {
  const url = new URL(`/api/catalog/${path}`, window.location.origin);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }
  let res: Response;
  try {
    res = await fetch(url.toString(), { headers: { Accept: "application/json" } });
  } catch {
    throw new ApiError("Network error — check your connection.", 0, "network");
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let kind: ApiError["kind"] = "catalog_error";
    try {
      const body = (await res.json()) as { error?: string; message?: string };
      if (body?.error === "rate_limited") {
        kind = "rate_limited";
        message = "Too many requests to the catalog. Please wait a moment.";
      } else if (body?.error === "unsupported_catalog_path") {
        kind = "unsupported";
        message = "That catalog request is not supported.";
      } else if (body?.error === "not_found") {
        kind = "not_found";
        message = "Not found in the catalog.";
      } else if (body?.message) {
        message = body.message;
      }
    } catch {
      /* non-JSON error body */
    }
    if (res.status === 404) kind = "not_found";
    throw new ApiError(message, res.status, kind);
  }
  return (await res.json()) as T;
}
