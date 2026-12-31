import type { AiAssistant } from '@/app/(main)/types';

export type CompanionChanges = Partial<
  Pick<AiAssistant, 'aiModelId' | 'userInstruction' | 'sampleQuestions'>
>;

/** Unsaved edits from the Edit companion dialog, tied to one companion. */
export type CompanionDraft = Pick<AiAssistant, '_id'> & CompanionChanges;

export function editCompanionDraft(
  draft: CompanionDraft | null,
  id: AiAssistant['_id'],
  changes: CompanionChanges
): CompanionDraft {
  return { ...(draft?._id === id ? draft : {}), ...changes, _id: id };
}

export function applyCompanionDraft(
  saved: AiAssistant,
  draft: CompanionDraft | null
): AiAssistant {
  return draft?._id === saved._id ? { ...saved, ...draft } : saved;
}
