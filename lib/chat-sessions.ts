export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  images?: string[];
  createdAt: number;
};

/**
 * One open chat. `id` never changes, also not when the first reply gives the chat its thread, so
 * requests, uploads and dictation keep hold of the chat they started in.
 */
export type ChatSession = {
  id: string;
  assistantId: string;
  threadId: string | null;
  text: string;
  images: string[];
  /** Messages of a request carry its ID, so a reply only changes its own bubble. */
  messages: (ChatMessage & { requestId?: string })[];
  phase: 'idle' | 'waiting' | 'streaming' | 'saving';
  /** False until the messages of a saved chat are here. */
  loaded: boolean;
  /** Batches of pictures still being processed. */
  uploads: number;
};

export type ChatSessions = {
  chats: Record<string, ChatSession>;
  currentId: string | null;
  nextId: number;
};

type Draft = Pick<ChatSession, 'text' | 'images'>;

export const NO_CHATS: ChatSessions = { chats: {}, currentId: null, nextId: 1 };

/** Changes one chat. A chat that is gone (signed out) stays gone. */
export function updateChat(
  state: ChatSessions,
  id: string,
  change: (chat: ChatSession) => Partial<ChatSession>
): ChatSessions {
  const chat = state.chats[id];
  if (!chat) return state;
  return {
    ...state,
    chats: { ...state.chats, [id]: { ...chat, ...change(chat) } },
  };
}

function addChat(
  state: ChatSessions,
  id: string,
  assistantId: string,
  threadId: string | null
): ChatSessions {
  const chat: ChatSession = {
    id,
    assistantId,
    threadId,
    text: '',
    images: [],
    messages: [],
    phase: 'idle',
    loaded: threadId === null,
    uploads: 0,
  };
  return { ...state, chats: { ...state.chats, [id]: chat }, currentId: id };
}

export function openChat(state: ChatSessions, id: string): ChatSessions {
  return state.chats[id] ? { ...state, currentId: id } : state;
}

/** Opens a saved chat. Its messages are loaded again, unless it is sending. */
export function openThread(
  state: ChatSessions,
  assistantId: string,
  threadId: string
): ChatSessions {
  const open = Object.values(state.chats).find((c) => c.threadId === threadId);
  if (!open) return addChat(state, threadId, assistantId, threadId);
  if (open.id === state.currentId) return state;
  return updateChat(openChat(state, open.id), open.id, (chat) =>
    chat.phase === 'idle' ? { messages: [], loaded: false } : {}
  );
}

/** Chats with something in them that the server does not have as a thread, newest first. */
export function unsavedChats(
  state: ChatSessions,
  assistantId: string
): ChatSession[] {
  return Object.values(state.chats)
    .filter(
      (c) =>
        c.assistantId === assistantId &&
        !c.threadId &&
        (c.text.trim() || c.images.length || c.uploads || c.messages.length)
    )
    .reverse();
}

/** Opens a blank chat, and reuses one that was never used. */
export function openNewChat(
  state: ChatSessions,
  assistantId: string
): ChatSessions {
  const used = unsavedChats(state, assistantId);
  const blank = Object.values(state.chats).find(
    (c) => c.assistantId === assistantId && !c.threadId && !used.includes(c)
  );
  if (blank) return openChat(state, blank.id);
  return addChat(
    { ...state, nextId: state.nextId + 1 },
    `new-${state.nextId}`,
    assistantId,
    null
  );
}

/** Picks the chat to show for a companion: an unsaved one, else the latest. */
export function openLatestChat(
  state: ChatSessions,
  assistantId: string,
  latestThreadId: string | undefined
): ChatSessions {
  const unsaved = unsavedChats(state, assistantId)[0];
  if (unsaved) return openChat(state, unsaved.id);
  if (latestThreadId) return openThread(state, assistantId, latestThreadId);
  return openNewChat(state, assistantId);
}

export function startSend(
  state: ChatSessions,
  id: string,
  requestId: string,
  message: ChatMessage
): ChatSessions {
  return updateChat(state, id, (chat) => ({
    phase: 'waiting',
    messages: [...chat.messages, { ...message, requestId }],
  }));
}

/** Shows the reply so far in this request's own bubble. */
export function showReply(
  state: ChatSessions,
  id: string,
  requestId: string,
  reply: ChatMessage,
  phase: 'streaming' | 'saving'
): ChatSessions {
  return updateChat(state, id, (chat) => ({
    phase,
    messages: [
      ...chat.messages.filter(
        (m) => m.requestId !== requestId || m.role === 'user'
      ),
      { ...reply, requestId },
    ],
  }));
}

/** Takes a failed request off the screen and puts its unsent message back in the box. */
export function failSend(
  state: ChatSessions,
  id: string,
  requestId: string,
  unsent: Draft | null
): ChatSessions {
  return updateChat(state, id, (chat) => ({
    phase: 'idle',
    messages: chat.messages.filter((m) => m.requestId !== requestId),
    ...(unsent && {
      text: [unsent.text, chat.text].filter(Boolean).join('\n'),
      images: [...unsent.images, ...chat.images],
    }),
  }));
}
