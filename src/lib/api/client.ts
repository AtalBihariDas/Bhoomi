interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

export class ApiRequestError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export async function requestApi<T, Meta extends object = object>(path: string, options?: RequestInit) {
  const response = await fetch(path, options);
  const result: (ApiResponse<T> & Meta) | null = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    throw new ApiRequestError(response.status, result?.error || 'Could not complete the request.');
  }
  return result;
}
