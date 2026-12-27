"""Build or verify the published RACE question pairs, keyed by the source ID."""
import argparse
import json
from pathlib import Path
import re
import unicodedata

HERE = Path(__file__).resolve().parent
PUBLIC = HERE.parent / "public"


def normalized(text):
    return "".join(unicodedata.normalize("NFKC", text).lower().split())


def load(path):
    """One JSONL row per question. Never infer pairs by line number."""
    rows = {}
    with path.open(encoding="utf-8") as handle:
        for number, line in enumerate(handle, start=1):
            try:
                data = json.loads(line)
                key = data["id"]
                if not isinstance(key, str) or not re.fullmatch("[1-9][0-9]{0,8}", key):
                    raise ValueError("expected a positive decimal string ID")
                if key in rows:
                    raise ValueError(f"duplicate ID {key}")
                for field in ("questions", "options", "answers"):
                    if not isinstance(data[field], list) or len(data[field]) != 1:
                        raise ValueError(f"expected exactly one entry in {field}")
                choices = data["options"][0]
                if not isinstance(choices, list) or not 2 <= len(choices) <= 26:
                    raise ValueError("expected 2 to 26 options")
                text = [data["article"], data["questions"][0], *choices]
                if not all(isinstance(s, str) and s.strip() for s in text):
                    raise ValueError("empty or invalid context, question or option")
                letter = data["answers"][0]
                if not isinstance(letter, str) or not re.fullmatch("[a-zA-Z]", letter):
                    raise ValueError("expected one answer letter")
                index = ord(letter.lower()) - ord("a")
                if index >= len(choices):
                    raise ValueError("answer outside the option list")
                rows[key] = (text[0], text[1], choices, index)
            except (KeyError, TypeError, ValueError) as error:
                raise ValueError(f"{path.name} line {number}: {error}") from error
    return rows


def pair(gold, predictions):
    if not gold:
        raise ValueError("empty human data")
    extra = predictions.keys() - gold.keys()
    if extra:
        raise ValueError(f"model ID without human reference: {min(extra, key=int)}")
    result = {}
    for key in sorted(gold, key=int):
        article, question, options, answer = gold[key]
        data = {"id": key, "article": article, "questions": question, "options": {}, "answer": {}}
        if key in predictions:
            a, q, choices, correct = predictions[key]
            if normalized(article) != normalized(a) or normalized(question) != normalized(q):
                raise ValueError(f"ID {key}: context or question mismatch")
            if normalized(options[answer]) != normalized(choices[correct]):
                raise ValueError(f"ID {key}: answer text mismatch")
            data["options"]["model"] = choices
            data["answer"]["model"] = correct
        data["options"]["human"] = options
        data["answer"]["human"] = answer
        result[key] = data
    return result


def build(gold_file, model_file, public, check=False):
    gold, predictions = load(gold_file), load(model_file)
    rows = pair(gold, predictions)
    index = {"ids": [int(key) for key in rows],
             "humanOnly": [int(key) for key in rows if key not in predictions]}
    folder = public / "distractors"
    unexpected = [f.name for f in folder.glob("*.json") if f.stem not in rows]
    if unexpected:
        raise ValueError(f"unexpected file {min(unexpected)}. Review stale records before building")
    targets = [(folder / f"{key}.json", value) for key, value in rows.items()]
    targets.append((public / "questions.json", index))
    if not check:
        folder.mkdir(parents=True, exist_ok=True)
    for path, record in targets:
        if check:
            if not path.is_file() or json.loads(path.read_text(encoding="utf-8")) != record:
                raise ValueError(f"{path.name}: missing or stale data")
        else:
            payload = json.dumps(record, ensure_ascii=False)
            if not path.exists() or path.read_text(encoding="utf-8") != payload:
                path.write_text(payload, encoding="utf-8")
    return len(rows), len(predictions), len(index["humanOnly"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="validate all inputs and output records without writing")
    parser.add_argument("--output", type=Path, default=PUBLIC, help="destination public directory")
    args = parser.parse_args()
    try:
        total, paired, missing = build(HERE / "race_test_gold.jsonl", HERE / "test_rank.jsonl",
                                       args.output, args.check)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print(f"{total} questions, {paired} paired, {missing} human-only")


if __name__ == "__main__":
    main()
