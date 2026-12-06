export async function api(url, options = {}) {
  const response = await fetch(url, { ...options, cache: "no-store", headers: {
    ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers,
  } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Unable to complete the request.");
  return data.result;
}
