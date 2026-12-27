export function createCatalog({ids, humanOnly}) {
  const missing = new Set(humanOnly);
  const positions = new Map(ids.map((id, index) => [id, index]));
  const pairs = ids.filter(id => !missing.has(id));

  function resolve(input) {
    if (typeof input !== "string" || !/^[0-9]{1,9}$/.test(input.trim())) return null;
    const value = Number(input);
    return positions.has(value) ? value : null;
  }

  function neighbor(id, direction) {
    return ids[positions.get(id) + direction];
  }

  function random(current, rng = Math.random) {
    const index = pairs.indexOf(current);
    if (index < 0 || pairs.length < 2) return pairs[Math.floor(rng() * pairs.length)];
    const choice = Math.floor(rng() * (pairs.length - 1));
    return pairs[choice >= index ? choice + 1 : choice];
  }

  return {ids, pairs, missing, resolve, neighbor, random};
}

export const normalize = text => text.normalize("NFKC").toLowerCase().replace(/\s+/g, "");

export function choices(data, source) {
  const items = data.options?.[source];
  const answer = data.answer?.[source];
  if (!Array.isArray(items) || !Number.isInteger(answer) || answer < 0 || answer >= items.length ||
      items.length < 2 || items.some(v => typeof v !== "string" || !v.trim())) {
    throw new Error("Invalid " + source + " choices");
  }
  const keys = items.map(normalize);
  return items.map((text, index) => ({
    text, correct: index === answer, letter: String.fromCharCode(65 + index),
    duplicate: keys.indexOf(keys[index]) !== keys.lastIndexOf(keys[index])
  }));
}

export function readQuestion(raw, id, humanOnly) {
  if (raw.id !== String(id) || typeof raw.questions !== "string" || !raw.questions.trim() ||
      typeof raw.article !== "string" || !raw.article.trim()) throw new Error("Unexpected question");
  const human = choices(raw, "human");
  const model = humanOnly ? null : choices(raw, "model");
  const gold = human.find(c => c.correct);
  const predicted = model?.find(c => c.correct);
  if (predicted && normalize(gold.text) !== normalize(predicted.text)) {
    throw new Error("The source answers disagree");
  }
  return {human, model, gold, predicted, context: raw.article, question: raw.questions, id};
}
