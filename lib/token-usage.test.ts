import { describe, expect, it } from 'vitest';
import { countWords, resolveTokenDeduction } from './token-usage';

describe('countWords', () => {
  it('counts whitespace-separated words', () => {
    expect(countWords('hello world')).toBe(2);
    expect(countWords('  leading and trailing   spaces  ')).toBe(4);
  });

  it('is 0 for empty, whitespace-only, or non-string input', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   ')).toBe(0);
    expect(countWords(undefined)).toBe(0);
    expect(countWords(null)).toBe(0);
    expect(countWords(42)).toBe(0);
  });
});

describe('resolveTokenDeduction', () => {
  it('prefers total_tokens from usage when it is a positive number', () => {
    const n = resolveTokenDeduction({
      usage: { total_tokens: 123.4, prompt_tokens: 1, completion_tokens: 1 },
      inputMessage: 'this message is long and would count for a lot of words',
    });
    expect(n).toBe(124); // rounded up, not re-derived from the word counts
  });

  it('falls back to prompt_tokens + completion_tokens when total_tokens is missing or 0', () => {
    expect(
      resolveTokenDeduction({
        usage: { prompt_tokens: 10, completion_tokens: 5.2 },
      })
    ).toBe(16);
    expect(
      resolveTokenDeduction({
        usage: { total_tokens: 0, prompt_tokens: 3, completion_tokens: 2 },
      })
    ).toBe(5);
  });

  it('never returns 0 tokens for a real prompt/response pair: it falls back to a word count', () => {
    const n = resolveTokenDeduction({
      usage: undefined,
      inputMessage: 'how many tokens is this',
      responseMessage: 'five words right here',
    });
    expect(n).toBe(5 + 4);
  });

  it('treats a usage object with only partial fields as absent and still counts words', () => {
    const n = resolveTokenDeduction({
      usage: { prompt_tokens: 10 }, // completion_tokens missing: the sum branch cannot apply
      inputMessage: 'one two three',
      responseMessage: 'four five',
    });
    expect(n).toBe(3 + 2);
  });

  it('with no usage and no messages, deducts 0 rather than throwing', () => {
    expect(resolveTokenDeduction({})).toBe(0);
  });
});
