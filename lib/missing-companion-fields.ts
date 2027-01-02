import type { AiAssistant } from '@/app/(main)/types';
import { isInstructionEmpty } from './instruction-content';
import { stripEmoji } from './text';

export function missingCompanionMessage({
  name,
  title,
  userInstruction,
}: Pick<AiAssistant, 'name' | 'title' | 'userInstruction'>): string | null {
  const missing = [
    !stripEmoji(name) && 'name',
    !stripEmoji(title) && 'title',
    isInstructionEmpty(userInstruction) && 'instructions',
  ].filter(Boolean);

  if (missing.length === 0) return null;

  const article = missing[0] === 'instructions' ? '' : 'a ';
  const list = missing.join(', ').replace(/, (\w+)$/, ' and $1');

  return `Add ${article}${list} before adding.`;
}
