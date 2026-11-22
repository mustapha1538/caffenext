let csrfToken: string | null = null;
let csrfPending: Promise<string> | null = null;
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; signal?: AbortSignal } = {},
  retriedCsrf = false,
): Promise<T> {
  const method = options.method ?? "GET";
  if (method !== "GET" && !csrfToken) {
    csrfPending ??= api<{ csrfToken: string }>("/auth/csrf")
      .then((data) => data.csrfToken)
      .finally(() => {
        csrfPending = null;
      });
    csrfToken = await csrfPending;
  }
  let response: Response;
  const multipart = options.body instanceof FormData;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: "include",
      signal: options.signal ?? AbortSignal.timeout(45000),
      headers:
        method === "GET"
          ? {}
          : multipart
            ? { "X-CSRF-Token": csrfToken! }
            : {
                "Content-Type": "application/json",
                "X-CSRF-Token": csrfToken!,
              },
      ...(options.body === undefined
        ? {}
        : {
            body: multipart
              ? (options.body as FormData)
              : JSON.stringify(options.body),
          }),
    });
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new ApiError(
      0,
      "Connexion à la boutique impossible. Vérifiez votre connexion internet et réessayez.",
    );
  }
  if (response.status === 204) {
    csrfToken = null;
    return undefined as T;
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 403) csrfToken = null;
    if (
      response.status === 403 &&
      data.error === "Invalid CSRF token." &&
      !retriedCsrf
    )
      return api<T>(path, options, true);
    throw new ApiError(
      response.status,
      data.error ?? "Une erreur est survenue. Veuillez réessayer.",
    );
  }
  if (data.csrfToken) csrfToken = data.csrfToken;
  return data;
}
