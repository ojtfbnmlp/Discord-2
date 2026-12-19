import 'package:flutter_test/flutter_test.dart';
import 'package:pulsecord/app_state.dart';
import 'package:pulsecord/chat_repository.dart';

void main() {
  test('mock repository provides two servers and channels', () {
    const repository = MockChatRepository();
    final servers = repository.loadServers();
    expect(servers, hasLength(2));
    expect(servers.first.channels.where((channel) => channel.name == 'chung'), isNotEmpty);
  });

  test('controller sends a local channel message', () {
    const repository = MockChatRepository();
    final controller = AppController(repository);
    final before = controller.state.selectedChannel.messages.length;
    controller.sendMessage('Xin chào');
    expect(controller.state.selectedChannel.messages.length, before + 1);
  });
}
