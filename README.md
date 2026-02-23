# Dev Toolkit API

A **zero-dependency** developer utility API built with pure Node.js. 9 practical endpoints for everyday dev tasks — UUID generation, hashing, password generation, color palettes, JWT decoding, and more.

## Quick Start

```bash
# Clone and run
node src/index.js

# Or use npm
npm start

# Run with file watching (Node 18+)
npm run dev

# Run tests
npm test
```

The server starts on `http://localhost:3000` (override with `PORT` env var).

Visit the root URL for an interactive API documentation page.

## Endpoints

### `GET /api/uuid` — Generate UUIDs

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `count` | number | 1 | Number of UUIDs to generate (1-50) |

```bash
curl http://localhost:3000/api/uuid?count=3
```

### `GET/POST /api/hash` — Hash Text

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `text` | string | — | Text to hash (**required**) |
| `algorithm` | string | sha256 | md5, sha1, sha256, sha512 |
| `encoding` | string | hex | hex or base64 |

```bash
curl "http://localhost:3000/api/hash?text=hello&algorithm=sha256"
```

### `GET /api/password` — Generate Secure Passwords

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `length` | number | 16 | Password length (8-128) |
| `count` | number | 1 | Number of passwords (1-20) |
| `uppercase` | boolean | true | Include uppercase letters |
| `lowercase` | boolean | true | Include lowercase letters |
| `digits` | boolean | true | Include digits |
| `symbols` | boolean | true | Include symbols |
| `exclude` | string | — | Characters to exclude |

Includes entropy-based **strength estimation** in the response.

```bash
curl "http://localhost:3000/api/password?length=24&count=3&symbols=false"
```

### `GET /api/color` — Generate Color Palettes

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `count` | number | 5 | Colors in palette (1-20) |
| `format` | string | hex | hex, rgb, or hsl |
| `harmony` | string | random | random, analogous, complementary, triadic, monochromatic |

```bash
curl "http://localhost:3000/api/color?harmony=analogous&format=hex&count=5"
```

### `GET /api/lorem` — Lorem Ipsum Generator

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `paragraphs` | number | 3 | Number of paragraphs (1-20) |
| `sentences` | number | 5 | Sentences per paragraph (3-10) |
| `format` | string | text | text or html |

```bash
curl "http://localhost:3000/api/lorem?paragraphs=2&format=html"
```

### `GET/POST /api/encode` — Encode/Decode Text

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `text` | string | — | Text to process (**required**) |
| `action` | string | encode | encode or decode |
| `type` | string | base64 | base64, url, or hex |

```bash
# Encode
curl "http://localhost:3000/api/encode?text=Hello%20World&type=base64"

# Decode
curl "http://localhost:3000/api/encode?text=SGVsbG8gV29ybGQ=&action=decode"
```

### `GET /api/timestamp` — Timestamp Converter

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `value` | string | now | Unix timestamp (s/ms), ISO string, or empty |
| `timezone` | string | UTC | IANA timezone name |

Returns ISO 8601, unix timestamps, relative time, date parts (day of week, week number, etc.).

```bash
curl "http://localhost:3000/api/timestamp?value=1700000000&timezone=America/New_York"
```

### `GET/POST /api/jwt/decode` — JWT Decoder

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `token` | string | — | JWT to decode (**required**) |

Decodes header and payload, shows human-readable timestamps, and checks expiration status.

```bash
curl "http://localhost:3000/api/jwt/decode?token=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U"
```

### `GET /api/health` — Health Check

```bash
curl http://localhost:3000/api/health
```

Returns server uptime, Node version, memory usage, CPU count, and system info.

## Features

- **Zero dependencies** — uses only Node.js built-in modules
- **CORS enabled** — works from any frontend
- **Rate limiting** — 120 requests/minute per IP with `X-RateLimit-*` headers
- **Request logging** — color-coded method/status/duration in the console
- **Interactive docs** — visit `/` for a styled API documentation page
- **51 passing tests** — comprehensive test suite included

## Project Structure

```
dev-toolkit-api/
├── src/
│   ├── index.js              # Main server, routing, HTML docs
│   ├── routes/
│   │   ├── uuid.js           # UUID generation
│   │   ├── hash.js           # Text hashing
│   │   ├── password.js       # Password generation
│   │   ├── color.js          # Color palette generation
│   │   ├── lorem.js          # Lorem ipsum text
│   │   ├── encode.js         # Base64/URL/Hex encoding
│   │   ├── timestamp.js      # Timestamp conversion
│   │   ├── jwt.js            # JWT decoding
│   │   └── health.js         # Health check
│   └── middleware/
│       ├── rateLimit.js       # In-memory rate limiter
│       └── logger.js          # Request logger
├── test/
│   └── run.js                # Zero-dependency test suite
├── package.json
└── README.md
```

## Requirements

- Node.js >= 18.0.0

## License

MIT
