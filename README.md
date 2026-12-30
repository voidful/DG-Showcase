# Distractor Generator Showcase

[Open the comparison](https://eric-lam.com/DG-Showcase/) · [Paired example 291](https://eric-lam.com/DG-Showcase/?id=291) · [Human-only example 63](https://eric-lam.com/DG-Showcase/?id=63)

Enter a question ID and choose **Go**. Read the answer key, then compare the two lists in their original order. A distractor is an incorrect alternative. Each list contains the supplied correct answer plus the distractors. The answer can appear in a different position on each side. In question 291 it is A in Model and D in Human.

**Read context** opens the source passage. **Copy link** keeps the question ID. Reload and browser history work without changing the question. Previous and Next include human-only records. Random pair selects from records with both lists.

輸入題號就能回到原題。「Correct answer」為資料標示的正解，「Distractor」為誘答選項。兩欄分別編號。沒有模型輸出的題目只展示人工選項，不能算成模型答錯。

[Comparison data](result) · [Dependencies](package.json) · [Source](src) · [License](LICENSE)

## What is being compared?

- 5,792 question IDs in [human references](result/race_test_gold.jsonl), 5,703 corresponding rows in [model output](result/test_rank.jsonl) and 89 human-only IDs. Join by ID, never by line number.
- The generator checks context, question and answer text using Unicode NFKC normalization, lowercasing and whitespace removal. It preserves original text, option order and each source's own zero-based answer index in the published JSON.
- Three model lists contain repeated alternatives after normalization ([3062](https://eric-lam.com/DG-Showcase/?id=3062), [3394](https://eric-lam.com/DG-Showcase/?id=3394), [4306](https://eric-lam.com/DG-Showcase/?id=4306)). The page flags both occurrences. This check does not assess semantic similarity.
- This is a static display of existing RACE test results. It does not run inference or measure question-answering accuracy.

## Run locally

Use Node.js 22 and Python 3.9 or later. The data tools use only the Python standard library.

```sh
npm ci --ignore-scripts
npm start
```

Open [the local site](http://127.0.0.1:3000/?id=291). The development server watches source code. Restart it after changing public data. The production build uses relative URLs for subdirectory hosting.

## Check or rebuild the data

From the project root, validate without writing any records.

```sh
python3 -m unittest discover -s result
python3 result/create_list.py --check
npm test
npm run build
```

To inspect new output separately, run `python3 result/create_list.py --output preview`. To refresh the tracked data, run `python3 result/create_list.py`. The original `cd result` then `python3 create_list.py` workflow also works. Each JSONL row should contain one question, a list of options, one answer letter and a positive decimal string ID. The script checks for duplicate IDs, invalid answer indices, mismatched source text and stale files before writing. Review stale files manually.

The existing master push workflow builds `build/`, publishes it to `gh-pages` and [requests a Pages build](https://docs.github.com/en/rest/pages/pages#request-a-github-pages-build) using the job token. The Pages source stays on the gh-pages branch.

## Icons

[Direction icon by fjstudio](https://www.flaticon.com/free-icon/directons_3203114?term=road%20sign&page=1&position=23) from [Flaticon](https://www.flaticon.com/).
