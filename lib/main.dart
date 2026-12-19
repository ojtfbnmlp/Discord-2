import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'app_state.dart';
import 'models.dart';

const rail = Color(0xFF1E1F22);
const sidebar = Color(0xFF2B2D31);
const chat = Color(0xFF313338);
const input = Color(0xFF383A40);
const accent = Color(0xFF5865F2);
const primaryText = Color(0xFFDBDEE1);
const secondaryText = Color(0xFF949BA4);
const titleText = Color(0xFFF2F3F5);

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
  SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(
    statusBarColor: Colors.transparent,
    systemNavigationBarColor: rail,
    systemNavigationBarIconBrightness: Brightness.light,
  ));
  runApp(const ProviderScope(child: PulseCordApp()));
}

class PulseCordApp extends StatelessWidget {
  const PulseCordApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'PulseCord',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        scaffoldBackgroundColor: chat,
        colorScheme: const ColorScheme.dark(
          primary: accent,
          surface: sidebar,
          onSurface: primaryText,
        ),
        textTheme: const TextTheme(
          bodyMedium: TextStyle(color: primaryText),
          bodySmall: TextStyle(color: secondaryText),
          titleMedium: TextStyle(color: titleText, fontWeight: FontWeight.w700),
        ),
      ),
      home: const PulseCordHome(),
    );
  }
}

class PulseCordHome extends ConsumerStatefulWidget {
  const PulseCordHome({super.key});

  @override
  ConsumerState<PulseCordHome> createState() => _PulseCordHomeState();
}

class _PulseCordHomeState extends ConsumerState<PulseCordHome> {
  final scaffoldKey = GlobalKey<ScaffoldState>();
  final textController = TextEditingController();
  bool textCategoryOpen = true;
  bool voiceCategoryOpen = true;

  @override
  void dispose() {
    textController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final app = ref.watch(appStateProvider);
    final controller = ref.read(appStateProvider.notifier);
    final compact = MediaQuery.sizeOf(context).width < 720;

    return Scaffold(
      key: scaffoldKey,
      backgroundColor: chat,
      drawer: compact
          ? Drawer(
              width: 320,
              backgroundColor: sidebar,
              shape: const RoundedRectangleBorder(),
              child: Row(
                children: [
                  _ServerRail(compact: true, onCreateServer: () => _showCreateServer(context)),
                  Expanded(child: _ChannelSidebar(
                    textOpen: textCategoryOpen,
                    voiceOpen: voiceCategoryOpen,
                    onToggleText: () => setState(() => textCategoryOpen = !textCategoryOpen),
                    onToggleVoice: () => setState(() => voiceCategoryOpen = !voiceCategoryOpen),
                    onCreateChannel: () => _showCreateChannel(context),
                    onVoice: (channel) => _showVoiceSheet(context, channel),
                  )),
                ],
              ),
            )
          : null,
      endDrawer: _MemberDrawer(app: app),
      body: Row(
        children: [
          if (!compact) _ServerRail(compact: false, onCreateServer: () => _showCreateServer(context)),
          if (!compact)
            SizedBox(
              width: 260,
              child: _ChannelSidebar(
                textOpen: textCategoryOpen,
                voiceOpen: voiceCategoryOpen,
                onToggleText: () => setState(() => textCategoryOpen = !textCategoryOpen),
                onToggleVoice: () => setState(() => voiceCategoryOpen = !voiceCategoryOpen),
                onCreateChannel: () => _showCreateChannel(context),
                onVoice: (channel) => _showVoiceSheet(context, channel),
              ),
            ),
          Expanded(child: app.isDm ? _DmView(compact: compact, scaffoldKey: scaffoldKey, controller: textController) : _ChatView(
            compact: compact,
            scaffoldKey: scaffoldKey,
            controller: textController,
          )),
          if (!compact && MediaQuery.sizeOf(context).width >= 980) SizedBox(
            width: 220,
            child: _MemberDrawer(app: app),
          ),
        ],
      ),
    );
  }

