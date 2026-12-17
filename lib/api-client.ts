export class ApiError extends Error {
  constructor(
    message: string,
    public fields: Record<string, string[]> = {},
    public status = 400,
  ) {
    super(message);
  }
}
export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    credentials: "same-origin",
  });
  const data = (await response.json().catch(() => null)) as {
    error?: string;
    fields?: Record<string, string[]>;
  } | null;
  if (!response.ok)
    throw new ApiError(
      data?.error || "Não foi possível concluir. Tente novamente.",
      data?.fields,
      response.status,
    );
  return data as T;
}
