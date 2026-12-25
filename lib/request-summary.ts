import type { Meeting } from "./meeting";

const NETWORK_ERROR = "Не удалось связаться с сервером. Проверьте интернет и повторите запрос.";

/** Запрос из браузера. При любой неудаче бросает Error с текстом для пользователя. */
export async function requestSummary(text: string): Promise<Meeting> {
  let response: Response;
  try {
    response = await fetch("/api/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(65_000),
    });
  } catch {
    throw new Error(NETWORK_ERROR);
  }

  // Хостинг при сбое может вернуть HTML вместо JSON.
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(data?.error ?? "На сервере произошла ошибка. Повторите запрос.");
  }
  return data;
}
