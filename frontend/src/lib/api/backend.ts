import { backendUrl } from "./config";

export type BackendResult<T> = {
  data: T;
  status: number;
};

export async function backendRequest<T>(path: string, init: RequestInit = {}): Promise<BackendResult<T>> {
  let response: Response;

  try {
    response = await fetch(`${backendUrl}${path}`, {
      ...init,
      headers: {
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...(init.headers || {}),
      },
      cache: "no-store",
    });
  } catch {
    return {
      status: 503,
      data: { error: "Backend no disponible. Asegurate de ejecutar corepack pnpm start:dev en /backend." } as T,
    };
  }

  const text = await response.text();
  const data = text ? (JSON.parse(text) as T) : ({} as T);
  return { data, status: response.status };
}
