const crypto = require("crypto");

const CHARSETS = {
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{}|;:,.<>?",
};

/**
 * GET /api/password
 * Query params:
 *   - length (number, 8-128, default 16)
 *   - count (number, 1-20, default 1)
 *   - uppercase (boolean, default true)
 *   - lowercase (boolean, default true)
 *   - digits (boolean, default true)
 *   - symbols (boolean, default true)
 *   - exclude (string) — characters to exclude
 */
function handlePassword(query) {
  const length = Math.min(128, Math.max(8, parseInt(query.length, 10) || 16));
  const count = Math.min(20, Math.max(1, parseInt(query.count, 10) || 1));
  const exclude = query.exclude || "";

  // Build character pool
  const useLower = query.lowercase !== "false";
  const useUpper = query.uppercase !== "false";
  const useDigits = query.digits !== "false";
  const useSymbols = query.symbols !== "false";

  let pool = "";
  if (useLower) pool += CHARSETS.lowercase;
  if (useUpper) pool += CHARSETS.uppercase;
  if (useDigits) pool += CHARSETS.digits;
  if (useSymbols) pool += CHARSETS.symbols;

  // Remove excluded characters
  if (exclude) {
    pool = pool
      .split("")
      .filter((c) => !exclude.includes(c))
      .join("");
  }

  if (pool.length === 0) {
    return { error: "No characters available after applying filters", status: 400 };
  }

  const passwords = Array.from({ length: count }, () => generatePassword(pool, length));

  return {
    length,
    count,
    charset: {
      lowercase: useLower,
      uppercase: useUpper,
      digits: useDigits,
      symbols: useSymbols,
    },
    passwords: count === 1 ? passwords[0] : passwords,
    strength: estimateStrength(pool.length, length),
  };
}

function generatePassword(pool, length) {
  const bytes = crypto.randomBytes(length);
  let password = "";
  for (let i = 0; i < length; i++) {
    password += pool[bytes[i] % pool.length];
  }
  return password;
}

function estimateStrength(poolSize, length) {
  const bits = Math.floor(Math.log2(poolSize) * length);
  if (bits >= 128) return { bits, rating: "very strong" };
  if (bits >= 80) return { bits, rating: "strong" };
  if (bits >= 60) return { bits, rating: "moderate" };
  return { bits, rating: "weak" };
}

module.exports = { handlePassword };
