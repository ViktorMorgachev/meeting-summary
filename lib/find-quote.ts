/**
 * Ищет цитату в расшифровке и возвращает её границы.
 * Пробелы и переносы строк могут отличаться, слова должны совпасть.
 * null означает, что такого фрагмента нет: модель пересказала его своими словами
 * или пользователь изменил текст.
 */
export function findQuote(text: string, quote: string): [start: number, end: number] | null {
  const words = quote.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;

  const pattern = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+");
  const match = new RegExp(pattern, "i").exec(text);
  return match ? [match.index, match.index + match[0].length] : null;
}
