import { createContext, Dispatch, SetStateAction } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { type ChatSession, type ChatSessions } from '@/lib/chat-sessions';

type ThreadContextType = {
  /** The chat on screen, or null until one is picked for the companion. */
  chat: ChatSession | null;
  /** Changes the open chats: drafts, unsaved messages and running requests. In memory only. */
  setSessions: Dispatch<SetStateAction<ChatSessions>>;
  /** A reply is running in one of the chats; there is one at a time. */
  isSending: boolean;
  unsavedChats: ChatSession[];
  openUnsavedChat: (id: string) => void;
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
  isSending: false,
  unsavedChats: [],
  openUnsavedChat: () => {},
  currentThreadId: null,
  setCurrentThreadId: () => {},
  isThreadSheetOpen: false,
  setIsThreadSheetOpen: () => {},
  pendingChatMessage: null,
  startNewChatWithMessage: () => {},
  takePendingChatMessage: () => null,
});
