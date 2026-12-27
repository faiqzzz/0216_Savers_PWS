export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
  code?: string;
  errors?: Array<{ field: string; message: string }>;
}

export async function gatewayRequest<T = unknown>(
  path: string,
  options: RequestInit = {},
  accessToken?: string
): Promise<{ ok: boolean; status: number; json: ApiResponse<T> }> {
  const res = await fetch(`/api/gateway${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(options.headers || {}),
    },
  });

  let json: ApiResponse<T>;
  try {
    json = await res.json();
  } catch {
    json = {
      success: false,
      message: "Respons server tidak dapat dibaca.",
      data: null as T,
    };
  }

  return { ok: res.ok, status: res.status, json };
}
