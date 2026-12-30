import { createContext, Dispatch, SetStateAction } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { type ChatSession, type ChatSessions } from '@/lib/chat-sessions';

type ThreadContextType = {
  /** The chat on screen, or null until one is picked for the companion. */
  chat: ChatSession | null;
  /** Changes the open chats: drafts, unsaved messages and running requests. In memory only. */
  setSessions: Dispatch<SetStateAction<ChatSessions>>;
  /** Unsaved chats of this companion that hold an unsent message. */
  unsentChats: ChatSession[];
  openUnsentChat: (id: string) => void;
  currentThreadId: Id<'chatThreads'> | null;
  /** Opens a saved chat, or a new one for null. */
  setCurrentThreadId: (id: Id<'chatThreads'> | null) => void;
  isThreadSheetOpen: boolean;
  setIsThreadSheetOpen: (open: boolean) => void;
  pendingChatMessage: string | null;
  startNewChatWithMessage: (message: string) => void;
  /** Returns the pending message once, so only one of the two layouts sends it. */
  takePendingChatMessage: () => string | null;
};

export const ThreadContext = createContext<ThreadContextType>({
  chat: null,
  setSessions: () => {},
  unsentChats: [],
  openUnsentChat: () => {},
  currentThreadId: null,
  setCurrentThreadId: () => {},
  isThreadSheetOpen: false,
  setIsThreadSheetOpen: () => {},
  pendingChatMessage: null,
  startNewChatWithMessage: () => {},
  takePendingChatMessage: () => null,
});
