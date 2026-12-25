import { useState } from "react";
import { toPlainText, type Meeting, type Task } from "@/lib/meeting";

type Props = {
  meeting: Meeting;
  hasQuote: (quote: string) => boolean;
  onShowQuote: (quote: string) => void;
};

export function MeetingResult({ meeting, hasQuote, onShowQuote }: Props) {
  return (
    <>
      <h2>Резюме встречи</h2>
      <p className="summary">{meeting.summary}</p>

      <h2>Задачи</h2>
      {meeting.tasks.length === 0 ? (
        <p className="no-tasks">На встрече не обсуждали задачи.</p>
      ) : (
        <ul className="tasks">
          {meeting.tasks.map((task, index) => (
            <li key={index}>
              <p className="task-title">{task.title}</p>
              <p className="task-details">
                <TaskDetails task={task} />
              </p>
              {hasQuote(task.quote) && (
                <button type="button" className="quote" onClick={() => onShowQuote(task.quote)}>
                  Показать в тексте
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <CopyButton text={toPlainText(meeting)} />
    </>
  );
}

function TaskDetails({ task: { assignee, deadline } }: { task: Task }) {
  if (!assignee && !deadline) return "Ответственный и срок не названы";
  return (
    <>
      {assignee ? <strong>{assignee}</strong> : "Ответственный не назван"}
      {deadline && <span>Срок: {deadline}</span>}
    </>
  );
}

function CopyButton({ text }: { text: string }) {
  const [label, setLabel] = useState("Скопировать итог");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setLabel("Скопировано");
    } catch {
      setLabel("Не удалось скопировать");
    }
    setTimeout(() => setLabel("Скопировать итог"), 2000);
  }

  return (
    <button type="button" className="secondary" onClick={() => void copy()}>
      {label}
    </button>
  );
}