  void _showCreateServer(BuildContext context) {
    final name = TextEditingController();
    showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        backgroundColor: sidebar,
        title: const Text('Tạo máy chủ'),
        content: TextField(
          controller: name,
          decoration: const InputDecoration(hintText: 'Tên máy chủ'),
          autofocus: true,
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('Hủy')),
          FilledButton(
            onPressed: () {
              final value = name.text.trim();
              if (value.isNotEmpty) {
                ref.read(appStateProvider.notifier).createServer(value);
                Navigator.pop(dialogContext);
              }
            },
            child: const Text('Tạo'),
          ),
        ],
      ),
    );
  }

  void _showCreateChannel(BuildContext context) {
    final name = TextEditingController();
    ChannelKind kind = ChannelKind.text;
    showDialog<void>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          backgroundColor: sidebar,
          title: const Text('Tạo kênh'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TextField(controller: name, decoration: const InputDecoration(hintText: 'Tên kênh')),
              const SizedBox(height: 12),
              SegmentedButton<ChannelKind>(
                segments: const [
                  ButtonSegment(value: ChannelKind.text, label: Text('Văn bản'), icon: Icon(Icons.tag)),
                  ButtonSegment(value: ChannelKind.voice, label: Text('Thoại'), icon: Icon(Icons.volume_up)),
                ],
                selected: {kind},
                onSelectionChanged: (values) => setDialogState(() => kind = values.first),
              ),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('Hủy')),
            FilledButton(
              onPressed: () {
                final value = name.text.trim();
                if (value.isNotEmpty) {
                  ref.read(appStateProvider.notifier).createChannel(value, kind);
                  Navigator.pop(dialogContext);
                  if (kind == ChannelKind.voice) _showVoiceSheet(context, ref.read(appStateProvider).selectedServer.channels.last);
                }
              },
              child: const Text('Tạo'),
            ),
          ],
        ),
      ),
    );
  }

  void _showVoiceSheet(BuildContext context, ChatChannel channel) {
    final app = ref.read(appStateProvider);
    ref.read(appStateProvider.notifier).selectChannel(channel.id);
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const _VoiceBottomSheet(),
    );
  }
}

