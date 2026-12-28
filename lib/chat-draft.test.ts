import { describe, expect, it } from 'vitest';
import { restoreUnsentText } from './chat-draft';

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
