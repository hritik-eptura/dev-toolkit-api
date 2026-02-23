/**
 * GET /api/jwt/decode
 * Query params:
 *   - token (string, required) — JWT to decode (no verification, just decode)
 *
 * POST /api/jwt/decode
 * Body: { token }
 */
function handleJwtDecode(query, body) {
  const token = query.token || (body && body.token);

  if (!token) {
    return { error: "Missing required parameter: token", status: 400 };
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    return { error: "Invalid JWT format: expected 3 dot-separated parts", status: 400 };
  }

  try {
    const header = JSON.parse(base64UrlDecode(parts[0]));
    const payload = JSON.parse(base64UrlDecode(parts[1]));

    const result = {
      header,
      payload,
      signature: parts[2],
    };

    // Add human-readable timestamps if present
    if (payload.iat) result.issuedAt = new Date(payload.iat * 1000).toISOString();
    if (payload.exp) {
      result.expiresAt = new Date(payload.exp * 1000).toISOString();
      result.isExpired = Date.now() > payload.exp * 1000;
    }
    if (payload.nbf) result.notBefore = new Date(payload.nbf * 1000).toISOString();

    return result;
  } catch (err) {
    return { error: `Failed to decode JWT: ${err.message}`, status: 400 };
  }
}

function base64UrlDecode(str) {
  // Convert base64url to base64
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  // Add padding
  while (base64.length % 4 !== 0) base64 += "=";
  return Buffer.from(base64, "base64").toString("utf-8");
}

module.exports = { handleJwtDecode };