class _ServerRail extends ConsumerWidget {
  const _ServerRail({required this.compact, required this.onCreateServer});
  final bool compact;
  final VoidCallback onCreateServer;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final app = ref.watch(appStateProvider);
    final controller = ref.read(appStateProvider.notifier);
    return Container(
      width: 68,
      color: rail,
      child: SafeArea(
        child: Column(
          children: [
            const SizedBox(height: 6),
            _RailButton(
              selected: app.isDm,
              label: 'DM',
              child: const Icon(Icons.forum, color: Colors.white),
              onTap: controller.openDirectMessages,
            ),
            Container(width: 36, height: 1, margin: const EdgeInsets.symmetric(vertical: 7), color: const Color(0xFF35373C)),
            Expanded(
              child: ListView(
                padding: EdgeInsets.zero,
                children: [
                  for (final server in app.servers)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: _RailButton(
                        selected: !app.isDm && app.selectedServerId == server.id,
                        label: server.name,
                        child: Text(server.emoji, style: const TextStyle(fontSize: 19)),
                        onTap: () => controller.selectServer(server.id),
                      ),
                    ),
                  _RailButton(
                    selected: false,
                    label: 'Tạo máy chủ',
                    child: const Icon(Icons.add, color: Color(0xFF23A55A)),
                    onTap: onCreateServer,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _RailButton extends StatelessWidget {
  const _RailButton({required this.selected, required this.label, required this.child, required this.onTap});
  final bool selected;
  final String label;
  final Widget child;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: label,
      child: Stack(
        clipBehavior: Clip.none,
        alignment: Alignment.center,
        children: [
          if (selected)
            Positioned(left: -11, child: Container(width: 4, height: 26, decoration: const BoxDecoration(color: Colors.white, borderRadius: BorderRadius.only(topRight: Radius.circular(4), bottomRight: Radius.circular(4))))),
          InkWell(
            onTap: onTap,
            borderRadius: BorderRadius.circular(selected ? 16 : 24),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 150),
              width: 48,
              height: 48,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: selected ? accent : const Color(0xFF313338),
                borderRadius: BorderRadius.circular(selected ? 16 : 24),
              ),
              child: child,
            ),
          ),
        ],
      ),
    );
  }
}

class _ChannelSidebar extends ConsumerWidget {
  const _ChannelSidebar({
    required this.textOpen,
    required this.voiceOpen,
    required this.onToggleText,
    required this.onToggleVoice,
    required this.onCreateChannel,
    required this.onVoice,
  });

  final bool textOpen;
  final bool voiceOpen;
  final VoidCallback onToggleText;
  final VoidCallback onToggleVoice;
  final VoidCallback onCreateChannel;
  final ValueChanged<ChatChannel> onVoice;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final app = ref.watch(appStateProvider);
    final controller = ref.read(appStateProvider.notifier);
    final server = app.selectedServer;
    final textChannels = server.channels.where((channel) => channel.kind == ChannelKind.text).toList();
    final voiceChannels = server.channels.where((channel) => channel.kind == ChannelKind.voice).toList();

    return ColoredBox(
      color: sidebar,
      child: SafeArea(
        top: false,
        child: Column(
          children: [
            Container(
              height: 56,
              padding: const EdgeInsets.symmetric(horizontal: 14),
              decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Color(0xFF232428)))),
              child: Row(
                children: [
                  Expanded(child: Text(server.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700, color: titleText))),
                  const Icon(Icons.keyboard_arrow_down, size: 20),
                ],
              ),
            ),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
                children: [
                  _Category(title: 'KÊNH VĂN BẢN', open: textOpen, onTap: onToggleText, onAdd: onCreateChannel),
                  if (textOpen)
                    for (final channel in textChannels)
                      _ChannelTile(
                        icon: Icons.tag,
                        name: channel.name,
                        selected: !app.isDm && app.selectedChannelId == channel.id,
                        onTap: () => controller.selectChannel(channel.id),
                      ),
                  const SizedBox(height: 8),
                  _Category(title: 'KÊNH THOẠI', open: voiceOpen, onTap: onToggleVoice, onAdd: onCreateChannel),
                  if (voiceOpen)
                    for (final channel in voiceChannels)
                      _ChannelTile(
                        icon: Icons.volume_up_outlined,
                        name: channel.name,
                        selected: app.connectedVoiceChannelId == channel.id,
                        onTap: () => onVoice(channel),
                        trailing: channel.voiceMembers.isEmpty ? null : Text(channel.voiceMembers.length.toString(), style: const TextStyle(color: secondaryText, fontSize: 12)),
                      ),
                ],
              ),
            ),
            _UserPanel(),
          ],
        ),
      ),
    );
  }
}

class _Category extends StatelessWidget {
  const _Category({required this.title, required this.open, required this.onTap, required this.onAdd});
  final String title;
  final bool open;
  final VoidCallback onTap;
  final VoidCallback onAdd;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        InkWell(onTap: onTap, child: Row(children: [Icon(open ? Icons.keyboard_arrow_down : Icons.keyboard_arrow_right, size: 16, color: secondaryText), Text(title, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: secondaryText))])),
        const Spacer(),
        IconButton(onPressed: onAdd, icon: const Icon(Icons.add, size: 18), color: secondaryText, visualDensity: VisualDensity.compact),
      ],
    );
  }
}

