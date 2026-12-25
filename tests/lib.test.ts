import { describe, expect, it } from "vitest";
import { findQuote } from "@/lib/find-quote";
import { MAX_TEXT_LENGTH, toPlainText, validateText } from "@/lib/meeting";

describe("validateText", () => {
  it.each(["", "   ", "\n\t "])("просит ввести текст, если поле пустое: %j", (text) => {
    expect(validateText(text)).toContain("Введите текст");
  });

  it("не принимает текст длиннее лимита", () => {
    expect(validateText("а".repeat(MAX_TEXT_LENGTH))).toBeNull();
    expect(validateText("а".repeat(MAX_TEXT_LENGTH + 1))).toContain("длиннее");
  });
});

describe("findQuote", () => {
  const text = "Борис: Сервер готов.\nАня: Я подготовлю\n  макет (черновик).";

  it("находит фрагмент, даже если переносы строк отличаются", () => {
    const range = findQuote(text, "я подготовлю макет (черновик)");
    expect(range && text.slice(...range)).toBe("Я подготовлю\n  макет (черновик)");
  });

  it("возвращает null, если такого фрагмента нет", () => {
    expect(findQuote(text, "Аня сделает макет")).toBeNull();
    expect(findQuote(text, " ")).toBeNull();
  });
});

describe("toPlainText", () => {
  const task = { title: "Проверить форму", assignee: null, deadline: null, quote: "" };

  it("пишет ответственного и срок, только если они есть", () => {
    const text = toPlainText({
      summary: "Выпуск в пятницу.",
      tasks: [task, { ...task, assignee: "Аня", deadline: "среда" }],
    });
    expect(text).toContain("• Проверить форму\n");
    expect(text).toContain("• Проверить форму (Аня, срок: среда)");
  });

  it("сообщает, что задач не было", () => {
    expect(toPlainText({ summary: "Обсудили планы.", tasks: [] })).toContain("не обсуждали задачи");
  });
});
