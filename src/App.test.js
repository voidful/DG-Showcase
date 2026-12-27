import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createCatalog, readQuestion} from "./dataset.js";

const json = name => JSON.parse(readFileSync(new URL("../public/" + name + ".json", import.meta.url)));
const db = createCatalog(json("questions"));
const get = id => json("distractors/" + id);

test("all human and paired IDs have one answer per available source", () => {
  let total = 0;
  const repeated = [];
  for (const id of db.ids) {
    const r = readQuestion(get(id), id, db.missing.has(id));
    assert.equal(r.human.filter(c => c.correct).length, 1);
    if (r.model) {
      total++;
      assert.equal(r.model.filter(c => c.correct).length, 1);
      if (r.model.some(c => c.duplicate)) repeated.push(id);
    }
  }
  assert.deepEqual([total, db.ids.length - total], [5703, 89]);
  assert.deepEqual(repeated, [3062, 3394, 4306]);
});

test("291 keeps independent source letters and original capitalization", () => {
  const {gold, predicted} = readQuestion(get(291), 291, false);
  assert.deepEqual([predicted.letter, gold.letter], ["A", "D"]);
  assert.notEqual(gold.text, predicted.text);
  assert.equal(gold.text.toLowerCase(), predicted.text);
});

test("missing, malformed and conflicting predictions are different cases", () => {
  assert.equal(readQuestion(get(63), 63, true).model, null);
  assert.throws(() => readQuestion(get(63), 63, false));
  const raw = get(291);
  assert.throws(() => readQuestion(raw, 290, false));
  raw.answer.model = 100;
  assert.throws(() => readQuestion(raw, 291, false));
  raw.answer.model = 1;
  assert.throws(() => readQuestion(raw, 291, false), /disagree/);
});

test("ID validation prevents arbitrary paths, fractional values and missing IDs", () => {
  for (const value of [null, "", "1.json", "../1", "-2", "1e3", "0", "3.0", "5793", "bad"]) {
    assert.equal(db.resolve(value), null);
  }
  assert.equal(db.resolve(" 00063 "), 63);
  assert.equal(db.neighbor(1, -1), undefined);
  assert.equal(db.neighbor(5792, 1), undefined);
  assert.equal(db.neighbor(62, 1), 63);
});

test("random selects only paired IDs and avoids repeating the current pair", () => {
  const sparse = createCatalog({ids: [2, 5, 7, 8], humanOnly: [5]});
  assert.equal(sparse.neighbor(2, 1), 5);
  assert.equal(sparse.resolve("1"), null);
  assert.equal(sparse.random(2, () => 0), 7);
  assert.equal(sparse.random(8, () => 0.999), 7);
  assert.equal(sparse.random(null, () => 0.999), 8);
});
