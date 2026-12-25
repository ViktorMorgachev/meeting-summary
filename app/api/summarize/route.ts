import { validateText } from "@/lib/meeting";
import { summarize, SummarizeError } from "@/lib/summarize";

export const maxDuration = 60;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const text: unknown = body?.text;

  if (typeof text !== "string") {
    return Response.json({ error: "Передайте текст встречи в поле text." }, { status: 400 });
  }
  const problem = validateText(text);
  if (problem) return Response.json({ error: problem }, { status: 400 });

  try {
    return Response.json(await summarize(text));
  } catch (error) {
    if (error instanceof SummarizeError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
