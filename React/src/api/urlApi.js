const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8002";

export async function createShortUrl({ originalUrl, customAlias, expiresInDays }) {
  const payload = {
    originalUrl: originalUrl.trim(),
    ...(customAlias && customAlias.trim() ? { customAlias: customAlias.trim() } : {}),
    ...(expiresInDays ? { expiresInDays: Number(expiresInDays) } : {}),
  };

  const response = await fetch(`${API_BASE_URL}/api/urls/shorten`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let errorMessage = `Request failed (${response.status})`;

    try {
      const errorData = await response.json();
      if (response.status === 429) {
        errorMessage = errorData.error || "Rate limit exceeded: max 10 requests per 30 minutes.";
      } else if (response.status === 409) {
        errorMessage = errorData.message || `Custom alias "${customAlias}" is already in use.`;
      } else if (errorData.message) {
        errorMessage = errorData.message;
      } else if (errorData.error) {
        errorMessage = errorData.error;
      }
    } catch {
      if (response.status === 429) {
        errorMessage = "Rate limit exceeded. Please wait before creating more links.";
      }
    }

    const error = new Error(errorMessage);
    error.status = response.status;
    throw error;
  }

  return response.json();
}

export async function deleteShortUrl(shortCode) {
  const response = await fetch(`${API_BASE_URL}/api/urls/${encodeURIComponent(shortCode)}`, {
    method: "DELETE",
  });

  // Treat 204 (deleted) and 404 (already expired/removed in Redis) as success for UI cleanup
  if (response.status === 204 || response.status === 404) {
    return true;
  }

  throw new Error(`Failed to delete short link (${response.status})`);
}