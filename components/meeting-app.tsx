"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { EXAMPLE_TEXT } from "@/lib/example";
import { findQuote } from "@/lib/find-quote";
import { MAX_TEXT_LENGTH, validateText, type Meeting } from "@/lib/meeting";
import { requestSummary } from "@/lib/request-summary";
import { MeetingResult } from "./meeting-result";

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; meeting: Meeting }
  | { status: "error"; message: string };

export function MeetingApp() {
  const [text, setText] = useState("");
  const [textProblem, setTextProblem] = useState<string | null>(null);
  const [state, setState] = useState<State>({ status: "idle" });
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLElement>(null);

  const isLoading = state.status === "loading";

  async function run() {
    if (isLoading) return;

    const problem = validateText(text);
    setTextProblem(problem);
    if (problem) {
      textareaRef.current?.focus();
      return;
    }

    setState({ status: "loading" });
    resultRef.current?.scrollIntoView({ block: "nearest" });
    try {
      setState({ status: "done", meeting: await requestSummary(text) });
    } catch (error) {
      setState({ status: "error", message: (error as Error).message });
    }
  }

  function changeText(value: string) {
    setText(value);
    setTextProblem(null);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void run();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void run();
    }
  }

  function showQuote(quote: string) {
    const textarea = textareaRef.current;
    const range = findQuote(text, quote);
    if (!textarea || !range) return;

    // Браузер прокручивает поле к курсору при фокусе, поэтому сначала ставим курсор,
    // потом фокусируемся и только затем выделяем фрагмент.
    textarea.blur();
    textarea.setSelectionRange(range[0], range[0]);
    textarea.focus();
    textarea.setSelectionRange(...range);
  }

  return (
    <main className="layout">
      <form className="source" onSubmit={handleSubmit} noValidate>
        <h1>О чём договорились на встрече</h1>
        <p className="lead" id="hint">
          Вставьте расшифровку. Получите краткое резюме и задачи с ответственными и сроками, если их
          назвали.
        </p>

        <div className="label-row">
          <label htmlFor="text">Текст встречи</label>
          {text === "" && (
            <button type="button" className="link" onClick={() => changeText(EXAMPLE_TEXT)}>
              Вставить пример
            </button>
          )}
        </div>
        <textarea
          id="text"
          ref={textareaRef}
          value={text}
          onChange={(event) => changeText(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Марина: Первую версию выпускаем в пятницу…"
          aria-invalid={textProblem !== null}
          aria-describedby={textProblem ? "text-problem" : "hint"}
        />
        {textProblem && (
          <p className="problem" id="text-problem" role="alert">
            {textProblem}
          </p>
        )}

        <div className="actions">
          <button type="submit" className="primary" disabled={isLoading}>
            {isLoading ? "Составляем итог…" : "Составить итог"}
          </button>
          <span className={text.length > MAX_TEXT_LENGTH ? "counter over" : "counter"}>
            {text.length.toLocaleString("ru-RU")} из {MAX_TEXT_LENGTH.toLocaleString("ru-RU")} знаков
          </span>
        </div>
      </form>

      <section className="result" ref={resultRef} aria-label="Итог" aria-live="polite" aria-busy={isLoading}>
        {state.status === "idle" && (
          <p className="empty">Здесь появятся резюме встречи и список задач.</p>
        )}

        {state.status === "loading" && (
          <div className="loading">
            <p>Читаем встречу и собираем задачи. Длинный текст может занять до минуты.</p>
            <div className="skeleton" aria-hidden="true">
              <i /><i /><i /><i /><i />
            </div>
          </div>
        )}

        {state.status === "error" && (
          <div className="failure">
            <h2>Итог не составлен</h2>
            <p>{state.message}</p>
            <p>Текст встречи сохранён в поле.</p>
            <button type="button" className="primary" onClick={() => void run()}>
              Повторить запрос
            </button>
          </div>
        )}

        {state.status === "done" && (
          <MeetingResult
            meeting={state.meeting}
            hasQuote={(quote) => findQuote(text, quote) !== null}
            onShowQuote={showQuote}
          />
        )}
      </section>
    </main>
  );
}
