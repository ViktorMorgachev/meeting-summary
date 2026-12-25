import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/summarize/route";

// Вместо API Anthropic отвечает локальный сервер, поэтому тестам не нужны ключ и сеть.
let api: Server;
let reply: { status: number; body: unknown };
let requests: any[];

const meeting = {
  summary: "Выпуск в пятницу.",
  tasks: [{ title: "Подготовить макет", assignee: "Аня", deadline: null, quote: "Аня подготовит макет" }],
};

function message(stopReason: string, text: string) {
  return {
    id: "msg_1",
    type: "message",
    role: "assistant",
    model: "test",
    content: text ? [{ type: "text", text }] : [],
    stop_reason: stopReason,
    stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
  };
}

function post(body: unknown) {
  return POST(
    new Request("http://localhost/api/summarize", { method: "POST", body: JSON.stringify(body) }),
  );
}

beforeAll(async () => {
  api = createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    requests.push(JSON.parse(raw));
    res.writeHead(reply.status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(reply.body));
  });
  await new Promise<void>((resolve) => api.listen(0, "127.0.0.1", resolve));
  vi.stubEnv("ANTHROPIC_API_KEY", "test");
  vi.stubEnv("ANTHROPIC_BASE_URL", `http://127.0.0.1:${(api.address() as AddressInfo).port}`);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterAll(() => {
  api.close();
});

beforeEach(() => {
  requests = [];
});

describe("POST /api/summarize", () => {
  it("передаёт текст модели и возвращает итог", async () => {
    reply = { status: 200, body: message("end_turn", JSON.stringify(meeting)) };
    const response = await post({ text: "Аня подготовит макет" });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(meeting);
    expect(requests[0].messages[0].content).toContain("Аня подготовит макет");
    expect(requests[0].output_config.format.type).toBe("json_schema");
  });

  it.each([{ text: "  " }, { text: 5 }, null])("не обращается к модели при плохом запросе: %j", async (body) => {
    const response = await post(body);
    expect(response.status).toBe(400);
    expect(requests).toHaveLength(0);
  });

  it.each([
    ["ключ не подошёл", 401, 500, "ключ API"],
    ["слишком много запросов", 429, 429, "слишком много"],
    ["модель перегружена", 529, 502, "недоступна"],
  ])("объясняет ошибку: %s", async (_name, apiStatus, status, text) => {
    reply = { status: apiStatus, body: { type: "error", error: { type: "error", message: "secret detail" } } };
    const response = await post({ text: "Привет" });

    expect(response.status).toBe(status);
    const { error } = await response.json();
    expect(error).toContain(text);
    expect(error).not.toContain("secret detail");
  });

  it.each([
    ["отказ модели", "refusal", "", 422],
    ["обрезанный ответ", "max_tokens", '{"summary": "Вы', 502],
    ["ответ не по схеме", "schema_enforcement_failed", "", 502],
  ])("не показывает негодный ответ: %s", async (_name, stopReason, text, status) => {
    reply = { status: 200, body: message(stopReason, text) };
    expect((await post({ text: "Привет" })).status).toBe(status);
  });
});