class _ChannelTile extends StatelessWidget {
  const _ChannelTile({required this.icon, required this.name, required this.selected, required this.onTap, this.trailing});
  final IconData icon;
  final String name;
  final bool selected;
  final VoidCallback onTap;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(top: 2),
      child: Material(
        color: selected ? const Color(0xFF404249) : Colors.transparent,
        borderRadius: BorderRadius.circular(5),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(5),
          child: SizedBox(
            height: 34,
            child: Row(
              children: [
                const SizedBox(width: 8),
                Icon(icon, size: 20, color: secondaryText),
                const SizedBox(width: 7),
                Expanded(child: Text(name, overflow: TextOverflow.ellipsis, style: TextStyle(color: selected ? titleText : secondaryText, fontWeight: selected ? FontWeight.w600 : FontWeight.w400))),
                if (trailing != null) Padding(padding: const EdgeInsets.only(right: 8), child: trailing!),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _UserPanel extends ConsumerWidget {
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final app = ref.watch(appStateProvider);
    final controller = ref.read(appStateProvider.notifier);
    return Container(
      height: 58,
      color: const Color(0xFF232428),
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: Row(
        children: [
          _Avatar(user: app.self, size: 36),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(app.self.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700)),
                Text(presenceLabel(app.self.presence), style: const TextStyle(fontSize: 11, color: secondaryText)),
              ],
            ),
          ),
          IconButton(
            tooltip: app.isMicOn ? 'Tắt mic' : 'Bật mic',
            icon: Icon(app.isMicOn ? Icons.mic : Icons.mic_off, size: 18),
            onPressed: controller.toggleMic,
          ),
          IconButton(
            tooltip: app.isDeafened ? 'Nghe' : 'Tắt nghe',
            icon: Icon(app.isDeafened ? Icons.headset_off : Icons.headset, size: 18),
            onPressed: controller.toggleDeafen,
          ),
          IconButton(
            tooltip: 'Trạng thái',
            icon: const Icon(Icons.settings, size: 18),
            onPressed: () => _showPresence(context, ref),
          ),
        ],
      ),
    );
  }

  void _showPresence(BuildContext context, WidgetRef ref) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: sidebar,
      builder: (sheetContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (final presence in Presence.values)
              ListTile(
                leading: Container(width: 12, height: 12, decoration: BoxDecoration(color: presenceColor(presence), shape: BoxShape.circle)),
                title: Text(presenceLabel(presence)),
                onTap: () {
                  ref.read(appStateProvider.notifier).setPresence(presence);
                  Navigator.pop(sheetContext);
                },
              ),
          ],
        ),
      ),
    );
  }
}

class _ChatView extends ConsumerWidget {
  const _ChatView({
    required this.compact,
    required this.scaffoldKey,
    required this.controller,
  });

  final bool compact;
  final GlobalKey<ScaffoldState> scaffoldKey;
  final TextEditingController controller;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final app = ref.watch(appStateProvider);
    final channel = app.selectedChannel;

