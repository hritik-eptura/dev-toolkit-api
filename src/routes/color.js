const crypto = require("crypto");

/**
 * GET /api/color
 * Query params:
 *   - count (number, 1-20, default 5) — colors in the palette
 *   - format (string, "hex"|"rgb"|"hsl", default "hex")
 *   - harmony (string, "random"|"analogous"|"complementary"|"triadic"|"monochromatic", default "random")
 */
function handleColor(query) {
  const count = Math.min(20, Math.max(1, parseInt(query.count, 10) || 5));
  const format = (query.format || "hex").toLowerCase();
  const harmony = (query.harmony || "random").toLowerCase();

  if (!["hex", "rgb", "hsl"].includes(format)) {
    return { error: 'Format must be "hex", "rgb", or "hsl"', status: 400 };
  }

  const harmonies = ["random", "analogous", "complementary", "triadic", "monochromatic"];
  if (!harmonies.includes(harmony)) {
    return { error: `Harmony must be one of: ${harmonies.join(", ")}`, status: 400 };
  }

  const hslColors = generateHarmony(harmony, count);
  const colors = hslColors.map((hsl) => formatColor(hsl, format));

  return {
    count,
    format,
    harmony,
    colors,
  };
}

function generateHarmony(harmony, count) {
  const baseHue = randomInt(360);
  const baseSat = 60 + randomInt(30); // 60-90%
  const baseLit = 40 + randomInt(20); // 40-60%

  switch (harmony) {
    case "analogous":
      return Array.from({ length: count }, (_, i) => ({
        h: (baseHue + i * 30) % 360,
        s: baseSat + randomInt(10) - 5,
        l: baseLit + randomInt(10) - 5,
      }));

    case "complementary":
      return Array.from({ length: count }, (_, i) => ({
        h: (baseHue + (i % 2 === 0 ? 0 : 180) + randomInt(20) - 10) % 360,
        s: baseSat + randomInt(10) - 5,
        l: baseLit + randomInt(15) - 7,
      }));

    case "triadic":
      return Array.from({ length: count }, (_, i) => ({
        h: (baseHue + (i % 3) * 120 + randomInt(10) - 5) % 360,
        s: baseSat + randomInt(10) - 5,
        l: baseLit + randomInt(10) - 5,
      }));

    case "monochromatic":
      return Array.from({ length: count }, (_, i) => ({
        h: baseHue,
        s: baseSat,
        l: Math.max(10, Math.min(90, 20 + i * Math.floor(60 / count))),
      }));

    default: // random
      return Array.from({ length: count }, () => ({
        h: randomInt(360),
        s: 40 + randomInt(50),
        l: 30 + randomInt(40),
      }));
  }
}

function formatColor({ h, s, l }, format) {
  s = Math.max(0, Math.min(100, s));
  l = Math.max(0, Math.min(100, l));

  if (format === "hsl") {
    return `hsl(${h}, ${s}%, ${l}%)`;
  }

  // Convert HSL to RGB
  const [r, g, b] = hslToRgb(h, s, l);

  if (format === "rgb") {
    return `rgb(${r}, ${g}, ${b})`;
  }

  // hex
  return (
    "#" +
    [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")
  );
}

function hslToRgb(h, s, l) {
  s /= 100;
  l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r, g, b;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

function randomInt(max) {
  return crypto.randomBytes(2).readUInt16BE() % max;
}

module.exports = { handleColor };
