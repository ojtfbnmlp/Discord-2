import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'chat_repository.dart';
import 'models.dart';

final chatRepositoryProvider = Provider<ChatRepository>((ref) => const MockChatRepository());

final appStateProvider = StateNotifierProvider<AppController, AppState>(
  (ref) => AppController(ref.watch(chatRepositoryProvider)),
);

class AppState {
  const AppState({
    required this.servers,
    required this.members,
    required this.friends,
    required this.selectedServerId,
    required this.selectedChannelId,
    required this.self,
    this.isDm = false,
    this.selectedFriendId,
    this.isMicOn = true,
    this.isDeafened = false,
    this.connectedVoiceChannelId,
    this.replyingTo,
    this.dmMessages = const {},
  });

  final List<ChatServer> servers;
  final List<ChatUser> members;
  final List<ChatUser> friends;
  final String selectedServerId;
  final String selectedChannelId;
  final ChatUser self;
  final bool isDm;
  final String? selectedFriendId;
  final bool isMicOn;
  final bool isDeafened;
  final String? connectedVoiceChannelId;
  final ChatMessage? replyingTo;
  final Map<String, List<ChatMessage>> dmMessages;

  ChatServer get selectedServer =>
      servers.firstWhere((server) => server.id == selectedServerId);

  ChatChannel get selectedChannel =>
      selectedServer.channels.firstWhere((channel) => channel.id == selectedChannelId);

  ChatUser? get selectedFriend {
    for (final friend in friends) {
      if (friend.id == selectedFriendId) return friend;
    }
    return null;
  }

  AppState copyWith({
    List<ChatServer>? servers,
    List<ChatUser>? members,
    List<ChatUser>? friends,
    String? selectedServerId,
    String? selectedChannelId,
    ChatUser? self,
    bool? isDm,
    String? selectedFriendId,
    bool clearFriend = false,
    bool? isMicOn,
    bool? isDeafened,
    String? connectedVoiceChannelId,
    bool disconnectVoice = false,
    ChatMessage? replyingTo,
    bool clearReply = false,
    Map<String, List<ChatMessage>>? dmMessages,
  }) =>
      AppState(
        servers: servers ?? this.servers,
        members: members ?? this.members,
        friends: friends ?? this.friends,
        selectedServerId: selectedServerId ?? this.selectedServerId,
        selectedChannelId: selectedChannelId ?? this.selectedChannelId,
        self: self ?? this.self,
        isDm: isDm ?? this.isDm,
        selectedFriendId: clearFriend ? null : selectedFriendId ?? this.selectedFriendId,
        isMicOn: isMicOn ?? this.isMicOn,
        isDeafened: isDeafened ?? this.isDeafened,
        connectedVoiceChannelId: disconnectVoice ? null : connectedVoiceChannelId ?? this.connectedVoiceChannelId,
        replyingTo: clearReply ? null : replyingTo ?? this.replyingTo,
        dmMessages: dmMessages ?? this.dmMessages,
      );
}

class AppController extends StateNotifier<AppState> {
  AppController(ChatRepository repository)
      : super(AppState(
          servers: repository.loadServers(),
          members: repository.loadMembers(),
          friends: repository.loadFriends(),
          selectedServerId: 'study',
          selectedChannelId: 'general',
          self: repository.loadMembers().first,
        ));

  void selectServer(String id) {
    final server = state.servers.firstWhere((item) => item.id == id);
    final firstText = server.channels.firstWhere(
      (channel) => channel.kind == ChannelKind.text,
      orElse: () => server.channels.first,
    );
    state = state.copyWith(selectedServerId: id, selectedChannelId: firstText.id, isDm: false, clearFriend: true);
  }

  void selectChannel(String id) {
    final channel = state.selectedServer.channels.firstWhere((item) => item.id == id);
    if (channel.kind == ChannelKind.voice) {
      state = state.copyWith(connectedVoiceChannelId: id, isDm: false, clearFriend: true);
    } else {
      state = state.copyWith(selectedChannelId: id, isDm: false, clearFriend: true, clearReply: true);
    }
  }

