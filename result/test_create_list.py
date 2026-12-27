import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from create_list import build


def sample(key, answer="a"):
    return dict(id=key, article="Text", questions=["Question"], options=[["yes", "no"]], answers=[answer])


class GeneratorTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        self.out = root / "out"
        self.gold = root / "human.jsonl"
        self.model = root / "model.jsonl"
        self.write(self.gold, sample("1"), sample("3"), sample("4"))
        self.write(self.model, sample("4"), sample("1"))

    @staticmethod
    def write(file, *rows):
        file.write_text("".join(json.dumps(r) + "\n" for r in rows), encoding="utf-8")

    def test_join_by_id_and_keep_missing(self):
        self.assertEqual(build(self.gold, self.model, self.out), (3, 2, 1))
        index = json.loads((self.out / "questions.json").read_text())
        self.assertEqual(index, {"ids": [1, 3, 4], "humanOnly": [3]})
        record = json.loads((self.out / "distractors/3.json").read_text())
        self.assertEqual(list(record["options"]), ["human"])

    def test_invalid_rows_do_not_write_partial_results(self):
        for entries in (
            [sample("1"), sample("1")], [sample("../x")], [sample("7")], [sample("1", "e")],
            [sample("1", "b")], [dict(sample("1"), article="other")],
            [dict(sample("1"), questions=["a", "b"])], [dict(sample("1"), answers=[])],
        ):
            with self.subTest(entries=entries):
                self.write(self.model, *entries)
                with self.assertRaises(ValueError):
                    build(self.gold, self.model, self.out)
                self.assertFalse(self.out.exists())

    def test_check_preserves_stale_output(self):
        build(self.gold, self.model, self.out)
        file = self.out / "distractors/1.json"
        file.write_text("{}")
        with self.assertRaisesRegex(ValueError, "stale"):
            build(self.gold, self.model, self.out, check=True)
        self.assertEqual(file.read_text(), "{}")


if __name__ == "__main__":
    unittest.main()
