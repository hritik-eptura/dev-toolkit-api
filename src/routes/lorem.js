/**
 * GET /api/lorem
 * Query params:
 *   - paragraphs (number, 1-20, default 3)
 *   - sentences (number, 3-10 per paragraph, default 5)
 *   - format (string, "text"|"html", default "text")
 */

const WORDS = [
  "lorem", "ipsum", "dolor", "sit", "amet", "consectetur", "adipiscing", "elit",
  "sed", "do", "eiusmod", "tempor", "incididunt", "ut", "labore", "et", "dolore",
  "magna", "aliqua", "enim", "ad", "minim", "veniam", "quis", "nostrud",
  "exercitation", "ullamco", "laboris", "nisi", "aliquip", "ex", "ea", "commodo",
  "consequat", "duis", "aute", "irure", "in", "reprehenderit", "voluptate",
  "velit", "esse", "cillum", "fugiat", "nulla", "pariatur", "excepteur", "sint",
  "occaecat", "cupidatat", "non", "proident", "sunt", "culpa", "qui", "officia",
  "deserunt", "mollit", "anim", "id", "est", "laborum", "at", "vero", "eos",
  "accusamus", "iusto", "odio", "dignissimos", "ducimus", "blanditiis",
  "praesentium", "voluptatum", "deleniti", "atque", "corrupti", "quos", "dolores",
  "quas", "molestias", "recusandae", "itaque", "earum", "rerum", "hic", "tenetur",
  "sapiente", "delectus", "reiciendis", "voluptatibus", "maiores", "alias",
  "perferendis", "doloribus", "asperiores", "repellat", "temporibus", "quibusdam",
  "illum", "fugit", "quo", "voluptas", "aspernatur", "aut", "odit", "fugit",
];

function handleLorem(query) {
  const paragraphs = Math.min(20, Math.max(1, parseInt(query.paragraphs, 10) || 3));
  const sentencesPerParagraph = Math.min(10, Math.max(3, parseInt(query.sentences, 10) || 5));
  const format = (query.format || "text").toLowerCase();

  if (!["text", "html"].includes(format)) {
    return { error: 'Format must be "text" or "html"', status: 400 };
  }

  const result = [];
  for (let p = 0; p < paragraphs; p++) {
    const sentences = [];
    for (let s = 0; s < sentencesPerParagraph; s++) {
      sentences.push(generateSentence(p === 0 && s === 0));
    }
    result.push(sentences.join(" "));
  }

  const text =
    format === "html"
      ? result.map((p) => `<p>${p}</p>`).join("\n")
      : result.join("\n\n");

  return {
    paragraphs,
    sentencesPerParagraph,
    format,
    wordCount: text.split(/\s+/).length,
    text,
  };
}

function generateSentence(isFirst) {
  const length = 8 + Math.floor(Math.random() * 12); // 8-19 words
  const words = [];

  for (let i = 0; i < length; i++) {
    const word = WORDS[Math.floor(Math.random() * WORDS.length)];
    words.push(word);
  }

  // First sentence always starts with "Lorem ipsum dolor sit amet"
  if (isFirst) {
    words.splice(0, 5, "lorem", "ipsum", "dolor", "sit", "amet");
  }

  // Capitalize first word
  words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);

  // Add comma after a random word in the middle (for natural feel)
  if (words.length > 6) {
    const commaPos = 3 + Math.floor(Math.random() * (words.length - 6));
    words[commaPos] += ",";
  }

  return words.join(" ") + ".";
}

module.exports = { handleLorem };