  void openDirectMessages() =>
      state = state.copyWith(isDm: true, clearFriend: true, clearReply: true);

  void openDm(String friendId) =>
      state = state.copyWith(isDm: true, selectedFriendId: friendId, clearReply: true);

  void createServer(String name) {
    final id = 'server-${DateTime.now().microsecondsSinceEpoch}';
    final server = ChatServer(
      id: id,
      name: name,
      emoji: '✨',
      channels: [
        ChatChannel(id: '$id-general', name: 'chung', kind: ChannelKind.text, topic: 'Chào mừng đến với $name'),
        ChatChannel(id: '$id-voice', name: 'Phòng Voice #1', kind: ChannelKind.voice, topic: 'Trò chuyện thoại'),
      ],
    );
    state = state.copyWith(
      servers: [...state.servers, server],
      selectedServerId: id,
      selectedChannelId: server.channels.first.id,
      isDm: false,
      clearFriend: true,
    );
  }

  void createChannel(String name, ChannelKind kind) {
    final id = 'channel-${DateTime.now().microsecondsSinceEpoch}';
    final channel = ChatChannel(
      id: id,
      name: name,
      kind: kind,
      topic: kind == ChannelKind.voice ? 'Kênh thoại mới' : 'Kênh mới',
    );
    final updated = state.selectedServer.copyWith(channels: [...state.selectedServer.channels, channel]);
    state = state.copyWith(
      servers: [for (final server in state.servers) if (server.id == updated.id) updated else server],
      isDm: false,
      selectedChannelId: kind == ChannelKind.text ? id : state.selectedChannelId,
    );
    if (kind == ChannelKind.voice) {
      state = state.copyWith(connectedVoiceChannelId: id);
    }
  }

  void setPresence(Presence presence) =>
      state = state.copyWith(self: state.self.copyWith(presence: presence));

  void toggleMic() => state = state.copyWith(isMicOn: !state.isMicOn);
  void toggleDeafen() => state = state.copyWith(isDeafened: !state.isDeafened);
  void leaveVoice() => state = state.copyWith(disconnectVoice: true);
  void setReply(ChatMessage message) => state = state.copyWith(replyingTo: message);
  void clearReply() => state = state.copyWith(clearReply: true);

  void sendMessage(String text) {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return;
    final message = ChatMessage(
      id: DateTime.now().microsecondsSinceEpoch.toString(),
      author: state.self,
      text: trimmed,
      sentAt: DateTime.now(),
      replyTo: state.replyingTo,
    );
    if (state.isDm && state.selectedFriend != null) {
      final friendId = state.selectedFriend!.id;
      final old = state.dmMessages[friendId] ?? const <ChatMessage>[];
      final dmMessages = Map<String, List<ChatMessage>>.from(state.dmMessages);
      dmMessages[friendId] = [...old, message];
      state = state.copyWith(dmMessages: dmMessages, clearReply: true);
      return;
    }
    final channel = state.selectedChannel;
    _replaceChannel(channel.copyWith(messages: [...channel.messages, message]));
    state = state.copyWith(clearReply: true);
  }

  void addReaction(ChatMessage message, String emoji) {
    final channel = state.selectedChannel;
    final messages = [
      for (final item in channel.messages)
        if (item.id == message.id)
          item.copyWith(reactions: {...item.reactions, emoji: (item.reactions[emoji] ?? 0) + 1})
        else
          item,
    ];
    _replaceChannel(channel.copyWith(messages: messages));
  }

  void deleteMessage(ChatMessage message) {
    final channel = state.selectedChannel;
    _replaceChannel(channel.copyWith(
      messages: channel.messages.where((item) => item.id != message.id).toList(),
    ));
  }

  void _replaceChannel(ChatChannel channel) {
    final updatedServer = state.selectedServer.copyWith(
      channels: [for (final item in state.selectedServer.channels) if (item.id == channel.id) channel else item],
    );
    state = state.copyWith(
      servers: [for (final server in state.servers) if (server.id == updatedServer.id) updatedServer else server],
    );
  }
}
