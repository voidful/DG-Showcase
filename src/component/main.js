function Column({source, choices}) {
  const title = source === "model" ? "Model" : "Human";
  const key = choices?.find(choice => choice.correct);
  return (
    <section className="column" data-source={source} aria-labelledby={source}>
      <h2 id={source}>{title}
        {key && <small>{choices.length - 1} distractor{choices.length === 2 ? "" : "s"}</small>}
      </h2>
      {choices ? (
        <ol aria-label={title + " options"}>
          {choices.map(({text, letter, correct, duplicate}) => (
            <li key={letter} data-correct={correct}>
              <span className="letter">{letter}</span>
              <div>
                <strong>{correct ? "Correct answer" : "Distractor"}</strong>
                <span className="choice">{text}</span>
                {duplicate && <small className="duplicate">Repeated after ignoring spaces and case</small>}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="unpaired">Model output unavailable for this ID. The human options and answer are shown on their own.</p>
      )}
    </section>
  );
}

export default function Comparison({data, copy, copied}) {
  const {id, gold, predicted, human, model, context, question} = data;
  return (
    <article data-question-id={id}>
      <div className="eyebrow">
        <span role="status">Question {id} · {model ? "Paired" : "Human only"}</span>
        <button id="copy" onClick={copy}>Copy link</button>
        <span role="status">{copied}</span>
      </div>
      <h1 id="question" tabIndex="-1">{question}</h1>
      <details>
        <summary>Read context</summary>
        <p>{context}</p>
      </details>
      <section className="key">
        <h2>Correct answer <span lang="zh-Hant">正解</span></h2>
        <p>{gold.text}</p>
        <div className="positions">
          {predicted && <strong>Model · {predicted.letter}</strong>}
          <strong>Human · {gold.letter}</strong>
        </div>
        {predicted && predicted.text !== gold.text &&
          <small>Matches after normalizing spacing and case. Original text is shown below.</small>}
      </section>
      <p className="hint">Distractors <span lang="zh-Hant">誘答選項</span> are the incorrect alternatives. Each list keeps its own order.</p>
      <div className="columns">
        <Column source="model" choices={model}/>
        <Column source="human" choices={human}/>
      </div>
    </article>
  );
}
