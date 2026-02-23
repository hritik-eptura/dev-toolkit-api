/**
 * GET /api/encode
 * Query params:
 *   - text (string, required)
 *   - action (string, "encode"|"decode", default "encode")
 *   - type (string, "base64"|"url"|"hex", default "base64")
 *
 * POST /api/encode
 * Body: { text, action?, type? }
 */
function handleEncode(query, body) {
  const text = query.text || (body && body.text);
  const action = (query.action || (body && body.action) || "encode").toLowerCase();
  const type = (query.type || (body && body.type) || "base64").toLowerCase();

  if (!text) {
    return { error: "Missing required parameter: text", status: 400 };
  }

  if (!["encode", "decode"].includes(action)) {
    return { error: 'Action must be "encode" or "decode"', status: 400 };
  }

  if (!["base64", "url", "hex"].includes(type)) {
    return { error: 'Type must be "base64", "url", or "hex"', status: 400 };
  }

  let result;
  try {
    if (action === "encode") {
      switch (type) {
        case "base64":
          result = Buffer.from(text, "utf-8").toString("base64");
          break;
        case "url":
          result = encodeURIComponent(text);
          break;
        case "hex":
          result = Buffer.from(text, "utf-8").toString("hex");
          break;
      }
    } else {
      switch (type) {
        case "base64":
          result = Buffer.from(text, "base64").toString("utf-8");
          break;
        case "url":
          result = decodeURIComponent(text);
          break;
        case "hex":
          result = Buffer.from(text, "hex").toString("utf-8");
          break;
      }
    }
  } catch (err) {
    return { error: `Failed to ${action}: ${err.message}`, status: 400 };
  }

  return {
    original: text,
    action,
    type,
    result,
  };
}

module.exports = { handleEncode };
