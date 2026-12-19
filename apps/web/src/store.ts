import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { demoFriends, demoServers, demoUsers } from './demo';
import type { Channel, ChannelKind, Message, Presence, Server, User } from './types';

interface PulseState {
  self: User;
  users: User[];
  friends: User[];
  servers: Server[];
  selectedServerId: string;
  selectedChannelId: string;
  activeFriendId: string | null;
  connectedVoiceId: string | null;
  isMicOn: boolean;
  isDeafened: boolean;
  replyTo: Message | null;
  panel: 'chat' | 'dm';
  setServer: (id: string) => void;
  setChannel: (id: string) => void;
  openDm: (friendId?: string) => void;
  setPresence: (presence: Presence) => void;
  toggleMic: () => void;
  toggleDeafen: () => void;
  joinVoice: (channel: Channel) => void;
  leaveVoice: () => void;
  addServer: (name: string) => void;
  addChannel: (name: string, kind: ChannelKind) => void;
  sendMessage: (content: string) => void;
  reply: (message: Message) => void;
  clearReply: () => void;
  react: (messageId: string, emoji: string) => void;
  deleteMessage: (messageId: string) => void;
}

export const usePulseStore = create<PulseState>()(persist((set, get) => ({
  self: demoUsers[0],
  users: demoUsers,
  friends: demoFriends,
  servers: demoServers,
  selectedServerId: 'study',
  selectedChannelId: 'general',
  activeFriendId: null,
  connectedVoiceId: null,
  isMicOn: true,
  isDeafened: false,
  replyTo: null,
  panel: 'chat',
  setServer: (id) => {
    const server = get().servers.find((item) => item.id === id);
    if (!server) return;
    const firstChannel = server.channels.find((item) => item.kind === 'text') ?? server.channels[0];
    set({ selectedServerId: id, selectedChannelId: firstChannel.id, activeFriendId: null, panel: 'chat', replyTo: null });
  },
  setChannel: (id) => {
    const channel = get().servers.flatMap((server) => server.channels).find((item) => item.id === id);
    if (!channel || channel.kind !== 'text') return;
    set({ selectedChannelId: id, panel: 'chat', activeFriendId: null, replyTo: null });
  },
  openDm: (friendId) => set({ panel: 'dm', activeFriendId: friendId ?? null, replyTo: null }),
  setPresence: (presence) => set((state) => ({
    self: { ...state.self, presence },
    users: state.users.map((user) => user.id === state.self.id ? { ...user, presence } : user),
  })),
  toggleMic: () => set((state) => ({ isMicOn: !state.isMicOn })),
  toggleDeafen: () => set((state) => ({ isDeafened: !state.isDeafened })),
  joinVoice: (channel) => set({ connectedVoiceId: channel.id, selectedServerId: get().selectedServerId }),
  leaveVoice: () => set({ connectedVoiceId: null }),
  addServer: (name) => {
    const id = `server-${crypto.randomUUID()}`;
    const server: Server = {
      id, name, initials: name.slice(0, 2).toUpperCase(), icon: '✦',
      memberIds: ['you'],
      channels: [
        { id: `${id}-general`, name: 'chung', kind: 'text', topic: `Chào mừng đến với ${name}`, messages: [], voiceMembers: [] },
        { id: `${id}-voice`, name: 'Phòng thoại', kind: 'voice', topic: 'Trò chuyện thoại', messages: [], voiceMembers: [] },
      ],
    };
    set((state) => ({ servers: [...state.servers, server], selectedServerId: id, selectedChannelId: `${id}-general`, panel: 'chat' }));
  },
  addChannel: (name, kind) => {
    const id = `channel-${crypto.randomUUID()}`;
    const channel: Channel = {
      id, name, kind, topic: kind === 'voice' ? 'Kênh thoại mới' : 'Kênh mới',
      messages: [], voiceMembers: [],
    };
    set((state) => ({
      servers: state.servers.map((server) => server.id === state.selectedServerId
        ? { ...server, channels: [...server.channels, channel] }
        : server),
      ...(kind === 'text' ? { selectedChannelId: id } : { connectedVoiceId: id }),
    }));
  },
  sendMessage: (content) => {
    const text = content.trim();
    if (!text) return;
    const state = get();
    const message: Message = {
      id: crypto.randomUUID(),
      author: state.self,
      content: text,
      createdAt: new Date().toISOString(),
      reactions: [],
      ...(state.replyTo ? { replyTo: { id: state.replyTo.id, author: state.replyTo.author, content: state.replyTo.content } } : {}),
    };
    if (state.panel === 'dm' && state.activeFriendId) {
      const channelId = `dm-${state.activeFriendId}`;
      set((current) => ({
        servers: current.servers.map((server) => ({
          ...server,
          channels: server.channels.map((channel) => channel.id === channelId
            ? { ...channel, messages: [...channel.messages, message] }
            : channel),
        })),
        friends: current.friends,
        replyTo: null,
      }));
      const firstServer = get().servers[0];
      if (!firstServer.channels.some((channel) => channel.id === channelId)) {
        set((current) => ({
          servers: current.servers.map((server, index) => index === 0
            ? { ...server, channels: [...server.channels, {
              id: channelId,
              name: `DM ${state.activeFriendId}`,
              kind: 'text' as const,
              topic: 'Tin nhắn trực tiếp',
              messages: [message],
              voiceMembers: [],
            }] }
            : server),
          replyTo: null,
        }));
      }
      return;
    }
    set((current) => ({
      servers: current.servers.map((server) => server.id === current.selectedServerId
        ? { ...server, channels: server.channels.map((channel) => channel.id === current.selectedChannelId
          ? { ...channel, messages: [...channel.messages, message] }
          : channel) }
        : server),
      replyTo: null,
    }));
  },
  reply: (message) => set({ replyTo: message }),
  clearReply: () => set({ replyTo: null }),
  react: (messageId, emoji) => set((state) => ({
    servers: state.servers.map((server) => ({
      ...server,
      channels: server.channels.map((channel) => ({
        ...channel,
        messages: channel.messages.map((message) => {
          if (message.id !== messageId) return message;
          const current = message.reactions.find((reaction) => reaction.emoji === emoji);
          if (!current) return { ...message, reactions: [...message.reactions, { emoji, count: 1, reacted: true }] };
          return {
            ...message,
            reactions: current.reacted
              ? message.reactions.filter((reaction) => reaction.emoji !== emoji)
              : message.reactions.map((reaction) => reaction.emoji === emoji
                ? { ...reaction, count: reaction.count + 1, reacted: true }
                : reaction),
          };
        }),
      })),
    })),
  })),
  deleteMessage: (messageId) => set((state) => ({
    servers: state.servers.map((server) => ({
      ...server,
      channels: server.channels.map((channel) => ({
        ...channel,
        messages: channel.messages.filter((message) => message.id !== messageId || message.author.id !== state.self.id),
      })),
    })),
  })),
}), {
  name: 'pulsecord-web-state',
  partialize: (state) => ({
    self: state.self,
    users: state.users,
    friends: state.friends,
    servers: state.servers,
    selectedServerId: state.selectedServerId,
    selectedChannelId: state.selectedChannelId,
    activeFriendId: state.activeFriendId,
    connectedVoiceId: state.connectedVoiceId,
    isMicOn: state.isMicOn,
    isDeafened: state.isDeafened,
    panel: state.panel,
  }),
}));

export function getActiveServer(): Server {
  const state = usePulseStore.getState();
  return state.servers.find((server) => server.id === state.selectedServerId) ?? state.servers[0];
}
