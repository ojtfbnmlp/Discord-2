import 'package:flutter/material.dart';

import 'models.dart';

abstract interface class ChatRepository {
  List<ChatServer> loadServers();
  List<ChatUser> loadMembers();
  List<ChatUser> loadFriends();
}

class MockChatRepository implements ChatRepository {
  const MockChatRepository();

  @override
  List<ChatUser> loadMembers() => const [
        ChatUser(id: 'you', name: 'Bạn', color: Color(0xFF5865F2), role: MemberRole.member),
        ChatUser(id: 'linh', name: 'Linh Nguyễn', color: Color(0xFFE18A9B), role: MemberRole.administrator),
        ChatUser(id: 'minh', name: 'Minh Trần', color: Color(0xFF56C2A4), role: MemberRole.moderator),
        ChatUser(id: 'an', name: 'An Phạm', color: Color(0xFFE1A952), role: MemberRole.member),
        ChatUser(id: 'khoa', name: 'Khoa Lê', color: Color(0xFF9473DB), role: MemberRole.member, presence: Presence.idle),
        ChatUser(id: 'mai', name: 'Mai Võ', color: Color(0xFF62A8E8), role: MemberRole.member, presence: Presence.invisible),
      ];

  @override
  List<ChatUser> loadFriends() => const [
        ChatUser(id: 'linh', name: 'Linh Nguyễn', color: Color(0xFFE18A9B), role: MemberRole.administrator),
        ChatUser(id: 'minh', name: 'Minh Trần', color: Color(0xFF56C2A4), role: MemberRole.moderator),
        ChatUser(id: 'an', name: 'An Phạm', color: Color(0xFFE1A952), role: MemberRole.member, presence: Presence.idle),
      ];

  @override
  List<ChatServer> loadServers() {
    final users = loadMembers();
    final linh = users[1];
    final minh = users[2];
    final an = users[3];
    final now = DateTime.now();

    return [
      ChatServer(
        id: 'study',
        name: 'Cộng đồng học tập',
        emoji: '📚',
        channels: [
          ChatChannel(
            id: 'general',
            name: 'chung',
            kind: ChannelKind.text,
            topic: 'Nơi mọi người cùng trò chuyện',
            messages: [
              ChatMessage(id: 'm1', author: linh, text: 'Chào mừng mọi người đến với cộng đồng! 👋', sentAt: now.subtract(const Duration(minutes: 28))),
              ChatMessage(id: 'm2', author: minh, text: 'Tối nay có ai muốn cùng ôn bài không?', sentAt: now.subtract(const Duration(minutes: 12)), reactions: const {'🙌': 2, '❤️': 1}),
              ChatMessage(
                id: 'm3',
                author: an,
                text: 'Mình tham gia nhé! @Minh gửi mình tài liệu với.',
                sentAt: now.subtract(const Duration(minutes: 4)),
                replyTo: ChatMessage(id: 'm2', author: minh, text: 'Tối nay có ai muốn cùng ôn bài không?', sentAt: now.subtract(const Duration(minutes: 12))),
              ),
            ],
          ),
          const ChatChannel(id: 'help', name: 'hoi-dap', kind: ChannelKind.text, topic: 'Đặt câu hỏi, cùng nhau tìm câu trả lời'),
          const ChatChannel(id: 'announcements', name: 'thong-bao', kind: ChannelKind.text, topic: 'Tin tức và sự kiện cộng đồng'),
          ChatChannel(id: 'voice-one', name: 'Phòng Voice #1', kind: ChannelKind.voice, topic: 'Phòng trò chuyện thoại', voiceMembers: [minh.copyWith(isSpeaking: true), an]),
          ChatChannel(id: 'chill', name: 'Nghe nhạc & Chill', kind: ChannelKind.voice, topic: 'Thư giãn cùng nhau', voiceMembers: [linh]),
        ],
      ),
      ChatServer(
        id: 'gaming',
        name: 'Game Việt',
        emoji: '🎮',
        channels: [
          const ChatChannel(id: 'game-chat', name: 'chung', kind: ChannelKind.text, topic: 'Tán gẫu về game'),
          const ChatChannel(id: 'looking-for-group', name: 'tim-dong-doi', kind: ChannelKind.text, topic: 'Tìm đồng đội cho trận tiếp theo'),
          ChatChannel(id: 'squad', name: 'Đội hình tối nay', kind: ChannelKind.voice, topic: 'Kênh thoại của đội', voiceMembers: [an]),
        ],
      ),
    ];
  }
}