    return ColoredBox(
      color: chat,
      child: SafeArea(
        bottom: false,
        child: Column(
          children: [
            Container(
              height: 56,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              decoration: const BoxDecoration(
                border: Border(bottom: BorderSide(color: Color(0xFF232428))),
              ),
              child: Row(
                children: [
                  if (compact)
                    IconButton(
                      icon: const Icon(Icons.menu),
                      onPressed: () => scaffoldKey.currentState?.openDrawer(),
                    ),
                  const Icon(Icons.tag, color: secondaryText),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(channel.name, style: const TextStyle(fontWeight: FontWeight.w700, color: titleText)),
                        Text(channel.topic, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11, color: secondaryText)),
                      ],
                    ),
                  ),
                  if (compact)
                    IconButton(
                      icon: const Icon(Icons.people_outline),
                      onPressed: () => scaffoldKey.currentState?.openEndDrawer(),
                    ),
                ],
              ),
            ),
            Expanded(
              child: channel.messages.isEmpty
                  ? const Center(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          CircleAvatar(radius: 34, backgroundColor: accent, child: Icon(Icons.tag, size: 38)),
                          SizedBox(height: 14),
                          Text('Bắt đầu kênh mới', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: titleText)),
                          SizedBox(height: 4),
                          Text('Đây là phần đầu của cuộc trò chuyện.', style: TextStyle(color: secondaryText)),
                        ],
                      ),
                    )
                  : ListView.builder(
                      padding: const EdgeInsets.fromLTRB(12, 12, 12, 8),
                      itemCount: channel.messages.length,
                      itemBuilder: (context, index) {
                        final message = channel.messages[index];
                        return _MessageTile(message: message, compact: compact);
                      },
                    ),
            ),
            if (app.replyingTo != null)
              Container(
                margin: const EdgeInsets.fromLTRB(12, 0, 12, 4),
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                decoration: const BoxDecoration(
                  color: sidebar,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(8)),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        'Đang trả lời ${app.replyingTo!.author.name}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 12, color: secondaryText),
                      ),
                    ),
                    IconButton(
                      visualDensity: VisualDensity.compact,
                      icon: const Icon(Icons.close, size: 16),
                      onPressed: () => ref.read(appStateProvider.notifier).clearReply(),
                    ),
                  ],
                ),
              ),
            _Composer(
              controller: controller,
              hint: 'Nhắn tin vào #${channel.name}',
              onSend: (text) => ref.read(appStateProvider.notifier).sendMessage(text),
            ),
          ],
        ),
      ),
    );
  }
}

class _DmView extends ConsumerWidget {
  const _DmView({required this.compact, required this.scaffoldKey, required this.controller});
  final bool compact;
  final GlobalKey<ScaffoldState> scaffoldKey;
  final TextEditingController controller;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final app = ref.watch(appStateProvider);
    final appController = ref.read(appStateProvider.notifier);
    final friend = app.selectedFriend;
    final messages = friend == null ? const <ChatMessage>[] : (app.dmMessages[friend.id] ?? const <ChatMessage>[]);
    return ColoredBox(
      color: chat,
      child: SafeArea(
        bottom: false,
        child: Column(
          children: [
            Container(
              height: 56,
              padding: const EdgeInsets.symmetric(horizontal: 10),
              decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Color(0xFF232428)))),
              child: Row(
                children: [
                  if (compact)
                    IconButton(icon: const Icon(Icons.menu), onPressed: () => scaffoldKey.currentState?.openDrawer()),
                  Expanded(
                    child: friend == null
                        ? const Text('Tin nhắn trực tiếp', style: TextStyle(fontWeight: FontWeight.w700, color: titleText))
                        : Row(
                            children: [
                              _Avatar(user: friend, size: 32),
                              const SizedBox(width: 8),
                              Text(friend.name, style: const TextStyle(fontWeight: FontWeight.w700, color: titleText)),
                            ],
                          ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: friend == null
                  ? ListView(
                      padding: const EdgeInsets.all(12),
                      children: [
                        const Text('Bạn bè', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: secondaryText)),
                        for (final item in app.friends)
                          ListTile(
                            contentPadding: const EdgeInsets.symmetric(horizontal: 8),
                            leading: _Avatar(user: item, size: 42),
                            title: Text(item.name, style: const TextStyle(fontWeight: FontWeight.w600)),
                            subtitle: Text(presenceLabel(item.presence), style: const TextStyle(color: secondaryText, fontSize: 12)),
                            onTap: () => appController.openDm(item.id),
                          ),
                      ],
                    )
                  : ListView.builder(
                      padding: const EdgeInsets.all(12),
                      itemCount: messages.length,
                      itemBuilder: (context, index) => _MessageTile(message: messages[index], compact: compact),
                    ),
            ),
            if (friend != null)
              _Composer(
                controller: controller,
                hint: 'Nhắn tin cho ${friend.name}',
                onSend: (text) => appController.sendMessage(text),
              ),
          ],
        ),
      ),
    );
  }
}

