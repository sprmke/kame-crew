import { describe, expect, it } from 'vitest';
import { missingCompanionMessage } from './missing-companion-fields';

const filled = {
  name: 'Harry',
  title: 'Developer',
  userInstruction: '<p>Answer coding questions.</p>',
};

describe('missingCompanionMessage', () => {
  it('returns nothing when every field is filled in', () => {
    expect(missingCompanionMessage(filled)).toBeNull();
  });

  it.each([
    [{ name: '' }, 'Add a name before adding.'],
    [{ title: '' }, 'Add a title before adding.'],
    [{ userInstruction: '' }, 'Add instructions before adding.'],
    [{ name: '', title: '' }, 'Add a name and title before adding.'],
    [
      { name: '', title: '', userInstruction: '' },
      'Add a name, title and instructions before adding.',
    ],
  ])('names what is missing for %o', (changes, message) => {
    expect(missingCompanionMessage({ ...filled, ...changes })).toBe(message);
  });

  it.each(['   ', '🙂'])(
    'treats a name and title of %j as missing, since saving strips them',
    (blank) => {
      expect(
        missingCompanionMessage({ ...filled, name: blank, title: blank })
      ).toBe('Add a name and title before adding.');
    }
  );

  it.each(['   ', '<p></p>', '<p>   </p>'])(
    'treats instructions of %j as missing',
    (userInstruction) => {
      expect(missingCompanionMessage({ ...filled, userInstruction })).toBe(
        'Add instructions before adding.'
      );
    }
  );
});
