export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export function extractBearerToken(header?: string): string {
  return (header ?? '').trim().replace(/^Bearer\s+/i, '').trim();
}

export function validateMessages(messages: unknown): messages is ChatMessage[] {
  if (!Array.isArray(messages)) return false;

  if (messages.length === 0 || messages.length > 40) {
    return false;
  }

  return messages.every(
    (message) =>
      message !== null &&
      typeof message === 'object' &&
      ['user', 'assistant'].includes(message.role) &&
      typeof message.content === 'string' &&
      message.content.length <= 8000
  );
}