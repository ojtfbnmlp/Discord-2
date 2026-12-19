export type Presence = 'online' | 'idle' | 'dnd' | 'invisible';
export type ChannelKind = 'text' | 'voice';
export type Role = 'admin' | 'moderator' | 'member';

export interface User {
  id: string;
  username: string;
  name: string;
  color: string;
  role: Role;
  presence: Presence;
  speaking?: boolean;
}

export interface Reaction {
  emoji: string;
  count: number;
  reacted: boolean;
}

export interface Message {
  id: string;
  author: User;
  content: string;
  createdAt: string;
  edited?: boolean;
  replyTo?: Pick<Message, 'id' | 'author' | 'content'>;
  reactions: Reaction[];
}

export interface Channel {
  id: string;
  name: string;
  kind: ChannelKind;
  topic: string;
  messages: Message[];
  voiceMembers: string[];
}

export interface Server {
  id: string;
  name: string;
  initials: string;
  icon: string;
  channels: Channel[];
  memberIds: string[];
}
