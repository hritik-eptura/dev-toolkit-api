const http = require("http");
const { URL } = require("url");
const { RateLimiter } = require("./middleware/rateLimit");
const { logRequest } = require("./middleware/logger");

// Route handlers
const { handleUuid } = require("./routes/uuid");
const { handleHash } = require("./routes/hash");
const { handlePassword } = require("./routes/password");
const { handleColor } = require("./routes/color");
const { handleLorem } = require("./routes/lorem");
const { handleEncode } = require("./routes/encode");
const { handleTimestamp } = require("./routes/timestamp");
const { handleJwtDecode } = require("./routes/jwt");
const { handleHealth } = require("./routes/health");

const PORT = process.env.PORT || 3000;
const limiter = new RateLimiter({ windowMs: 60_000, max: 120 });

// ─── Endpoint registry (used for both routing and docs) ──────────────
const ENDPOINTS = [
  {
    method: "GET",
    path: "/api/uuid",
    summary: "Generate UUIDs",
    params: [
      { name: "count", type: "number", default: "1", desc: "Number of UUIDs (1-50)" },
    ],
    example: "/api/uuid?count=5",
  },
  {
    method: "GET/POST",
    path: "/api/hash",
    summary: "Hash text with various algorithms",
    params: [
      { name: "text", type: "string", default: "-", desc: "Text to hash (required)" },
      { name: "algorithm", type: "string", default: "sha256", desc: "md5, sha1, sha256, sha512" },
      { name: "encoding", type: "string", default: "hex", desc: "hex or base64" },
    ],
    example: '/api/hash?text=hello&algorithm=sha256',
  },
  {
    method: "GET",
    path: "/api/password",
    summary: "Generate secure passwords",
    params: [
      { name: "length", type: "number", default: "16", desc: "Password length (8-128)" },
      { name: "count", type: "number", default: "1", desc: "Number of passwords (1-20)" },
      { name: "uppercase", type: "boolean", default: "true", desc: "Include uppercase" },
      { name: "lowercase", type: "boolean", default: "true", desc: "Include lowercase" },
      { name: "digits", type: "boolean", default: "true", desc: "Include digits" },
      { name: "symbols", type: "boolean", default: "true", desc: "Include symbols" },
      { name: "exclude", type: "string", default: "-", desc: "Characters to exclude" },
    ],
    example: "/api/password?length=24&count=3",
  },
  {
    method: "GET",
    path: "/api/color",
    summary: "Generate color palettes",
    params: [
      { name: "count", type: "number", default: "5", desc: "Colors in palette (1-20)" },
      { name: "format", type: "string", default: "hex", desc: "hex, rgb, or hsl" },
      { name: "harmony", type: "string", default: "random", desc: "random, analogous, complementary, triadic, monochromatic" },
    ],
    example: "/api/color?count=5&harmony=analogous&format=hex",
  },
  {
    method: "GET",
    path: "/api/lorem",
    summary: "Generate lorem ipsum text",
    params: [
      { name: "paragraphs", type: "number", default: "3", desc: "Number of paragraphs (1-20)" },
      { name: "sentences", type: "number", default: "5", desc: "Sentences per paragraph (3-10)" },
      { name: "format", type: "string", default: "text", desc: "text or html" },
    ],
    example: "/api/lorem?paragraphs=2&sentences=4",
  },
  {
    method: "GET/POST",
    path: "/api/encode",
    summary: "Encode/decode text (Base64, URL, Hex)",
    params: [
      { name: "text", type: "string", default: "-", desc: "Text to encode/decode (required)" },
      { name: "action", type: "string", default: "encode", desc: "encode or decode" },
      { name: "type", type: "string", default: "base64", desc: "base64, url, or hex" },
    ],
    example: "/api/encode?text=Hello%20World&type=base64",
  },
  {
    method: "GET",
    path: "/api/timestamp",
    summary: "Convert and inspect timestamps",
    params: [
      { name: "value", type: "string", default: "now", desc: "Unix timestamp, ISO string, or empty for now" },
      { name: "timezone", type: "string", default: "UTC", desc: "IANA timezone name" },
    ],
    example: "/api/timestamp?value=1700000000&timezone=America/New_York",
  },
  {
    method: "GET/POST",
    path: "/api/jwt/decode",
    summary: "Decode JWT tokens (no verification)",
    params: [
      { name: "token", type: "string", default: "-", desc: "JWT token to decode (required)" },
    ],
    example: "/api/jwt/decode?token=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U",
  },
  {
    method: "GET",
    path: "/api/health",
    summary: "Server health and system info",
    params: [],
    example: "/api/health",
  },
];

