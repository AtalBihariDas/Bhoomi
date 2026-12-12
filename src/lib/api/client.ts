interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

export async function requestApi<T, Meta extends object = object>(path: string, options?: RequestInit) {
  const response = await fetch(path, options);
  const result: ApiResponse<T> & Meta = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.error || 'Could not complete the request.');
  }
  return result;
}
