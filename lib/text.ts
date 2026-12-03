const EMOJI_PATTERN =
  /[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u{FE0F}\u{200D}\u{20E3}]/gu;

/** Removes emoji and icon glyphs so app text renders as plain type. */
export function stripEmoji(value: string): string {
  return value
    .replace(EMOJI_PATTERN, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

type AssistantTextFields = {
  name: string;
  title: string;
  sampleQuestions: string[];
};

export function normalizeAssistantText<T extends AssistantTextFields>(
  assistant: T
): T {
  return {
    ...assistant,
    name: stripEmoji(assistant.name),
    title: stripEmoji(assistant.title),
    sampleQuestions: assistant.sampleQuestions.map(stripEmoji),
  };
}
