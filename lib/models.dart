import 'package:flutter/material.dart';

enum Presence { online, idle, dnd, invisible }

enum MemberRole { administrator, moderator, member }

enum ChannelKind { text, voice }

class ChatUser {
  const ChatUser({
    required this.id,
    required this.name,
    required this.color,
    required this.role,
    this.presence = Presence.online,
    this.isSpeaking = false,
  });

  final String id;
  final String name;
  final Color color;
  final MemberRole role;
  final Presence presence;
  final bool isSpeaking;

  ChatUser copyWith({
    String? name,
    Presence? presence,
    bool? isSpeaking,
  }) =>
      ChatUser(
        id: id,
        name: name ?? this.name,
        color: color,
        role: role,
        presence: presence ?? this.presence,
        isSpeaking: isSpeaking ?? this.isSpeaking,
      );
}

class ChatMessage {
  const ChatMessage({
    required this.id,
    required this.author,
    required this.text,
    required this.sentAt,
    this.replyTo,
    this.reactions = const {},
  });

  final String id;
  final ChatUser author;
  final String text;
  final DateTime sentAt;
  final ChatMessage? replyTo;
  final Map<String, int> reactions;

  ChatMessage copyWith({
    Map<String, int>? reactions,
    ChatMessage? replyTo,
  }) =>
      ChatMessage(
        id: id,
        author: author,
        text: text,
        sentAt: sentAt,
        replyTo: replyTo ?? this.replyTo,
        reactions: reactions ?? this.reactions,
      );
}

class ChatChannel {
  const ChatChannel({
    required this.id,
    required this.name,
    required this.kind,
    required this.topic,
    this.messages = const [],
    this.voiceMembers = const [],
  });

  final String id;
  final String name;
  final ChannelKind kind;
  final String topic;
  final List<ChatMessage> messages;
  final List<ChatUser> voiceMembers;

  ChatChannel copyWith({
    List<ChatMessage>? messages,
    List<ChatUser>? voiceMembers,
  }) =>
      ChatChannel(
        id: id,
        name: name,
        kind: kind,
        topic: topic,
        messages: messages ?? this.messages,
        voiceMembers: voiceMembers ?? this.voiceMembers,
      );
}

class ChatServer {
  const ChatServer({
    required this.id,
    required this.name,
    required this.emoji,
    required this.channels,
  });

  final String id;
  final String name;
  final String emoji;
  final List<ChatChannel> channels;

  ChatServer copyWith({List<ChatChannel>? channels}) => ChatServer(
        id: id,
        name: name,
        emoji: emoji,
        channels: channels ?? this.channels,
      );
}

String presenceLabel(Presence presence) => switch (presence) {
      Presence.online => 'Trực tuyến',
      Presence.idle => 'Nhàn rỗi',
      Presence.dnd => 'Không làm phiền',
      Presence.invisible => 'Ẩn',
    };

Color presenceColor(Presence presence) => switch (presence) {
      Presence.online => const Color(0xFF23A55A),
      Presence.idle => const Color(0xFFF0B232),
      Presence.dnd => const Color(0xFFDA373C),
      Presence.invisible => const Color(0xFF80848E),
    };

String roleLabel(MemberRole role) => switch (role) {
      MemberRole.administrator => 'Quản trị viên',
      MemberRole.moderator => 'Điều hành viên',
      MemberRole.member => 'Thành viên',
    };
