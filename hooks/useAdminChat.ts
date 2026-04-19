'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  SENDER_ROLE,
  PRESENCE_STATUS,
  type AdminChatSession,
  type ChatMessage,
} from '@/types/chat';
import {
  createAdminChannel,
  createAdminPresenceChannel,
  createSessionChannel,
  attachChatListeners,
  broadcastExistingMessage,
  broadcastTyping,
} from '@/lib/chat';

const TYPING_STOP_DELAY_MS = 2_500;

async function fetchAllMessages(): Promise<Map<string, AdminChatSession>> {
  const response = await fetch('/api/admin/chat/sessions', { cache: 'no-store' });
  const payload = await response.json();

  if (!response.ok) {
    console.error('[useAdminChat] Erreur chargement messages:', payload?.error);
    return new Map();
  }

  const map = new Map<string, AdminChatSession>();
  const sessions = Array.isArray(payload?.data) ? payload.data as AdminChatSession[] : [];
  for (const session of sessions) {
    map.set(session.sessionId, session);
  }

  return map;
}

async function persistAdminReply(sessionId: string, text: string): Promise<ChatMessage | null> {
  const response = await fetch(`/api/admin/chat/session/${encodeURIComponent(sessionId)}/reply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });

  const payload = await response.json();
  if (!response.ok) {
    console.error('[useAdminChat] Erreur persistance:', payload?.error);
    return null;
  }

  return payload?.data ?? null;
}

async function deleteAllMessages(): Promise<void> {
  const response = await fetch('/api/admin/chat/messages', {
    method: 'DELETE',
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    console.error('[useAdminChat] Erreur suppression:', payload?.error ?? response.statusText);
  }
}

export interface UseAdminChatReturn {
  readonly sessions: Map<string, AdminChatSession>;
  readonly activeSessionId: string | null;
  readonly isConnected: boolean;
  readonly isLoading: boolean;
  setActiveSession: (sessionId: string) => void;
  replyToSession: (sessionId: string, text: string) => Promise<void>;
  notifyTyping: (sessionId: string) => void;
  clearSessions: () => void;
}

export function useAdminChat(): UseAdminChatReturn {
  const [sessions, setSessions] = useState<Map<string, AdminChatSession>>(new Map());
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const replyChannelsRef = useRef<Map<string, RealtimeChannel>>(new Map());
  const replyChannelReadyRef = useRef<Map<string, Promise<RealtimeChannel>>>(new Map());
  const typingTimeoutsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const isTypingSentRef = useRef<Map<string, boolean>>(new Map());

  const upsertSession = useCallback(
    (sessionId: string, updater: (prev: AdminChatSession) => AdminChatSession): void => {
      setSessions(prev => {
        const next = new Map(prev);
        const existing = next.get(sessionId) ?? {
          sessionId,
          messages: [],
          isUserTyping: false,
          lastActivity: new Date().toISOString(),
        };
        next.set(sessionId, updater(existing));
        return next;
      });
    },
    []
  );

  const ensureReplyChannel = useCallback((sessionId: string): Promise<RealtimeChannel> => {
    const existing = replyChannelReadyRef.current.get(sessionId);
    if (existing) return existing;

    const channel = createSessionChannel(sessionId);
    const ready = new Promise<RealtimeChannel>((resolve) => {
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') resolve(channel);
      });
    });

    replyChannelsRef.current.set(sessionId, channel);
    replyChannelReadyRef.current.set(sessionId, ready);
    return ready;
  }, []);

  const clearSessions = useCallback((): void => {
    deleteAllMessages().then(() => {
      setSessions(new Map());
      setActiveSessionId(null);
    });
  }, []);

  // Chargement initial depuis Supabase
  useEffect(() => {
    fetchAllMessages().then(initialSessions => {
      setSessions(initialSessions);
      for (const sessionId of initialSessions.keys()) {
        ensureReplyChannel(sessionId);
      }
      setIsLoading(false);
    });
  }, [ensureReplyChannel]);

  useEffect(() => {
    const adminChannel = createAdminChannel();

    attachChatListeners(adminChannel, {
      onMessage(message) {
        if (message.sender === SENDER_ROLE.USER) {
          ensureReplyChannel(message.sessionId);
          // La persistance des messages user est gérée par /api/chat/message (service_role)
          upsertSession(message.sessionId, prev => ({
            ...prev,
            messages: [...prev.messages, message],
            lastActivity: message.timestamp,
            isUserTyping: false,
          }));
        }
      },
      onTyping(sessionId, sender, isTyping) {
        if (sender === SENDER_ROLE.USER) {
          upsertSession(sessionId, prev => ({ ...prev, isUserTyping: isTyping }));
        }
      },
    });

    adminChannel.subscribe(status => {
      setIsConnected(status === 'SUBSCRIBED');
    });
    // Présence admin via Supabase Presence (state maintenu côté serveur)
    const presenceChannel = createAdminPresenceChannel();
    presenceChannel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await presenceChannel.track({ sender: SENDER_ROLE.ADMIN, status: PRESENCE_STATUS.ONLINE });
      }
    });

    const typingTimeouts = typingTimeoutsRef.current;
    const replyChannels = replyChannelsRef.current;

    return () => {
      presenceChannel.untrack().catch(console.error);
      presenceChannel.unsubscribe().catch(console.error);
      typingTimeouts.forEach(clearTimeout);
      replyChannels.forEach(ch => { ch.unsubscribe().catch(console.error); });
      adminChannel.unsubscribe().catch(console.error);
    };
  }, [ensureReplyChannel, upsertSession]);

  const replyToSession = useCallback(
    async (sessionId: string, text: string): Promise<void> => {
      if (!text.trim()) return;
      const channel = await ensureReplyChannel(sessionId);

      if (isTypingSentRef.current.get(sessionId)) {
        isTypingSentRef.current.set(sessionId, false);
        await broadcastTyping(channel, { sessionId, sender: SENDER_ROLE.ADMIN, isTyping: false });
      }

      const message = await persistAdminReply(sessionId, text);
      if (!message) {
        return;
      }

      await broadcastExistingMessage(channel, message);

      upsertSession(sessionId, prev => ({
        ...prev,
        messages: [...prev.messages, message],
        lastActivity: message.timestamp,
      }));
    },
    [ensureReplyChannel, upsertSession]
  );

  const notifyTyping = useCallback(
    (sessionId: string): void => {
      const sendTypingStop = async (): Promise<void> => {
        if (!isTypingSentRef.current.get(sessionId)) return;
        isTypingSentRef.current.set(sessionId, false);
        const channel = await ensureReplyChannel(sessionId);
        await broadcastTyping(channel, { sessionId, sender: SENDER_ROLE.ADMIN, isTyping: false });
      };

      const existing = typingTimeoutsRef.current.get(sessionId);
      if (existing) clearTimeout(existing);

      ensureReplyChannel(sessionId).then(channel => {
        if (!isTypingSentRef.current.get(sessionId)) {
          isTypingSentRef.current.set(sessionId, true);
          broadcastTyping(channel, { sessionId, sender: SENDER_ROLE.ADMIN, isTyping: true }).catch(console.error);
        }
      }).catch(console.error);

      typingTimeoutsRef.current.set(
        sessionId,
        setTimeout(() => sendTypingStop().catch(console.error), TYPING_STOP_DELAY_MS)
      );
    },
    [ensureReplyChannel]
  );

  return {
    sessions,
    activeSessionId,
    isConnected,
    isLoading,
    setActiveSession: setActiveSessionId,
    replyToSession,
    notifyTyping,
    clearSessions,
  };
}