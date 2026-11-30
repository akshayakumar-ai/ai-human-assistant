import { API_CONFIG } from "../config/apiConfig";

export async function checkBackendHealth() {
  const res = await fetch(`${API_CONFIG.baseUrl}${API_CONFIG.endpoints.health}`);
  if (!res.ok) {
    throw new Error(`Backend health check failed (${res.status})`);
  }
  return res.json();
}

export async function saveApiKeys(payload) {
  const res = await fetch(`${API_CONFIG.baseUrl}${API_CONFIG.endpoints.configKeys}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Failed to save API keys (${res.status})`);
  }
  return data;
}

export async function sendChatMessage({ sessionId, message }) {
  const res = await fetch(`${API_CONFIG.baseUrl}${API_CONFIG.endpoints.chat}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, message }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.code = data.code || "API_ERROR";
    err.status = res.status;
    throw err;
  }

  return data;
}

export async function clearChatSession(sessionId) {
  try {
    await fetch(`${API_CONFIG.baseUrl}${API_CONFIG.endpoints.chat}/clear`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    });
  } catch {
    // Ignore network errors when clearing backend session memory
  }
}