// ─── Router ──────────────────────────────────────────────────────────
const ROUTES = {
  "/api/uuid": (q) => handleUuid(q),
  "/api/hash": (q, b) => handleHash(q, b),
  "/api/password": (q) => handlePassword(q),
  "/api/color": (q) => handleColor(q),
  "/api/lorem": (q) => handleLorem(q),
  "/api/encode": (q, b) => handleEncode(q, b),
  "/api/timestamp": (q) => handleTimestamp(q),
  "/api/jwt/decode": (q, b) => handleJwtDecode(q, b),
  "/api/health": () => handleHealth(),
};

// ─── Server ──────────────────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  const startTime = Date.now();

  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  // Rate limiting
  const ip = req.socket.remoteAddress || "unknown";
  const rateResult = limiter.check(ip);
  res.setHeader("X-RateLimit-Remaining", rateResult.remaining);
  res.setHeader("X-RateLimit-Reset", new Date(rateResult.resetTime).toISOString());

  if (!rateResult.allowed) {
    sendJson(res, { error: "Rate limit exceeded. Try again later." }, 429);
    logRequest(req, 429, startTime);
    return;
  }

  // Parse URL
  const parsedUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = parsedUrl.pathname;
  const query = Object.fromEntries(parsedUrl.searchParams);

  // Landing page
  if (pathname === "/" || pathname === "/api") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(generateDocsHtml());
    logRequest(req, 200, startTime);
    return;
  }

  // API routes
  const handler = ROUTES[pathname];
  if (!handler) {
    sendJson(res, { error: "Not found", availableEndpoints: ENDPOINTS.map((e) => e.path) }, 404);
    logRequest(req, 404, startTime);
    return;
  }

  try {
    let body = null;
    if (req.method === "POST") {
      body = await parseBody(req);
    }

    const result = handler(query, body);
    const statusCode = typeof result.status === "number" ? result.status : 200;
    if (typeof result.status === "number") delete result.status;
    sendJson(res, result, statusCode);
    logRequest(req, statusCode, startTime);
  } catch (err) {
    console.error("Error handling request:", err);
    sendJson(res, { error: "Internal server error" }, 500);
    logRequest(req, 500, startTime);
  }
});

