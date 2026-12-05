const TONE_MARK_TO_BASE_AND_TONE: Record<string, readonly [string, number]> = {
  ā: ["a", 1],
  á: ["a", 2],
  ǎ: ["a", 3],
  à: ["a", 4],
  ē: ["e", 1],
  é: ["e", 2],
  ě: ["e", 3],
  è: ["e", 4],
  ī: ["i", 1],
  í: ["i", 2],
  ǐ: ["i", 3],
  ì: ["i", 4],
  ō: ["o", 1],
  ó: ["o", 2],
  ǒ: ["o", 3],
  ò: ["o", 4],
  ū: ["u", 1],
  ú: ["u", 2],
  ǔ: ["u", 3],
  ù: ["u", 4],
  ǖ: ["ü", 1],
  ǘ: ["ü", 2],
  ǚ: ["ü", 3],
  ǜ: ["ü", 4],
  ń: ["n", 2],
  ň: ["n", 3],
  ǹ: ["n", 4],
  ḿ: ["m", 2],
};

function convertTokenToNumbered(token: string): string {
  const cleaned = token.trim().toLowerCase().replace(/['’]/g, "");

  if (!cleaned) {
    return "";
  }

  if (/^[a-züv:]+[1-5]$/i.test(cleaned)) {
    return cleaned.replace(/u:/g, "ü").replace(/v/g, "ü");
  }

  let detectedTone: number | null = null;
  let base = "";

  for (const char of cleaned) {
    const mapped = TONE_MARK_TO_BASE_AND_TONE[char];
    if (mapped) {
      base += mapped[0];
      detectedTone = mapped[1];
    } else {
      base += char;
    }
  }

  base = base.replace(/u:/g, "ü").replace(/v/g, "ü");

  if (!/^[a-zü]+$/.test(base)) {
    return token;
  }

  return `${base}${detectedTone ?? 5}`;
}

/**
 * Normalizes tone-marked or numbered Pinyin strings into space-separated
 * numbered Pinyin (e.g. "nǐ hǎo" -> "ni3 hao3", "ni3 hao3" -> "ni3 hao3").
 */
export function toNumberedPinyin(pinyin: string): string {
  const primaryReading = pinyin.split("/")[0] ?? pinyin;

  return primaryReading
    .trim()
    .replace(/['’]/g, " ")
    .split(/\s+/)
    .map(convertTokenToNumbered)
    .filter(Boolean)
    .join(" ");
}