class _Composer extends StatelessWidget {
  const _Composer({required this.controller, required this.hint, required this.onSend});
  final TextEditingController controller;
  final String hint;
  final ValueChanged<String> onSend;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 4, 12, 12),
      child: Container(
        constraints: const BoxConstraints(minHeight: 44),
        decoration: BoxDecoration(color: input, borderRadius: BorderRadius.circular(22)),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            IconButton(
              tooltip: 'Đính kèm',
              icon: const Icon(Icons.add_circle, color: secondaryText),
              onPressed: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Chọn ảnh/tệp (chế độ mock)'), duration: Duration(seconds: 2)),
                );
              },
            ),
            Expanded(
              child: TextField(
                controller: controller,
                minLines: 1,
                maxLines: 4,
                textInputAction: TextInputAction.send,
                onSubmitted: (text) {
                  onSend(text);
                  controller.clear();
                },
                decoration: InputDecoration(
                  hintText: hint,
                  hintStyle: const TextStyle(color: secondaryText),
                  border: InputBorder.none,
                  contentPadding: const EdgeInsets.symmetric(vertical: 12),
                ),
              ),
            ),
            IconButton(
              tooltip: 'Gửi',
              icon: const Icon(Icons.send, color: accent),
              onPressed: () {
                onSend(controller.text);
                controller.clear();
              },
            ),
          ],
        ),
      ),
    );
  }
}

class _MessageTile extends ConsumerWidget {
  const _MessageTile({required this.message, required this.compact});
  final ChatMessage message;
  final bool compact;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final app = ref.watch(appStateProvider);
    final hour = '${message.sentAt.hour.toString().padLeft(2, '0')}:${message.sentAt.minute.toString().padLeft(2, '0')}';
    return GestureDetector(
      onLongPress: () => _showMessageMenu(context, ref),
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _Avatar(user: message.author, size: 40),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (message.replyTo != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 4),
                      child: Text(
                        '↪ ${message.replyTo!.author.name}: ${message.replyTo!.text}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 12, color: secondaryText),
                      ),
                    ),
                  Row(
                    children: [
                      Flexible(
                        child: Text(message.author.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontWeight: FontWeight.w700, color: message.author.color)),
                      ),
                      const SizedBox(width: 8),
                      Text(hour, style: const TextStyle(fontSize: 11, color: secondaryText)),
                    ],
                  ),
                  const SizedBox(height: 3),
                  _RichText(text: message.text),
                  if (message.reactions.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 6),
                      child: Wrap(
                        spacing: 5,
                        children: [
                          for (final reaction in message.reactions.entries)
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                              decoration: BoxDecoration(
                                color: const Color(0xFF404249),
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(color: accent.withValues(alpha: .35)),
                              ),
                              child: Text('${reaction.key} ${reaction.value}', style: const TextStyle(fontSize: 12)),
                            ),
                        ],
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _showMessageMenu(BuildContext context, WidgetRef ref) {
    final app = ref.read(appStateProvider);
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: sidebar,
      builder: (sheetContext) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.reply),
              title: const Text('Trả lời'),
              onTap: () {
                ref.read(appStateProvider.notifier).setReply(message);
                Navigator.pop(sheetContext);
              },
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                children: [
                  for (final emoji in const ['👍', '❤️', '🔥', '😂'])
                    IconButton(
                      icon: Text(emoji, style: const TextStyle(fontSize: 22)),
                      onPressed: () {
                        ref.read(appStateProvider.notifier).addReaction(message, emoji);
                        Navigator.pop(sheetContext);
                      },
                    ),
                ],
              ),
            ),
            ListTile(
              leading: const Icon(Icons.copy),
              title: const Text('Sao chép'),
              onTap: () {
                Clipboard.setData(ClipboardData(text: message.text));
                Navigator.pop(sheetContext);
              },
            ),
            if (message.author.id == app.self.id)
              ListTile(
                leading: const Icon(Icons.delete_outline, color: Color(0xFFDA373C)),
                title: const Text('Xóa tin nhắn'),
                onTap: () {
                  ref.read(appStateProvider.notifier).deleteMessage(message);
                  Navigator.pop(sheetContext);
                },
              ),
          ],
        ),
      ),
    );
  }
}

