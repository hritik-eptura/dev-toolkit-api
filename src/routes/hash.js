const crypto = require("crypto");

const SUPPORTED_ALGORITHMS = ["md5", "sha1", "sha256", "sha512"];

/**
 * GET /api/hash
 * Query params:
 *   - text (string, required) — the text to hash
 *   - algorithm (string, default "sha256") — hash algorithm
 *   - encoding (string, "hex"|"base64", default "hex")
 *
 * POST /api/hash
 * Body: { text, algorithm?, encoding? }
 */
function handleHash(query, body) {
  const text = query.text || (body && body.text);
  const algorithm = (query.algorithm || (body && body.algorithm) || "sha256").toLowerCase();
  const encoding = (query.encoding || (body && body.encoding) || "hex").toLowerCase();

  if (!text) {
    return { error: "Missing required parameter: text", status: 400 };
  }

  if (!SUPPORTED_ALGORITHMS.includes(algorithm)) {
    return {
      error: `Unsupported algorithm. Supported: ${SUPPORTED_ALGORITHMS.join(", ")}`,
      status: 400,
    };
  }

  if (!["hex", "base64"].includes(encoding)) {
    return { error: 'Encoding must be "hex" or "base64"', status: 400 };
  }

  const hash = crypto.createHash(algorithm).update(text).digest(encoding);

  return {
    original: text,
    algorithm,
    encoding,
    hash,
  };
}

module.exports = { handleHash };
