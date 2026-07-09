import type { Faq } from "./supabase";

const STOPWORDS = new Set([
  "de", "la", "el", "en", "un", "una", "unos", "unas", "que", "qué", "como", "cómo",
  "para", "por", "si", "no", "me", "mi", "mis", "tu", "tus", "es", "son", "hay",
  "puedo", "puede", "pueden", "hacer", "hacerme", "hacerlo", "hago", "quiero",
  "quisiera", "tengo", "tiene", "tienen", "con", "sin", "y", "o", "del", "las",
  "los", "se", "esta", "este", "estos", "estas", "muy", "tan", "mas", "más", "ya",
  "eso", "esa", "ese", "esos", "esas", "cuando", "cuándo", "donde", "dónde", "cual",
  "cuál", "cuales", "cuáles", "cuanto", "cuánto", "cuanta", "cuánta", "cuantos",
  "cuántos", "cuantas", "cuántas", "luego", "entonces", "alli", "allí", "aqui",
  "aquí", "ahi", "ahí", "algo", "alguna", "algunas", "alguno", "algunos", "mismo",
  "misma", "mismos", "mismas", "sobre", "entre", "hasta", "desde", "mientras",
  "tambien", "también", "pero", "porque", "aunque", "voy", "va", "vamos", "sera",
  "será", "seria", "sería", "fue", "era", "al", "lo", "le", "les", "nos", "tú",
  "usted", "ustedes", "pasa", "pasar", "paso", "estoy", "estas", "estan", "están",
  "soy", "eres", "tras", "despues", "después",
]);

// Variantes coloquiales -> término que realmente aparece en la base de FAQs.
const SYNONYMS: Record<string, string> = {
  doler: "duele", dolor: "duele", dolio: "duele", duelen: "duele", doloroso: "duele",
  cuesta: "precio", costar: "precio", cuestan: "precio", vale: "precio", sale: "precio",
  caro: "precio", cara: "precio", barato: "precio", barata: "precio",
  turno: "cita", reservar: "reserva", agendar: "reserva", agendo: "reserva",
  tatuaje: "micropigmentacion", tatuar: "micropigmentacion", tatuado: "micropigmentacion",
  micro: "micropigmentacion",
  estacionamiento: "parking", auto: "parking", coche: "parking",
  cancelar: "reprogramar", anular: "reprogramar",
  arrepentir: "arrepiento", arrepenti: "arrepiento",
};

export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

function tokenize(s: string): string[] {
  return normalize(s)
    .replace(/[¿?¡!.,;:()"'%€]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w))
    .map((t) => SYNONYMS[t] || t);
}

function levenshtein(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [
    i,
    ...Array(b.length).fill(0),
  ]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

function fuzzyIncludes(tokens: string[], word: string): boolean {
  if (tokens.includes(word)) return true;
  return tokens.some((t) => {
    // Safe for plurals/short variants (ceja/cejas, cita/citas): prefix containment.
    if (t.length >= 4 && word.length >= 4 && (t.startsWith(word) || word.startsWith(t))) {
      return true;
    }
    // Typo tolerance, restricted to longer words to avoid unrelated-word collisions
    // (e.g. "precio" vs "previo" are both valid Spanish words at edit distance 1).
    if (t.length >= 7 && word.length >= 7 && Math.abs(t.length - word.length) <= 2) {
      return levenshtein(t, word) <= 1;
    }
    return false;
  });
}

interface PreparedFaq extends Faq {
  qTokens: string[];
  aTokens: string[];
  catTokens: string[];
}

export function prepareFaqs(faqs: Faq[]): PreparedFaq[] {
  return faqs.map((f) => ({
    ...f,
    qTokens: tokenize(f.question),
    aTokens: tokenize(f.answer),
    catTokens: tokenize(f.category || ""),
  }));
}

const MATCH_RATIO_THRESHOLD = 0.5;

export function findBestMatch(query: string, prepared: PreparedFaq[]): Faq | null {
  const qTokens = tokenize(query);
  if (qTokens.length === 0) return null;

  let best: PreparedFaq | null = null;
  let bestScore = 0;

  for (const entry of prepared) {
    let matched = 0;
    for (const t of qTokens) {
      if (entry.qTokens.includes(t)) matched += 1.0;
      else if (entry.catTokens.includes(t)) matched += 0.8;
      else if (fuzzyIncludes(entry.qTokens, t)) matched += 0.85;
      else if (entry.aTokens.includes(t)) matched += 0.4;
    }
    const ratio = matched / qTokens.length;
    if (ratio > bestScore) {
      bestScore = ratio;
      best = entry;
    }
  }

  return bestScore >= MATCH_RATIO_THRESHOLD ? best : null;
}
