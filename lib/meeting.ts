import { z } from "zod";

/** Больше двух часов разговора. Текст длиннее не обрезаем, а просим сократить. */
export const MAX_TEXT_LENGTH = 100_000;

/** Одна и та же схема задаёт формат ответа модели и тип данных в интерфейсе. */
export const meetingSchema = z.object({
  summary: z.string().describe("Краткое резюме встречи, 1–4 предложения"),
  tasks: z
    .array(
      z.object({
        title: z.string().describe("Что сделать, начиная с глагола в неопределённой форме"),
        assignee: z
          .string()
          .nullable()
          .describe("Ответственный в именительном падеже или null, если его не назвали"),
        deadline: z
          .string()
          .nullable()
          .describe("Срок именно этой задачи, как его назвали на встрече, или null"),
        quote: z
          .string()
          .describe("Дословный фрагмент расшифровки, из которого взята задача"),
      }),
    )
    .describe("Задачи со встречи. Пустой список, если задач не было"),
});

export type Meeting = z.infer<typeof meetingSchema>;
export type Task = Meeting["tasks"][number];

/** Проверка текста. Работает и в браузере до запроса, и на сервере. */
export function validateText(text: string): string | null {
  if (!text.trim()) return "Введите текст встречи: поле пустое.";
  if (text.length > MAX_TEXT_LENGTH) {
    return `Текст длиннее ${MAX_TEXT_LENGTH.toLocaleString("ru-RU")} знаков. Сократите его или разделите на части.`;
  }
  return null;
}

/** Итог обычным текстом, чтобы вставить в чат или письмо. */
export function toPlainText({ summary, tasks }: Meeting): string {
  const lines = tasks.map(({ title, assignee, deadline }) => {
    const details = [assignee, deadline && `срок: ${deadline}`].filter(Boolean).join(", ");
    return details ? `• ${title} (${details})` : `• ${title}`;
  });
  const list = lines.length > 0 ? lines.join("\n") : "На встрече не обсуждали задачи.";
  return `Резюме встречи\n${summary}\n\nЗадачи\n${list}`;
}
