import { describe, expect, it } from 'vitest';
import {
  chatKeyOf,
  hasDraft,
  moveDraft,
  restoreDraft,
  restoreUnsentText,
} from './chat-draft';

describe('restoreUnsentText', () => {
  it('puts the unsent text back into an empty box', () => {
    expect(restoreUnsentText('', 'line one\nline two')).toBe(
      'line one\nline two'
    );
  });

  it('keeps text that arrived while the request was running', () => {
    expect(restoreUnsentText('a newer draft', 'the unsent message')).toBe(
      'the unsent message\na newer draft'
    );
  });

  it('keeps both when the newer text starts with the unsent text', () => {
    expect(restoreUnsentText('history of Manila', 'hi')).toBe(
      'hi\nhistory of Manila'
    );
  });

  it('leaves the box alone when the unsent message was images only', () => {
    expect(restoreUnsentText('a newer draft', '')).toBe('a newer draft');
    expect(restoreUnsentText('', '')).toBe('');
  });
});

describe('drafts per chat', () => {
  const here = chatKeyOf('emma', 'thread1');
  const other = chatKeyOf('harry');
  const drafts = { [other]: { text: 'for Harry', images: ['h'] } };

  it('restores a message only in the chat it was sent from', () => {
    const next = restoreDraft(drafts, here, { text: 'hi', images: ['a'] });
    expect(next[here]).toEqual({ text: 'hi', images: ['a'] });
    expect(next[other]).toBe(drafts[other]);
  });

  it('keeps a newer draft behind the restored one', () => {
    const next = restoreDraft(drafts, other, { text: 'hi', images: ['a'] });
    expect(next[other]).toEqual({ text: 'hi\nfor Harry', images: ['a', 'h'] });
  });

  it('moves the draft of a new chat to its thread', () => {
    const next = moveDraft(drafts, other, chatKeyOf('harry', 'thread2'));
    expect(hasDraft(next, other)).toBe(false);
    expect(next[chatKeyOf('harry', 'thread2')].text).toBe('for Harry');
  });
});
