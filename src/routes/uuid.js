const crypto = require("crypto");

/**
 * GET /api/uuid
 * Query params:
 *   - count (number, 1-50, default 1) — how many UUIDs to generate
 *   - version (string, "v4" only for now)
 */
function handleUuid(query) {
  const count = Math.min(50, Math.max(1, parseInt(query.count, 10) || 1));

  const uuids = Array.from({ length: count }, () => crypto.randomUUID());

  return {
    count,
    uuids: count === 1 ? uuids[0] : uuids,
  };
}

module.exports = { handleUuid };
