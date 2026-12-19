import type { Channel, Message, Server, User } from './types';

export const demoUsers: User[] = [
  { id: 'you', username: 'you', name: 'Bạn', color: '#7289da', role: 'member', presence: 'online' },
  { id: 'linh', username: 'linhng', name: 'Linh Nguyễn', color: '#e18a9b', role: 'admin', presence: 'online' },
  { id: 'minh', username: 'minhtran', name: 'Minh Trần', color: '#56c2a4', role: 'moderator', presence: 'online', speaking: true },
  { id: 'an', username: 'anpham', name: 'An Phạm', color: '#e1a952', role: 'member', presence: 'online' },
  { id: 'khoa', username: 'khoale', name: 'Khoa Lê', color: '#9473db', role: 'member', presence: 'idle' },
  { id: 'mai', username: 'maivo', name: 'Mai Võ', color: '#62a8e8', role: 'member', presence: 'invisible' },
];

const now = Date.now();
const message = (
  id: string,
  author: User,
  content: string,
  minutesAgo: number,
  reactions: Message['reactions'] = [],
  replyTo?: Message['replyTo'],
): Message => ({
  id,
  author,
  content,
  createdAt: new Date(now - minutesAgo * 60_000).toISOString(),
  reactions,
  replyTo,
});

const text = (id: string, name: string, topic: string, messages: Message[] = []): Channel => ({
  id, name, topic, kind: 'text', messages, voiceMembers: [],
});

const voice = (id: string, name: string, topic: string, voiceMembers: string[] = []): Channel => ({
  id, name, topic, kind: 'voice', messages: [], voiceMembers,
});

export const demoServers: Server[] = [
  {
    id: 'study',
    name: 'Cộng đồng học tập',
    initials: 'HT',
    icon: '📚',
    memberIds: demoUsers.map((user) => user.id),
    channels: [
      text('general', 'chung', 'Nơi mọi người cùng trò chuyện', [
        message('welcome', demoUsers[1], 'Chào mừng mọi người đến với cộng đồng! 👋', 54),
        message('question', demoUsers[2], 'Tối nay có ai muốn cùng ôn bài không?', 22, [
          { emoji: '🙌', count: 3, reacted: false },
          { emoji: '❤️', count: 1, reacted: true },
        ]),
        message(
          'reply', demoUsers[3], 'Mình tham gia nhé! @Minh gửi mình tài liệu với.', 4, [],
          { id: 'question', author: demoUsers[2], content: 'Tối nay có ai muốn cùng ôn bài không?' },
        ),
      ]),
      text('help', 'hoi-dap', 'Đặt câu hỏi, cùng nhau tìm câu trả lời'),
      text('announcements', 'thong-bao', 'Tin tức và sự kiện cộng đồng'),
      voice('voice-one', 'Phòng Voice #1', 'Phòng trò chuyện thoại', ['minh', 'an']),
      voice('chill', 'Nghe nhạc & Chill', 'Thư giãn cùng nhau', ['linh']),
    ],
  },
  {
    id: 'gaming',
    name: 'Game Việt',
    initials: 'GV',
    icon: '🎮',
    memberIds: ['you', 'minh', 'an', 'khoa'],
    channels: [
      text('game-chat', 'chung', 'Tán gẫu về game', [
        message('game-1', demoUsers[4], 'Tối nay lập đội chơi một ván nhé 🎮', 18),
      ]),
      text('looking-for-group', 'tim-dong-doi', 'Tìm đồng đội cho trận tiếp theo'),
      voice('squad', 'Đội hình tối nay', 'Kênh thoại của đội', ['an']),
    ],
  },
];

export const demoFriends = ['linh', 'minh', 'an'].map((id) => demoUsers.find((user) => user.id === id)!);