class _RichText extends StatelessWidget {
  const _RichText({required this.text});
  final String text;

  @override
  Widget build(BuildContext context) {
    final spans = <InlineSpan>[];
    final pattern = RegExp(r'(@[\w]+|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)');
    var start = 0;
    for (final match in pattern.allMatches(text)) {
      if (match.start > start) spans.add(TextSpan(text: text.substring(start, match.start)));
      var value = match.group(0)!;
      if (value.startsWith('@')) {
        spans.add(TextSpan(text: value, style: const TextStyle(color: Color(0xFFCDD6FF), backgroundColor: Color(0x66444BD8))));
      } else if (value.startsWith('**') && value.endsWith('**')) {
        value = value.substring(2, value.length - 2);
        spans.add(TextSpan(text: value, style: const TextStyle(fontWeight: FontWeight.w800)));
      } else if (value.startsWith('*') && value.endsWith('*')) {
        value = value.substring(1, value.length - 1);
        spans.add(TextSpan(text: value, style: const TextStyle(fontStyle: FontStyle.italic)));
      } else if (value.startsWith('`') && value.endsWith('`')) {
        value = value.substring(1, value.length - 1);
        spans.add(TextSpan(text: value, style: const TextStyle(fontFamily: 'monospace', backgroundColor: Color(0xFF202225))));
      }
      start = match.end;
    }
    if (start < text.length) spans.add(TextSpan(text: text.substring(start)));
    return RichText(text: TextSpan(style: const TextStyle(color: primaryText, height: 1.35, fontSize: 14), children: spans));
  }
}

class _MemberDrawer extends ConsumerWidget {
  const _MemberDrawer({required this.app});
  final AppState app;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final online = app.members.where((member) => member.presence != Presence.invisible).toList();
    final offline = app.members.where((member) => member.presence == Presence.invisible).toList();
    return ColoredBox(
      color: sidebar,
      child: SafeArea(
        top: false,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(10, 14, 10, 10),
          children: [
            for (final role in MemberRole.values) ...[
              _MemberRoleSection(role: role, members: online.where((member) => member.role == role).toList()),
            ],
            if (offline.isNotEmpty)
              _MemberRoleSection(roleLabelText: 'Ngoại tuyến', members: offline),
          ],
        ),
      ),
    );
  }
}

class _MemberRoleSection extends StatelessWidget {
  const _MemberRoleSection({this.role, this.roleLabelText, required this.members});
  final MemberRole? role;
  final String? roleLabelText;
  final List<ChatUser> members;

  @override
  Widget build(BuildContext context) {
    if (members.isEmpty) return const SizedBox.shrink();
    final title = roleLabelText ?? roleLabel(role!);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(8, 8, 8, 4),
          child: Text(title.toUpperCase(), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: secondaryText)),
        ),
        for (final member in members)
          Container(
            height: 44,
            margin: const EdgeInsets.only(bottom: 2),
            padding: const EdgeInsets.symmetric(horizontal: 6),
            decoration: BoxDecoration(borderRadius: BorderRadius.circular(5)),
            child: Row(
              children: [
                _Avatar(user: member, size: 34),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    member.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: member.presence == Presence.invisible ? secondaryText : member.color,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

class _Avatar extends StatelessWidget {
  const _Avatar({required this.user, required this.size});
  final ChatUser user;
  final double size;

  @override
  Widget build(BuildContext context) {
    return Stack(
      clipBehavior: Clip.none,
      children: [
        AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          width: size,
          height: size,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: user.color,
            shape: BoxShape.circle,
            border: user.isSpeaking ? Border.all(color: const Color(0xFF23A55A), width: 3) : null,
            boxShadow: user.isSpeaking ? const [BoxShadow(color: Color(0x6623A55A), blurRadius: 8, spreadRadius: 2)] : null,
          ),
          child: Text(
            user.name.isEmpty ? '?' : user.name[0].toUpperCase(),
            style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: size * .38),
          ),
        ),
        Positioned(
          right: -1,
          bottom: -1,
          child: Container(
            width: size * .28,
            height: size * .28,
            decoration: BoxDecoration(
              color: presenceColor(user.presence),
              shape: BoxShape.circle,
              border: Border.all(color: sidebar, width: 2),
            ),
          ),
        ),
      ],
    );
  }
}