// ─── Helpers ─────────────────────────────────────────────────────────
function sendJson(res, data, statusCode = 200) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data, null, 2));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function generateDocsHtml() {
  const endpointCards = ENDPOINTS.map(
    (ep) => `
    <div class="card">
      <div class="card-header">
        <span class="method">${ep.method}</span>
        <code class="path">${ep.path}</code>
      </div>
      <p class="summary">${ep.summary}</p>
      ${
        ep.params.length > 0
          ? `<div class="params">
              <div class="param-header">
                <span>Parameter</span><span>Type</span><span>Default</span><span>Description</span>
              </div>
              ${ep.params
                .map(
                  (p) => `
                <div class="param-row">
                  <code>${p.name}</code><span>${p.type}</span><span>${p.default}</span><span>${p.desc}</span>
                </div>`
                )
                .join("")}
            </div>`
          : ""
      }
      <div class="try-it">
        <span>Try it:</span>
        <a href="${ep.example}" target="_blank"><code>${ep.example}</code></a>
      </div>
    </div>`
  ).join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dev Toolkit API</title>
  <style>
    :root {
      --bg: #0a0a0f;
      --surface: #12121a;
      --border: #1e1e2e;
      --text: #e0e0e8;
      --text-dim: #8888a0;
      --accent: #7c5cfc;
      --accent-glow: rgba(124, 92, 252, 0.15);
      --green: #22c55e;
      --blue: #3b82f6;
      --orange: #f97316;
    }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.6;
      padding: 2rem;
    }
    .container { max-width: 900px; margin: 0 auto; }
    header {
      text-align: center;
      padding: 3rem 0 2rem;
      border-bottom: 1px solid var(--border);
      margin-bottom: 2rem;
    }
    h1 {
      font-size: 2.5rem;
      background: linear-gradient(135deg, var(--accent), var(--blue));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      margin-bottom: 0.5rem;
    }
    header p { color: var(--text-dim); font-size: 1.1rem; }
    .badge {
      display: inline-block;
      padding: 0.2rem 0.6rem;
      background: var(--accent-glow);
      color: var(--accent);
      border: 1px solid var(--accent);
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 600;
      margin-top: 1rem;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 1.5rem;
      margin-bottom: 1.5rem;
      transition: border-color 0.2s;
    }
    .card:hover { border-color: var(--accent); }
    .card-header { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.5rem; }
    .method {
      padding: 0.15rem 0.5rem;
      background: rgba(34, 197, 94, 0.15);
      color: var(--green);
      border-radius: 4px;
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.05em;
    }
    .path { font-size: 1rem; color: var(--text); }
    .summary { color: var(--text-dim); font-size: 0.9rem; margin-bottom: 1rem; }
    .params {
      background: var(--bg);
      border-radius: 8px;
      padding: 0.75rem;
      margin-bottom: 0.75rem;
      font-size: 0.85rem;
    }
    .param-header {
      display: grid;
      grid-template-columns: 1fr 0.6fr 0.6fr 2fr;
      gap: 0.5rem;
      color: var(--text-dim);
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding-bottom: 0.5rem;
      border-bottom: 1px solid var(--border);
      margin-bottom: 0.5rem;
    }
    .param-row {
      display: grid;
      grid-template-columns: 1fr 0.6fr 0.6fr 2fr;
      gap: 0.5rem;
      padding: 0.3rem 0;
    }
    .param-row code { color: var(--accent); }
    .try-it {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.85rem;
    }
    .try-it span { color: var(--text-dim); }
    .try-it a {
      color: var(--blue);
      text-decoration: none;
    }
    .try-it a:hover { text-decoration: underline; }
    .try-it code { font-size: 0.8rem; }
    footer {
      text-align: center;
      padding: 2rem 0;
      color: var(--text-dim);
      font-size: 0.85rem;
      border-top: 1px solid var(--border);
      margin-top: 1rem;
    }
    footer span { color: var(--accent); }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>Dev Toolkit API</h1>
      <p>A collection of everyday developer utilities — zero dependencies, one URL.</p>
      <div class="badge">v1.0.0 &bull; ${ENDPOINTS.length} endpoints &bull; zero dependencies</div>
    </header>
    ${endpointCards}
    <footer>
      Built with <span>&hearts;</span> using only Node.js built-in modules &bull; No external dependencies
    </footer>
  </div>
</body>
</html>`;
}

// ─── Start ───────────────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════════╗
  ║         Dev Toolkit API  v1.0.0              ║
  ║──────────────────────────────────────────────║
  ║  Server running on http://localhost:${String(PORT).padEnd(5)}    ║
  ║  Endpoints: ${String(ENDPOINTS.length).padEnd(2)} available                     ║
  ║  Dependencies: 0 (pure Node.js)              ║
  ╚══════════════════════════════════════════════╝
  `);
});

module.exports = { server };
