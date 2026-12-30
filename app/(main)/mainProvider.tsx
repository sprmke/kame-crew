'use client';

import React, { useContext, useEffect, useRef, useState } from 'react';

import { usePathname, useRouter } from 'next/navigation';

import Header from '@/app/(main)/_components/Header';
import {
  LoadingScreen,
  getRouteLoadingVariant,
} from '@/components/common/loading-screen';

import { AuthContext } from '@/context/AuthContext';
import { AssistantContext } from '@/context/AssistantContext';
import { ThreadContext } from '@/context/ThreadContext';

import type { AiAssistant } from '@/app/(main)/types';
import { Id } from '@/convex/_generated/dataModel';
import {
  NO_CHATS,
  openChat,
  openNewChat,
  openThread,
  unsentChats,
} from '@/lib/chat-sessions';

const PUBLIC_PATHS = ['/'];

function Provider({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthReady } = useContext(AuthContext);
  const [assistant, setAssistant] = useState<AiAssistant | null>(null);
  const [isWorkspaceLoading, setWorkspaceLoading] = useState(false);
  const [assistantsRefreshKey, setAssistantsRefreshKey] = useState(0);
  const [sessions, setSessions] = useState(NO_CHATS);
  const currentChat = sessions.currentId
    ? sessions.chats[sessions.currentId]
    : null;
  const chat = currentChat?.assistantId === assistant?._id ? currentChat : null;
  const currentThreadId = (chat?.threadId ?? null) as Id<'chatThreads'> | null;

  // Chats belong to one account. New chat IDs go on counting and the others are thread IDs, so a
  // request that is still running cannot land in a chat of the next account.
  useEffect(
    () => setSessions(({ nextId }) => ({ ...NO_CHATS, nextId })),
    [user?._id]
  );

  const [isThreadSheetOpen, setIsThreadSheetOpen] = useState(false);
  const [pendingChatMessage, setPendingChatMessage] = useState<string | null>(
    null
  );

  const pendingChatMessageRef = useRef<string | null>(null);

  const setCurrentThreadId = (threadId: Id<'chatThreads'> | null) => {
    if (!assistant) return;
    setSessions((all) =>
      threadId
        ? openThread(all, assistant._id, threadId)
        : openNewChat(all, assistant._id)
    );
  };

  const startNewChatWithMessage = (message: string) => {
    const trimmed = message.trim();
    if (!trimmed) return;
    setCurrentThreadId(null);
    pendingChatMessageRef.current = trimmed;
    setPendingChatMessage(trimmed);
  };

  const takePendingChatMessage = () => {
    const message = pendingChatMessageRef.current;
    pendingChatMessageRef.current = null;
    setPendingChatMessage(null);
    return message;
  };

  const requestAssistantsRefresh = () => {
    setAssistantsRefreshKey((key) => key + 1);
  };

  const isPublicRoute = PUBLIC_PATHS.includes(pathname);

  useEffect(() => {
    if (isPublicRoute || !isAuthReady) return;

    const token = localStorage.getItem('user_token');
    if (!user && !token) {
      router.replace('/sign-in');
    }
  }, [isAuthReady, isPublicRoute, pathname, router, user]);

  const showAppHeader = !isPublicRoute && isAuthReady;
  const showLoading = !isPublicRoute && !isAuthReady;

  if (showLoading) {
    return <LoadingScreen variant={getRouteLoadingVariant(pathname)} />;
  }

  return (
    <AssistantContext.Provider
      value={{
        assistant,
        setAssistant,
        isWorkspaceLoading,
        setWorkspaceLoading,
        assistantsRefreshKey,
        requestAssistantsRefresh,
      }}
    >
      <ThreadContext.Provider
        value={{
          chat,
          setSessions,
          unsentChats: assistant ? unsentChats(sessions, assistant._id) : [],
          openUnsentChat: (id) => setSessions((all) => openChat(all, id)),
          currentThreadId,
          setCurrentThreadId,
          isThreadSheetOpen,
          setIsThreadSheetOpen,
          pendingChatMessage,
          startNewChatWithMessage,
          takePendingChatMessage,
        }}
      >
        {showAppHeader && <Header />}
        {children}
      </ThreadContext.Provider>
    </AssistantContext.Provider>
  );
}

export default Provider;
