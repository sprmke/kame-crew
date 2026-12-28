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

  it('does not repeat text a late dictation result already put back', () => {
    expect(restoreUnsentText('hello there', 'hello there')).toBe('hello there');
    expect(restoreUnsentText('hello there again', 'hello there')).toBe(
      'hello there again'
    );
  });

  it('leaves the box alone when the unsent message was images only', () => {
    expect(restoreUnsentText('a newer draft', '')).toBe('a newer draft');
    expect(restoreUnsentText('', '')).toBe('');
  });
});
