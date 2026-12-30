import { createContext, Dispatch, RefObject, SetStateAction } from 'react';
import { Id } from '@/convex/_generated/dataModel';
import { ChatDrafts } from '@/lib/chat-draft';

type ThreadContextType = {
  currentThreadId: Id<'chatThreads'> | null;
  setCurrentThreadId: (id: Id<'chatThreads'> | null) => void;
  /** The companion whose latest chat was already opened. */
  autoLoadedForAssistant: string | null;
  setAutoLoadedForAssistant: (id: string | null) => void;
  /** Unsent text and images per chat. In memory only. */
  drafts: ChatDrafts;
  setDrafts: Dispatch<SetStateAction<ChatDrafts>>;
  /** The chat on screen now, for requests that finish after a switch. */
  chatKeyRef: RefObject<string>;
  isThreadSheetOpen: boolean;
  setIsThreadSheetOpen: (open: boolean) => void;
  pendingChatMessage: string | null;
  startNewChatWithMessage: (message: string) => void;
  clearPendingChatMessage: () => void;
};

export const ThreadContext = createContext<ThreadContextType>({
  currentThreadId: null,
  setCurrentThreadId: () => {},
  autoLoadedForAssistant: null,
  setAutoLoadedForAssistant: () => {},
  drafts: {},
  setDrafts: () => {},
  chatKeyRef: { current: '' },
  isThreadSheetOpen: false,
  setIsThreadSheetOpen: () => {},
  pendingChatMessage: null,
  startNewChatWithMessage: () => {},
  clearPendingChatMessage: () => {},
});
