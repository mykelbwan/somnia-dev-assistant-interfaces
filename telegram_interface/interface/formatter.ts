/**
 * Escapes characters for Telegram MarkdownV2
 * @param text The text to escape
 * @returns Escaped text
 */
export function escapeMarkdown(text: string): string {
  return text.replace(/[_*[\]()~`>#+\-=|{}.!]/g, "\$&");
}

/**
 * Truncates text to fit within Telegram's message limit (4096 characters)
 * @param text The text to truncate
 * @param limit The character limit
 * @returns Truncated text
 */
export function truncate(text: string, limit: number = 4000): string {
  if (text.length <= limit) return text;
  return text.slice(0, limit) + "...";
}
