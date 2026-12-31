import { describe, expect, it } from 'vitest';
import type { AiAssistant } from '@/app/(main)/types';
import { applyCompanionDraft, editCompanionDraft } from './companion-draft';

const saved: AiAssistant = {
  _id: 'harry' as AiAssistant['_id'],
  id: '1',
  name: 'Harry',
  title: 'Developer',
  image: '/harry.avif',
  instruction: 'Curated instructions',
  userInstruction: 'Saved instructions',
  sampleQuestions: ['Saved suggestion'],
  aiModelId: 'saved-model',
};

describe('companion draft', () => {
  it('shows edits without changing the saved companion', () => {
    const before = structuredClone(saved);
    const draft = editCompanionDraft(null, saved._id, {
      userInstruction: 'Typed',
    });

    expect(applyCompanionDraft(saved, draft).userInstruction).toBe('Typed');
    expect(saved).toEqual(before);
  });

  it('keeps earlier edits when another field changes', () => {
    const first = editCompanionDraft(null, saved._id, {
      userInstruction: 'Typed',
    });
    const second = editCompanionDraft(first, saved._id, {
      sampleQuestions: ['Typed suggestion'],
    });

    expect(applyCompanionDraft(saved, second)).toEqual({
      ...saved,
      userInstruction: 'Typed',
      sampleQuestions: ['Typed suggestion'],
    });
  });

  it('shows the saved companion once the draft is discarded', () => {
    expect(applyCompanionDraft(saved, null)).toBe(saved);
  });

  it('never carries edits over to another companion', () => {
    const other = { ...saved, _id: 'emma' as AiAssistant['_id'] };
    const draft = editCompanionDraft(null, saved._id, {
      userInstruction: 'Typed',
    });

    expect(applyCompanionDraft(other, draft)).toBe(other);
    expect(
      editCompanionDraft(draft, other._id, { aiModelId: 'picked' })
    ).toEqual({ _id: 'emma', aiModelId: 'picked' });
  });
});
