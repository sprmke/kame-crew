import { describe, expect, it } from 'vitest';
import {
  NO_CHATS,
  failSend,
  openChat,
  openLatestChat,
  openNewChat,
  openThread,
  showReply,
  startSend,
  unsentChats,
  updateChat,
  visibleMessages,
  type ChatMessage,
  type ChatSessions,
} from './chat-sessions';

const user = (content: string, createdAt = 1): ChatMessage => ({
  role: 'user',
  content,
  createdAt,
});
const reply = (content: string, createdAt = 2): ChatMessage => ({
  role: 'assistant',
  content,
  createdAt,
});
const current = (state: ChatSessions) => state.chats[state.currentId!];

function sendingNewChat() {
  const opened = openNewChat(NO_CHATS, 'emma');
  const id = opened.currentId!;
  return { id, state: startSend(opened, id, 'r1', user('first'), []) };
}

describe('unsaved chats', () => {
  it('gives New chat its own chat while the first message is sending', () => {
    const { id, state } = sendingNewChat();
    const next = openNewChat(state, 'emma');
    expect(next.currentId).not.toBe(id);

    const failed = failSend(next, id, 'r1', { text: 'first', images: ['a'] });
    expect(current(failed)).toMatchObject({ text: '', images: [] });
    expect(failed.chats[id]).toMatchObject({ text: 'first', images: ['a'] });
  });

  it('stays on the new chat when the older one is saved', () => {
    const { id, state } = sendingNewChat();
    const next = openNewChat(state, 'emma');
    const saved = updateChat(next, id, () => ({ threadId: 't1' }));
    expect(saved.currentId).toBe(next.currentId);
    expect(current(saved).threadId).toBeNull();
  });

  it('opens a blank chat while unsent ones stay reachable', () => {
    let state = NO_CHATS;
    const ids: string[] = [];
    for (const text of ['one', 'two']) {
      state = openNewChat(state, 'emma');
      ids.push(state.currentId!);
      state = updateChat(state, state.currentId!, () => ({ text }));
    }
    const blank = openNewChat(state, 'emma');
    expect(current(blank).text).toBe('');
    expect(unsentChats(blank, 'emma').map((c) => c.id)).toEqual([
      ids[1],
      ids[0],
    ]);
    expect(unsentChats(blank, 'harry')).toEqual([]);
    expect(current(openChat(blank, ids[0])).text).toBe('one');
  });

  it('returns to the unsent message of a companion', () => {
    const { id, state } = sendingNewChat();
    const failed = failSend(openNewChat(state, 'emma'), id, 'r1', {
      text: 'first',
      images: [],
    });
    expect(openLatestChat(failed, 'emma', 't9').currentId).toBe(id);
    expect(current(openLatestChat(failed, 'harry', 't9')).threadId).toBe('t9');
  });

  it('reuses an empty new chat', () => {
    const state = openNewChat(NO_CHATS, 'emma');
    expect(openNewChat(state, 'emma')).toEqual(state);
  });
});

describe('a chat that gets its thread', () => {
  it('keeps an upload that finishes after the first reply is saved', () => {
    const { id, state } = sendingNewChat();
    const saved = updateChat(state, id, () => ({
      threadId: 't1',
      phase: 'idle',
    }));
    const uploaded = updateChat(saved, id, (c) => ({
      images: [...c.images, 'late'],
    }));
    expect(current(uploaded)).toMatchObject({
      threadId: 't1',
      images: ['late'],
    });
    expect(current(openNewChat(uploaded, 'emma')).images).toEqual([]);
    expect(openThread(uploaded, 'emma', 't1').currentId).toBe(id);
  });
});

describe('replies', () => {
  it('updates only the bubble of its own request', () => {
    let state = openThread(NO_CHATS, 'emma', 't1');
    const id = state.currentId!;
    state = startSend(state, id, 'r1', user('one', 1), []);
    state = showReply(state, id, 'r1', reply('done', 2), 'saving');
    state = startSend(state, id, 'r2', user('two', 3), []);
    state = openThread(state, 'emma', 't2');
    state = showReply(state, id, 'r2', reply('par', 4), 'streaming');
    state = showReply(state, id, 'r2', reply('partial', 4), 'streaming');

    expect(state.chats[id].messages.map((m) => m.content)).toEqual([
      'one',
      'done',
      'two',
      'partial',
    ]);
    expect(current(state).messages).toEqual([]);
  });

  it('keeps the saved order, whatever the clocks say', () => {
    const saved = [user('b', 9), reply('done', 10), user('a', 3)];
    expect(
      visibleMessages(saved, [user('new', 5)]).map((m) => m.content)
    ).toEqual(['b', 'done', 'a', 'new']);
  });

  it('keeps a different message with the same role and time', () => {
    expect(
      visibleMessages([user('one', 1)], [user('other', 1)]).map(
        (m) => m.content
      )
    ).toEqual(['one', 'other']);
  });

  it('shows a saved message once and an unsaved one where it was sent', () => {
    const saved = [user('one', 1), reply('done', 2), user('three', 5)];
    const local = [user('one', 1), user('two', 3), user('three', 5)];
    expect(visibleMessages(saved, local).map((m) => m.content)).toEqual([
      'one',
      'done',
      'two',
      'three',
    ]);
  });

  it('forgets local copies once the server has them all', () => {
    const opened = openNewChat(NO_CHATS, 'emma');
    const id = opened.currentId!;
    const first = startSend(opened, id, 'r1', user('one', 1), []);
    const saved = [user('one', 1)];
    const next = startSend(first, id, 'r2', user('two', 2), saved);
    expect(current(next).messages.map((m) => m.content)).toEqual(['two']);
    expect(current(next).hasFullHistory).toBe(false);

    const unsaved = startSend(first, id, 'r2', user('two', 2), []);
    expect(current(unsaved).messages.map((m) => m.content)).toEqual([
      'one',
      'two',
    ]);
    expect(current(unsaved).hasFullHistory).toBe(true);
  });
});

describe('failed sends', () => {
  const start = () => {
    const state = openThread(NO_CHATS, 'emma', 't1');
    return { state, id: state.currentId! };
  };

  it('puts the unsent message in front of a newer draft', () => {
    const { state, id } = start();
    const typed = updateChat(state, id, () => ({ text: 'new', images: ['b'] }));
    expect(
      current(failSend(typed, id, 'r1', { text: 'old', images: ['a'] }))
    ).toMatchObject({ text: 'old\nnew', images: ['a', 'b'] });
  });

  it('adds no blank line for a message of pictures only', () => {
    const { state, id } = start();
    const typed = updateChat(state, id, () => ({ text: 'new' }));
    expect(
      current(failSend(typed, id, 'r1', { text: '', images: ['a'] })).text
    ).toBe('new');
  });

  it('leaves the draft alone when a suggestion fails', () => {
    const { state, id } = start();
    const typed = updateChat(state, id, () => ({ text: 'new' }));
    const sent = startSend(typed, id, 'r1', user('suggestion'), []);
    expect(current(failSend(sent, id, 'r1', null))).toMatchObject({
      text: 'new',
      messages: [],
      phase: 'idle',
    });
  });

  it('ignores a request whose chat is gone after sign-out', () => {
    expect(failSend(NO_CHATS, 'new-1', 'r1', { text: 'x', images: [] })).toBe(
      NO_CHATS
    );
  });
});
