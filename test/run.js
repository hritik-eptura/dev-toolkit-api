/**
 * Zero-dependency test suite for Dev Toolkit API.
 * Starts the server, runs all tests, then shuts down.
 */
const http = require("http");

const BASE_URL = "http://localhost:3001";
let passed = 0;
let failed = 0;

// Override port for testing
process.env.PORT = "3001";

async function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const opts = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: options.method || "GET",
      headers: options.headers || {},
    };

    const req = http.request(opts, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: res.headers["content-type"]?.includes("json")
              ? JSON.parse(data)
              : data,
          });
        } catch {
          resolve({ status: res.statusCode, headers: res.headers, body: data });
        }
      });
    });

    req.on("error", reject);

    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    req.end();
  });
}

function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(`  \x1b[32m✓\x1b[0m ${message}`);
  } else {
    failed++;
    console.log(`  \x1b[31m✗\x1b[0m ${message}`);
  }
}

async function runTests() {
  console.log("\n\x1b[1mDev Toolkit API — Test Suite\x1b[0m\n");

  // ── UUID ──────────────────────────────────
  console.log("\x1b[36m/api/uuid\x1b[0m");
  {
    const res = await request("/api/uuid");
    assert(res.status === 200, "returns 200");
    assert(typeof res.body.uuids === "string", "returns a single UUID string");
    assert(/^[0-9a-f-]{36}$/.test(res.body.uuids), "UUID format is valid");
  }
  {
    const res = await request("/api/uuid?count=3");
    assert(res.status === 200, "count=3 returns 200");
    assert(Array.isArray(res.body.uuids) && res.body.uuids.length === 3, "returns 3 UUIDs");
  }

  // ── Hash ──────────────────────────────────
  console.log("\n\x1b[36m/api/hash\x1b[0m");
  {
    const res = await request("/api/hash?text=hello&algorithm=sha256");
    assert(res.status === 200, "returns 200");
    assert(
      res.body.hash === "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824",
      "SHA256 of 'hello' is correct"
    );
  }
  {
    const res = await request("/api/hash");
    assert(res.status === 400, "missing text returns 400");
  }
  {
    const res = await request("/api/hash?text=hello&algorithm=fake");
    assert(res.status === 400, "unsupported algorithm returns 400");
  }

  // ── Password ──────────────────────────────
  console.log("\n\x1b[36m/api/password\x1b[0m");
  {
    const res = await request("/api/password");
    assert(res.status === 200, "returns 200");
    assert(typeof res.body.passwords === "string", "returns a password string");
    assert(res.body.passwords.length === 16, "default length is 16");
    assert(res.body.strength && res.body.strength.bits > 0, "includes strength info");
  }
  {
    const res = await request("/api/password?length=32&count=5&symbols=false");
    assert(res.status === 200, "custom params return 200");
    assert(Array.isArray(res.body.passwords) && res.body.passwords.length === 5, "returns 5 passwords");
    assert(res.body.passwords[0].length === 32, "password length is 32");
  }

  // ── Color ─────────────────────────────────
  console.log("\n\x1b[36m/api/color\x1b[0m");
  {
    const res = await request("/api/color");
    assert(res.status === 200, "returns 200");
    assert(Array.isArray(res.body.colors) && res.body.colors.length === 5, "returns 5 colors by default");
    assert(res.body.colors[0].startsWith("#"), "returns hex format by default");
  }
  {
    const res = await request("/api/color?format=rgb&harmony=triadic&count=3");
    assert(res.status === 200, "custom params return 200");
    assert(res.body.colors[0].startsWith("rgb("), "returns rgb format");
  }

  // ── Lorem ─────────────────────────────────
  console.log("\n\x1b[36m/api/lorem\x1b[0m");
  {
    const res = await request("/api/lorem");
    assert(res.status === 200, "returns 200");
    assert(res.body.text.startsWith("Lorem ipsum dolor sit amet"), "starts with classic lorem ipsum");
    assert(res.body.wordCount > 50, "has substantial word count");
  }
  {
    const res = await request("/api/lorem?format=html&paragraphs=2");
    assert(res.status === 200, "HTML format returns 200");
    assert(res.body.text.includes("<p>"), "contains HTML paragraph tags");
  }

  // ── Encode ────────────────────────────────
  console.log("\n\x1b[36m/api/encode\x1b[0m");
  {
    const res = await request("/api/encode?text=Hello%20World");
    assert(res.status === 200, "returns 200");
    assert(res.body.result === "SGVsbG8gV29ybGQ=", "Base64 encoding is correct");
  }
  {
    const res = await request("/api/encode?text=SGVsbG8gV29ybGQ=&action=decode");
    assert(res.status === 200, "decode returns 200");
    assert(res.body.result === "Hello World", "Base64 decoding is correct");
  }
  {
    const res = await request("/api/encode?text=hello%20world&type=hex");
    assert(res.status === 200, "hex encoding returns 200");
    assert(res.body.result === "68656c6c6f20776f726c64", "hex encoding is correct");
  }

  // ── Timestamp ─────────────────────────────
  console.log("\n\x1b[36m/api/timestamp\x1b[0m");
  {
    const res = await request("/api/timestamp");
    assert(res.status === 200, "returns 200 for 'now'");
    assert(res.body.iso8601, "contains ISO 8601 string");
    assert(res.body.parts && res.body.parts.dayOfWeek, "contains date parts");
  }
  {
    const res = await request("/api/timestamp?value=1700000000");
    assert(res.status === 200, "unix timestamp returns 200");
    assert(res.body.iso8601 === "2023-11-14T22:13:20.000Z", "converts unix timestamp correctly");
  }
  {
    const res = await request("/api/timestamp?value=invalid-date");
    assert(res.status === 400, "invalid date returns 400");
  }

  // ── JWT ───────────────────────────────────
  console.log("\n\x1b[36m/api/jwt/decode\x1b[0m");
  {
    const token = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U";
    const res = await request(`/api/jwt/decode?token=${token}`);
    assert(res.status === 200, "returns 200");
    assert(res.body.header && res.body.header.alg === "HS256", "decodes header correctly");
    assert(res.body.payload && res.body.payload.sub === "1234567890", "decodes payload correctly");
  }
  {
    const res = await request("/api/jwt/decode");
    assert(res.status === 400, "missing token returns 400");
  }

  // ── Health ────────────────────────────────
  console.log("\n\x1b[36m/api/health\x1b[0m");
  {
    const res = await request("/api/health");
    assert(res.status === 200, "returns 200");
    assert(res.body.status === "healthy", "status is healthy");
    assert(res.body.node, "includes node version");
    assert(res.body.memory && res.body.system, "includes memory and system info");
  }

  // ── 404 ───────────────────────────────────
  console.log("\n\x1b[36m404 handling\x1b[0m");
  {
    const res = await request("/api/nonexistent");
    assert(res.status === 404, "unknown route returns 404");
    assert(Array.isArray(res.body.availableEndpoints), "includes available endpoints");
  }

  // ── CORS ──────────────────────────────────
  console.log("\n\x1b[36mCORS headers\x1b[0m");
  {
    const res = await request("/api/health");
    assert(res.headers["access-control-allow-origin"] === "*", "CORS Allow-Origin is *");
  }

  // ── Rate limit headers ────────────────────
  console.log("\n\x1b[36mRate limit headers\x1b[0m");
  {
    const res = await request("/api/health");
    assert(res.headers["x-ratelimit-remaining"] !== undefined, "includes X-RateLimit-Remaining");
    assert(res.headers["x-ratelimit-reset"] !== undefined, "includes X-RateLimit-Reset");
  }

  // ── Summary ───────────────────────────────
  console.log(`\n${"─".repeat(45)}`);
  console.log(`\x1b[1mResults: ${passed} passed, ${failed} failed, ${passed + failed} total\x1b[0m`);
  if (failed > 0) {
    console.log("\x1b[31mSome tests failed!\x1b[0m\n");
  } else {
    console.log("\x1b[32mAll tests passed!\x1b[0m\n");
  }

  return failed === 0;
}

// ─── Main ────────────────────────────────────
async function main() {
  // Start the server
  const { server } = require("../src/index");

  // Wait for server to be ready
  await new Promise((resolve) => setTimeout(resolve, 500));

  try {
    const success = await runTests();
    server.close();
    process.exit(success ? 0 : 1);
  } catch (err) {
    console.error("Test runner error:", err);
    server.close();
    process.exit(1);
  }
}

main();
