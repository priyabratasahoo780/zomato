export const STORAGE_KEYS = {
  gatewayUrl: "zomato_gateway_url",
  token: "zomato_jwt_token",
  email: "zomato_user_email"
};

export function getDefaultGatewayUrl() {
  return (
    localStorage.getItem(STORAGE_KEYS.gatewayUrl) ||
    import.meta.env.VITE_API_GATEWAY_URL ||
    "http://localhost:4000"
  );
}

export async function apiFetch(baseUrl, path, { token, ...options } = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const response = await fetch(`${normalizedBase}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}