class _VoiceBottomSheet extends ConsumerWidget {
  const _VoiceBottomSheet();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final app = ref.watch(appStateProvider);
    String channelName = 'Phòng thoại';
    List<ChatUser> members = const [];
    for (final server in app.servers) {
      for (final channel in server.channels) {
        if (channel.id == app.connectedVoiceChannelId) {
          channelName = channel.name;
          members = [...channel.voiceMembers, app.self.copyWith(isSpeaking: app.isMicOn)];
        }
      }
    }

    return Container(
      margin: const EdgeInsets.fromLTRB(8, 0, 8, 8),
      decoration: const BoxDecoration(
        color: sidebar,
        borderRadius: BorderRadius.all(Radius.circular(16)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 14),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(width: 40, height: 4, margin: const EdgeInsets.only(bottom: 12), decoration: BoxDecoration(color: secondaryText, borderRadius: BorderRadius.circular(2))),
              Row(
                children: [
                  const Icon(Icons.volume_up, color: Color(0xFF23A55A)),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('Đang kết nối', style: TextStyle(fontSize: 12, color: Color(0xFF23A55A), fontWeight: FontWeight.w700)),
                        Text(channelName, style: const TextStyle(fontWeight: FontWeight.w700, color: titleText)),
                      ],
                    ),
                  ),
                  Text('${members.length} người', style: const TextStyle(color: secondaryText, fontSize: 12)),
                ],
              ),
              const SizedBox(height: 14),
              SizedBox(
                height: 72,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: [
                    for (final member in members)
                      Padding(
                        padding: const EdgeInsets.only(right: 14),
                        child: Column(
                          children: [
                            _Avatar(user: member, size: 48),
                            const SizedBox(height: 5),
                            SizedBox(width: 64, child: Text(member.name, maxLines: 1, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center, style: const TextStyle(fontSize: 11))),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  _VoiceButton(
                    icon: app.isMicOn ? Icons.mic : Icons.mic_off,
                    active: app.isMicOn,
                    onTap: ref.read(appStateProvider.notifier).toggleMic,
                  ),
                  const SizedBox(width: 12),
                  _VoiceButton(
                    icon: app.isDeafened ? Icons.headset_off : Icons.headset,
                    active: !app.isDeafened,
                    onTap: ref.read(appStateProvider.notifier).toggleDeafen,
                  ),
                  const SizedBox(width: 12),
                  _VoiceButton(
                    icon: Icons.call_end,
                    active: false,
                    danger: true,
                    onTap: () {
                      ref.read(appStateProvider.notifier).leaveVoice();
                      Navigator.pop(context);
                    },
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _VoiceButton extends StatelessWidget {
  const _VoiceButton({
    required this.icon,
    required this.active,
    required this.onTap,
    this.danger = false,
  });
  final IconData icon;
  final bool active;
  final VoidCallback onTap;
  final bool danger;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(24),
      child: Container(
        width: 48,
        height: 48,
        decoration: BoxDecoration(
          color: danger ? const Color(0xFFDA373C) : (active ? const Color(0xFF4E5058) : const Color(0xFF232428)),
          shape: BoxShape.circle,
        ),
        child: Icon(icon, color: Colors.white),
      ),
    );
  }
}
