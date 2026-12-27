import {useEffect, useState} from "react";
import index from "../public/questions.json";
import {createCatalog, readQuestion} from "./dataset";
import Comparison from "./component/main";

const catalog = createCatalog(index);
const fmt = number => number.toLocaleString("en-US");
const lookup = () => new URLSearchParams(location.search).get("id");

function initialId() {
  const requested = lookup();
  if (requested !== null) return catalog.resolve(requested);
  const id = catalog.random();
  history.replaceState(null, "", "?id=" + id);
  return id;
}

function useQuestion(id, attempt) {
  const [result, setResult] = useState({});
  useEffect(() => {
    if (!id) return;
    let current = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    async function fetchQuestion() {
      try {
        const response = await fetch("./distractors/" + id + ".json", {signal: controller.signal});
        if (!response.ok) throw new Error("HTTP " + response.status);
        const data = readQuestion(await response.json(), id, catalog.missing.has(id));
        if (current) setResult({id, attempt, data});
      } catch (error) {
        const problem = error.name === "AbortError" ? "Request timed out" : "Could not load or verify this question";
        if (current) setResult({id, attempt, problem});
      } finally {
        clearTimeout(timeout);
      }
    }
    fetchQuestion();
    return () => {
      current = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [id, attempt]);
  return result.id === id && result.attempt === attempt ? result : {};
}

export default function App() {
  const [id, setId] = useState(initialId);
  const [input, setInput] = useState(String(id ?? lookup() ?? "").slice(0, 9));
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState("");
  const [attempt, setAttempt] = useState(0);
  const {problem, data} = useQuestion(id, attempt);

  function show(next, push = true) {
    if (push && (next !== id || String(next) !== lookup())) {
      history.pushState(null, "", "?id=" + next);
    }
    setId(next);
    setInput(String(next ?? lookup() ?? "").slice(0, 9));
    setMessage("");
    setCopied("");
  }

  useEffect(() => {
    const back = () => show(catalog.resolve(lookup()), false);
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  useEffect(() => {
    document.title = (id ? "Q" + id + " · " : "") + "Distractor Generator Showcase";
  }, [id]);

  function submit(event) {
    event.preventDefault();
    const next = catalog.resolve(input);
    if (!next) {
      setMessage("Enter a listed question ID. The current question has not changed.");
      return;
    }
    show(next);
  }

  async function copy() {
    const link = new URL("?id=" + id, location.href).href;
    try {
      await navigator.clipboard.writeText(link);
      setCopied("Question link copied.");
    } catch {
      setCopied("Copy the address from your browser.");
    }
  }

  const prev = catalog.neighbor(id, -1);
  const next = catalog.neighbor(id, 1);
  return (
    <>
      <a className="skip" href="#question">Skip to question</a>
      <header>
        <span className="brand"><b aria-hidden="true">DG</b> Distractor Generator Showcase</span>
        <span>{fmt(catalog.pairs.length)} paired · {catalog.missing.size} human-only</span>
      </header>
      <main>
        <div className="nav">
          <form onSubmit={submit}>
            <label htmlFor="lookup">Question ID</label>
            <input id="lookup" inputMode="numeric" maxLength="9" value={input}
              onChange={e => { setInput(e.target.value); setMessage(""); }}
              aria-invalid={!!message} aria-describedby="range"/>
            <button type="submit" className="primary">Go</button>
          </form>
          <div className="actions">
            <button id="previous" disabled={!prev} onClick={() => show(prev)}>Previous</button>
            <button id="next" disabled={!next} onClick={() => show(next)}>Next</button>
            <button id="random" onClick={() => show(catalog.random(id))}>Random pair</button>
          </div>
        </div>
        <p id="range">IDs {catalog.ids[0]}–{catalog.ids.at(-1)} · Enter an ID to revisit a question. Random picks paired examples.</p>
        {(message || !id) && <p role="alert">{message || "This ID is not available. Choose a listed number or a random pair."}</p>}
        {id && problem &&
          <div role="alert">
            {problem} (ID {id}). <button id="retry" onClick={() => setAttempt(n => n + 1)}>Retry</button>
          </div>}
        {id && !problem && !data && <p role="status">Loading question {id}…</p>}
        {data && <Comparison key={data.id} data={data} copy={copy} copied={copied}/>}
      </main>
      <footer>RACE test set · Source option order and spelling preserved. <a href="https://github.com/voidful/DG-Showcase#readme">Data notes ↗</a></footer>
    </>
  );
}
