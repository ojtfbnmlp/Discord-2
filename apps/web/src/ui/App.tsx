import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity, Bell, Check, ChevronDown, ChevronRight, CircleHelp, Compass, Copy, Hash,
  Headphones, Heart, Inbox, Link2, Menu, MessageCircle, Mic, MicOff, MoreHorizontal,
  Plus, Search, Send, Settings, Smile, Sparkles, Sticker, Tag, Users, Volume2,
  VolumeX, X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { apiRequest } from '../api';
import { usePulseStore } from '../store';
import type { Channel, ChannelKind, Message, Presence, Role, User } from '../types';

const presenceLabels: Record<Presence, string> = {
  online: 'Trực tuyến',
  idle: 'Nhàn rỗi',
  dnd: 'Không làm phiền',
  invisible: 'Ẩn',
};
const roles: Role[] = ['admin', 'moderator', 'member'];
const roleLabels: Record<Role, string> = { admin: 'Quản trị viên', moderator: 'Điều hành viên', member: 'Thành viên' };

function Avatar({ user, size = 38 }: { user: User; size?: number }) {
  return (
    <span className="avatar-wrap" style={{ width: size, height: size }}>
      <span className="avatar" style={{ backgroundColor: user.color, width: size, height: size, fontSize: Math.max(12, size * .39) }}>
        {user.name.slice(0, 1).toUpperCase()}
      </span>
      <i className={`presence-dot ${user.presence}`} />
    </span>
  );
}

function RichMessage({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|@[\wÀ-ỹ]+)/g);
  return (
    <span className="message-content">
      {parts.map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
        if (part.startsWith('*') && part.endsWith('*')) return <em key={index}>{part.slice(1, -1)}</em>;
        if (part.startsWith('`') && part.endsWith('`')) return <code key={index}>{part.slice(1, -1)}</code>;
        if (part.startsWith('@')) return <span className="mention" key={index}>{part}</span>;
        return <span key={index}>{part}</span>;
      })}
    </span>
  );
}

export function App() {
  const [leftOpen, setLeftOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [modal, setModal] = useState<'server' | 'channel' | 'search' | 'auth' | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<Message | null>(null);
  const [toast, setToast] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [token, setToken] = useState<string | undefined>(() => localStorage.getItem('pulsecord-token') ?? undefined);
  const [apiOnline, setApiOnline] = useState(false);
  const self = usePulseStore((state) => state.self);
  const servers = usePulseStore((state) => state.servers);
  const selectedServerId = usePulseStore((state) => state.selectedServerId);
  const selectedChannelId = usePulseStore((state) => state.selectedChannelId);
  const panel = usePulseStore((state) => state.panel);
  const connectedVoiceId = usePulseStore((state) => state.connectedVoiceId);
  const isMicOn = usePulseStore((state) => state.isMicOn);
  const isDeafened = usePulseStore((state) => state.isDeafened);
  const users = usePulseStore((state) => state.users);
  const setServer = usePulseStore((state) => state.setServer);
  const setChannel = usePulseStore((state) => state.setChannel);
  const openDm = usePulseStore((state) => state.openDm);
  const addServer = usePulseStore((state) => state.addServer);
  const addChannel = usePulseStore((state) => state.addChannel);

  const server = servers.find((item) => item.id === selectedServerId) ?? servers[0];
  const channel = server.channels.find((item) => item.id === selectedChannelId) ??
    server.channels.find((item) => item.kind === 'text') ?? server.channels[0];
  const dmFriendId = usePulseStore((state) => state.activeFriendId);
  const friend = users.find((item) => item.id === dmFriendId);
  const dmChannel = servers.flatMap((item) => item.channels).find((item) => item.id === `dm-${dmFriendId}`);
  const activeChannel = panel === 'dm' && friend ? dmChannel : channel;
  const messages = activeChannel?.messages ?? [];

  useEffect(() => {
    const checkApi = async () => {
      try {
        await fetch(`${import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api'}/health`);
        setApiOnline(true);
      } catch {
        setApiOnline(false);
      }
    };
    void checkApi();
  }, []);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setModal('search');
      }
      if (event.key === 'Escape') {
        setModal(null);
        setLeftOpen(false);
        setMembersOpen(false);
        setActiveMenu(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const onServerSelect = (id: string) => {
    setServer(id);
    setLeftOpen(false);
  };
  const onChannelSelect = (item: Channel) => {
    if (item.kind === 'voice') {
      usePulseStore.getState().joinVoice(item);
      setToast(`Đã kết nối vào ${item.name}`);
    } else {
      setChannel(item.id);
    }
    setLeftOpen(false);
  };

  return (
    <div className="app-shell">
      <aside className="server-rail">
        <button className={`server-icon dm-icon ${panel === 'dm' ? 'selected' : ''}`} onClick={() => openDm()} title="Tin nhắn trực tiếp">
          <MessageCircle size={23} />
          {panel === 'dm' && <i className="server-pill" />}
        </button>
        <div className="rail-divider" />
        <div className="server-list">
          {servers.map((item) => (
            <button key={item.id} className={`server-icon ${selectedServerId === item.id && panel === 'chat' ? 'selected' : ''}`} onClick={() => onServerSelect(item.id)} title={item.name}>
              <span>{item.icon || item.initials}</span>
              {selectedServerId === item.id && panel === 'chat' && <i className="server-pill" />}
              <i className="server-hover-pill" />
            </button>
          ))}
          <button className="server-icon add-server" title="Tạo máy chủ" onClick={() => setModal('server')}><Plus size={24} /></button>
          <button className="server-icon discover" title="Khám phá cộng đồng" onClick={() => setToast('Khám phá cộng đồng sẽ sớm khả dụng')}><Compass size={22} /></button>
        </div>
        <div className="rail-bottom">
          <button className="rail-action" title="Hộp thư đến" onClick={() => setToast('Hộp thư đến chưa có thông báo mới')}><Inbox size={20} /></button>
          <button className="rail-action" title="Trợ giúp" onClick={() => setToast('PulseCord Community · Bản xem trước')}><CircleHelp size={20} /></button>
        </div>
      </aside>

      <AnimatePresence>
        {leftOpen && <motion.button className="drawer-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setLeftOpen(false)} aria-label="Đóng menu" />}
      </AnimatePresence>
      <div className={`channel-panel ${leftOpen ? 'mobile-open' : ''}`}>
        <div className="server-header">
          <button className="server-title" onClick={() => setMenuOpen(!menuOpen)}>
            <span>{panel === 'dm' ? 'Tin nhắn trực tiếp' : server.name}</span><ChevronDown size={17} />
          </button>
          {menuOpen && panel === 'chat' && (
            <div className="server-dropdown">
              <button onClick={() => { setMenuOpen(false); setModal('channel'); }}>Tạo kênh <Plus size={15} /></button>
              <button onClick={() => { setMenuOpen(false); setToast('Mời bạn bè bằng liên kết cộng đồng'); }}>Mời mọi người <Users size={15} /></button>
              <button onClick={() => { setMenuOpen(false); setToast('Cài đặt máy chủ'); }}>Cài đặt máy chủ <Settings size={15} /></button>
            </div>
          )}
        </div>
        {panel === 'dm' ? (
          <div className="dm-list">
            <div className="dm-section-title">TIN NHẮN TRỰC TIẾP <button onClick={() => setToast('Tạo nhóm DM mới')}><Plus size={17} /></button></div>
            {usePulseStore.getState().friends.map((item) => (
              <button className={`dm-friend ${friend?.id === item.id ? 'active' : ''}`} key={item.id} onClick={() => openDm(item.id)}>
                <Avatar user={item} size={34} />
                <span className="dm-friend-copy"><strong>{item.name}</strong><small>{presenceLabels[item.presence]}</small></span>
                <button className="dm-more" onClick={(event) => { event.stopPropagation(); setToast('Tùy chọn tin nhắn'); }}><MoreHorizontal size={17} /></button>
              </button>
            ))}
            <div className="dm-empty"><MessageCircle size={24} /><span>Chọn một người bạn<br />để bắt đầu trò chuyện.</span></div>
          </div>
        ) : (
          <>
            <div className="channel-scroll">
              <Category title="KÊNH VĂN BẢN" onAdd={() => setModal('channel')}>
                {server.channels.filter((item) => item.kind === 'text').map((item) => (
                  <button className={`channel-row ${channel.id === item.id ? 'active' : ''}`} key={item.id} onClick={() => onChannelSelect(item)}>
                    <Hash size={19} /><span>{item.name}</span>
                    {item.id === channel.id && <button className="channel-add" title="Tạo kênh" onClick={(event) => { event.stopPropagation(); setModal('channel'); }}><Plus size={16} /></button>}
                  </button>
                ))}
              </Category>
              <Category title="KÊNH THOẠI" onAdd={() => { setModal('channel'); }}>
                {server.channels.filter((item) => item.kind === 'voice').map((item) => (
                  <div className={`voice-channel ${connectedVoiceId === item.id ? 'connected' : ''}`} key={item.id}>
                    <button className="channel-row" onClick={() => onChannelSelect(item)}>
                      <Volume2 size={18} /><span>{item.name}</span>
                    </button>
                    {item.voiceMembers.map((id) => {
                      const member = users.find((user) => user.id === id);
                      return member ? <div className="voice-member" key={id}><Avatar user={member} size={22} /><span>{member.name}</span></div> : null;
                    })}
                  </div>
                ))}
              </Category>
            </div>
            <div className="account-bar">
              <button className="account-user" onClick={() => setProfileOpen(!profileOpen)}><Avatar user={self} size={34} /><span><b>{self.name}</b><small>{self.username}</small></span></button>
              <button className="account-action" title="Mic" onClick={() => usePulseStore.getState().toggleMic()}>{isMicOn ? <Mic size={17} /> : <MicOff size={17} />}</button>
              <button className="account-action" title="Tắt nghe" onClick={() => usePulseStore.getState().toggleDeafen()}>{isDeafened ? <VolumeX size={17} /> : <Headphones size={17} />}</button>
              <button className="account-action" title="Cài đặt" onClick={() => setModal('auth')}><Settings size={17} /></button>
              {profileOpen && <div className="account-popover">
                <h4>TRẠNG THÁI</h4>
                {(['online', 'idle', 'dnd', 'invisible'] as Presence[]).map((presence) => <button key={presence} onClick={() => { usePulseStore.getState().setPresence(presence); setProfileOpen(false); }}><i className={`${presence}-dot`} />{presenceLabels[presence]}{self.presence === presence && <Check size={14} />}</button>)}
                <div className="account-separator" />
                <button onClick={() => { setProfileOpen(false); setModal('auth'); }}><Settings size={15} /> Tài khoản và cài đặt</button>
                {token
                  ? <button onClick={() => { localStorage.removeItem('pulsecord-token'); setToken(undefined); setProfileOpen(false); setToast('Đã đăng xuất'); }}><X size={15} /> Đăng xuất</button>
                  : <button onClick={() => { setProfileOpen(false); setModal('auth'); }}><MessageCircle size={15} /> Đăng nhập / đăng ký</button>}
              </div>}
            </div>
          </>
        )}
      </div>

      <main className="chat-pane">
        <header className="chat-header">
          <button className="mobile-menu" onClick={() => setLeftOpen(true)} aria-label="Mở danh sách kênh"><Menu size={21} /></button>
          {panel === 'dm' ? <MessageCircle size={20} className="header-muted" /> : <Hash size={21} className="header-muted" />}
          <strong>{panel === 'dm' ? (friend?.name ?? 'Bạn bè') : channel.name}</strong>
          <span className="header-separator" />
          <span className="channel-topic">{panel === 'dm' ? (friend ? presenceLabels[friend.presence] : 'Nhắn tin trực tiếp với bạn bè') : channel.topic}</span>
          <div className="header-actions">
            <button title="Thông báo" onClick={() => setToast('Thông báo kênh')}><Bell size={19} /></button>
            <button title="Thành viên" className={membersOpen ? 'on' : ''} onClick={() => setMembersOpen(!membersOpen)}><Users size={20} /></button>
            <button title="Tìm kiếm" onClick={() => setModal('search')}><Search size={20} /></button>
            <button className="mobile-members" title="Thành viên" onClick={() => setMembersOpen(!membersOpen)}><MoreHorizontal size={20} /></button>
          </div>
        </header>
        <div className="chat-content">
          {panel === 'dm' && !friend ? (
            <div className="dm-welcome">
              <div className="dm-welcome-icon"><MessageCircle size={31} /></div>
              <h1>Tin nhắn trực tiếp</h1>
              <p>Chọn một người bạn ở bên trái để bắt đầu trò chuyện.</p>
            </div>
          ) : messages.length ? (
            <div className="message-list" key={activeChannel?.id}>
              <div className="channel-intro">
                <div className="intro-icon">{panel === 'dm' ? <MessageCircle size={26} /> : <Hash size={32} />}</div>
                <h1>{panel === 'dm' ? `Bạn và ${friend?.name}` : channel.name}</h1>
                <p>{panel === 'dm' ? 'Đây là nơi bắt đầu cuộc trò chuyện riêng.' : `Chào mừng đến với #${channel.name}!`}</p>
              </div>
              {messages.map((message) => (
                <MessageRow
                  key={message.id}
                  message={message}
                  onContext={(event) => { event.preventDefault(); setActiveMenu(message); }}
                  onMenu={() => setActiveMenu(message)}
                />
              ))}
            </div>
          ) : (
            <div className="empty-channel">
              <div className="intro-icon"><Hash size={32} /></div>
              <h1>Bắt đầu kênh mới</h1>
              <p>Đây là phần đầu của <b>#{channel.name}</b>. Hãy gửi lời chào đầu tiên!</p>
            </div>
          )}
          {friend || panel === 'chat' ? <Composer channel={activeChannel ?? channel} /> : null}
        </div>
        {connectedVoiceId && <VoiceBar />}
      </main>

      <aside className={`member-panel ${membersOpen ? 'mobile-open' : ''}`}>
        <div className="member-panel-top"><span>Thành viên — {server.memberIds.length}</span><button className="mobile-close" onClick={() => setMembersOpen(false)}><X size={18} /></button></div>
        {roles.map((role) => {
          const members = server.memberIds.map((id) => users.find((user) => user.id === id)).filter((user): user is User => Boolean(user) && user!.presence !== 'invisible' && user!.role === role);
          if (!members.length) return null;
          return <div className="member-group" key={role}><h3>{roleLabels[role]} — {members.length}</h3>{members.map((user) => <button className="member-row" key={user.id} onClick={() => setToast(`${user.name} · ${presenceLabels[user.presence]}`)}><Avatar user={user} size={32} /><span>{user.name}</span>{user.id === 'minh' && <Activity size={14} className="member-activity" />}</button>)}</div>;
        })}
        <div className="member-group offline"><h3>Ngoại tuyến — 1</h3>{users.filter((user) => user.presence === 'invisible').map((user) => <button className="member-row" key={user.id}><Avatar user={user} size={32} /><span>{user.name}</span></button>)}</div>
      </aside>

      <AnimatePresence>
        {activeMenu && <MessageMenu message={activeMenu} onClose={() => setActiveMenu(null)} onToast={setToast} />}
        {modal && <Modal type={modal} onClose={() => setModal(null)} onCreateServer={(name) => { addServer(name); setModal(null); setToast(`Đã tạo máy chủ ${name}`); }} onCreateChannel={(name, kind) => { addChannel(name, kind); setModal(null); setToast(`Đã tạo kênh ${name}`); }} onLogin={async (email, password, register) => {
          try {
            const result = await apiRequest<{ accessToken: string }>(register ? '/auth/register' : '/auth/login', { method: 'POST', body: JSON.stringify(register ? { email, username: email.split('@')[0], displayName: email.split('@')[0], password } : { email, password }) });
            localStorage.setItem('pulsecord-token', result.accessToken);
            setToken(result.accessToken);
            setModal(null);
            setToast('Đăng nhập thành công');
          } catch (error) {
            setToast(error instanceof Error ? error.message : 'Không thể đăng nhập');
          }
        }} token={token} onSearch={(query) => {
          const foundServer = servers.find((item) => item.name.toLowerCase().includes(query.toLowerCase()));
          if (foundServer) setServer(foundServer.id);
          const foundChannel = servers.flatMap((item) => item.channels).find((item) => item.name.includes(query.toLowerCase()));
          if (foundChannel?.kind === 'text') setChannel(foundChannel.id);
          const foundFriend = users.find((user) => user.name.toLowerCase().includes(query.toLowerCase()));
          if (foundFriend && foundFriend.id !== self.id) openDm(foundFriend.id);
          setModal(null);
        }} />}
      </AnimatePresence>
      <AnimatePresence>{toast && <motion.div className="toast" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}><Check size={17} />{toast}</motion.div>}</AnimatePresence>
      <div className={`connection-indicator ${apiOnline ? 'connected' : ''}`} title={apiOnline ? 'Backend connected' : 'Local demo mode'}><i />{apiOnline ? 'Kết nối máy chủ' : 'Chế độ dùng thử'}</div>
    </div>
  );
}

function Category({ title, children, onAdd }: { title: string; children: React.ReactNode; onAdd: () => void }) {
  const [open, setOpen] = useState(true);
  return (
    <section className="channel-category">
      <div className="category-heading">
        <button onClick={() => setOpen(!open)}>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}{title}</button>
        <button className="category-add" onClick={onAdd} title="Tạo kênh"><Plus size={16} /></button>
      </div>
      {open && <div className="category-items">{children}</div>}
    </section>
  );
}

function MessageRow({ message, onContext, onMenu }: { message: Message; onContext: (event: React.MouseEvent) => void; onMenu: () => void }) {
  const [hovered, setHovered] = useState(false);
  const react = usePulseStore((state) => state.react);
  return (
    <motion.article
      className="message-row"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onContextMenu={onContext}
    >
      <Avatar user={message.author} size={40} />
      <div className="message-body">
        {message.replyTo && <div className="reply-preview"><span className="reply-branch" /> <span className="reply-name">{message.replyTo.author.name}</span><span className="reply-text">{message.replyTo.content}</span></div>}
        <div className="message-meta"><span className={`message-author ${message.author.role}`}>{message.author.name}</span><time>{new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(message.createdAt))}</time>{message.edited && <small>(đã chỉnh sửa)</small>}</div>
        <div className="message-text"><RichMessage text={message.content} /></div>
        {message.reactions.length > 0 && <div className="reaction-list">{message.reactions.map((reaction) => <button className={`reaction ${reaction.reacted ? 'reacted' : ''}`} key={reaction.emoji} onClick={() => react(message.id, reaction.emoji)}>{reaction.emoji}<span>{reaction.count}</span></button>)}</div>}
      </div>
      <AnimatePresence>
        {(hovered) && <motion.div className="message-actions" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}>
          {['👍', '❤️', '🔥'].map((emoji) => <button key={emoji} title={`Thả ${emoji}`} onClick={() => react(message.id, emoji)}>{emoji}</button>)}
          <button title="Thêm thao tác" onClick={onMenu}><MoreHorizontal size={17} /></button>
        </motion.div>}
      </AnimatePresence>
    </motion.article>
  );
}

function Composer({ channel }: { channel: Channel }) {
  const [value, setValue] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [attached, setAttached] = useState(false);
  const textArea = useRef<HTMLTextAreaElement>(null);
  const send = usePulseStore((state) => state.sendMessage);
  const replyTo = usePulseStore((state) => state.replyTo);
  const clearReply = usePulseStore((state) => state.clearReply);
  const onSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!value.trim() && !attached) return;
    send(attached && !value.trim() ? '📎 Đã đính kèm một tệp (bản xem trước).' : value);
    setValue('');
    setAttached(false);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      onSubmit();
    }
  };
  return (
    <div className="composer-wrap">
      {replyTo && <div className="replying-bar"><span>Đang trả lời <b>{replyTo.author.name}</b></span><button onClick={clearReply}><X size={15} /></button></div>}
      {attached && <div className="attachment-chip"><Link2 size={14} /> Tệp đã đính kèm <button onClick={() => setAttached(false)}><X size={14} /></button></div>}
      <form className="composer" onSubmit={onSubmit}>
        <button type="button" className="composer-plus" title="Đính kèm tệp" onClick={() => setAttached(true)}><Plus size={21} /></button>
        <textarea
          ref={textArea}
          rows={1}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={channel.kind === 'text' ? `Nhắn tin vào #${channel.name}` : 'Nhắn tin'}
          aria-label="Nội dung tin nhắn"
        />
        <button type="button" title="Quà tặng (sắp ra mắt)" onClick={() => window.alert('Quà tặng sẽ có trong bản sau.')}><Tag size={19} /></button>
        <button type="button" title="GIF" onClick={() => window.alert('Bộ chọn GIF đang được phát triển.')}><Sticker size={19} /></button>
        <div className="emoji-holder">
          <button type="button" title="Emoji" onClick={() => setShowEmoji(!showEmoji)}><Smile size={19} /></button>
          {showEmoji && <div className="emoji-popover">{['😀', '😂', '🥰', '🔥', '👍', '❤️', '🎉', '👀'].map((emoji) => <button type="button" key={emoji} onClick={() => { setValue((old) => old + emoji); setShowEmoji(false); textArea.current?.focus(); }}>{emoji}</button>)}</div>}
        </div>
        <button type="submit" className="send-button" title="Gửi tin nhắn"><Send size={18} /></button>
      </form>
      <div className="composer-hint">Enter để gửi · Shift + Enter để xuống dòng</div>
    </div>
  );
}

function MessageMenu({ message, onClose, onToast }: { message: Message; onClose: () => void; onToast: (text: string) => void }) {
  const reply = usePulseStore((state) => state.reply);
  const react = usePulseStore((state) => state.react);
  const remove = usePulseStore((state) => state.deleteMessage);
  const self = usePulseStore((state) => state.self);
  const action = (callback: () => void) => { callback(); onClose(); };
  return (
    <motion.div className="context-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="context-menu" initial={{ opacity: 0, scale: .96, y: 5 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: .97 }} onClick={(event) => event.stopPropagation()}>
        <div className="context-reactions">{['👍', '❤️', '🔥', '😂', '🎉'].map((emoji) => <button key={emoji} onClick={() => action(() => react(message.id, emoji))}>{emoji}</button>)}</div>
        <button onClick={() => action(() => reply(message))}>↩️ <span>Trả lời</span></button>
        <button onClick={() => action(() => { void navigator.clipboard.writeText(message.content); onToast('Đã sao chép tin nhắn'); })}><Copy size={16} /><span>Sao chép nội dung</span></button>
        <button onClick={() => action(() => onToast('Đã lưu tin nhắn'))}><Heart size={16} /><span>Lưu tin nhắn</span></button>
        {message.author.id === self.id && <button className="danger-item" onClick={() => action(() => { remove(message.id); onToast('Đã xóa tin nhắn'); })}><X size={16} /><span>Xóa tin nhắn</span></button>}
      </motion.div>
    </motion.div>
  );
}

function VoiceBar() {
  const state = usePulseStore();
  const channel = state.servers.flatMap((server) => server.channels).find((item) => item.id === state.connectedVoiceId);
  return (
    <motion.div className="voice-bar" initial={{ y: 32, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 32, opacity: 0 }}>
      <div className="voice-state"><span className="voice-wave"><Activity size={16} /></span><span><b>Đang kết nối</b><small>{channel?.name ?? 'Phòng thoại'}</small></span></div>
      <div className="voice-members">{(channel?.voiceMembers ?? []).map((id) => {
        const user = state.users.find((item) => item.id === id);
        return user ? <Avatar key={id} user={user} size={30} /> : null;
      })}<Avatar user={{ ...state.self, speaking: state.isMicOn }} size={30} /></div>
      <button title={state.isMicOn ? 'Tắt mic' : 'Bật mic'} onClick={state.toggleMic}>{state.isMicOn ? <Mic size={17} /> : <MicOff size={17} />}</button>
      <button title={state.isDeafened ? 'Bật tai nghe' : 'Tắt tai nghe'} onClick={state.toggleDeafen}>{state.isDeafened ? <VolumeX size={17} /> : <Headphones size={17} />}</button>
      <button className="leave-voice" title="Rời phòng" onClick={state.leaveVoice}><X size={17} /></button>
    </motion.div>
  );
}

function Modal({
  type, onClose, onCreateServer, onCreateChannel, onLogin, token, onSearch,
}: {
  type: 'server' | 'channel' | 'search' | 'auth';
  onClose: () => void;
  onCreateServer: (name: string) => void;
  onCreateChannel: (name: string, kind: ChannelKind) => void;
  onLogin: (email: string, password: string, register: boolean) => Promise<void>;
  token?: string;
  onSearch: (query: string) => void;
}) {
  const [name, setName] = useState('');
  const [kind, setKind] = useState<ChannelKind>('text');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [register, setRegister] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);
  const title = type === 'server' ? 'Tạo máy chủ' : type === 'channel' ? 'Tạo kênh' : type === 'search' ? 'Đi nhanh đến…' : 'Đăng nhập PulseCord';
  return (
    <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className={`modal-card ${type === 'search' ? 'search-modal' : ''}`} initial={{ opacity: 0, scale: .94, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: .96, y: 5 }} onClick={(event) => event.stopPropagation()}>
        <button className="modal-close" onClick={onClose}><X size={19} /></button>
        <div className="modal-mark"><Sparkles size={21} /></div>
        <h2>{title}</h2>
        {type === 'server' && <>
          <p>Máy chủ là nơi cộng đồng của bạn gặp gỡ và trò chuyện.</p>
          <label>TÊN MÁY CHỦ</label><input ref={inputRef} value={name} onChange={(event) => setName(event.target.value)} placeholder="Ví dụ: Câu lạc bộ sáng tạo" maxLength={70} onKeyDown={(event) => event.key === 'Enter' && name.trim() && onCreateServer(name.trim())} />
          <button className="primary-button modal-submit" disabled={!name.trim()} onClick={() => onCreateServer(name.trim())}>Tạo máy chủ</button>
        </>}
        {type === 'channel' && <>
          <p>Tạo một không gian mới cho cộng đồng này.</p>
          <div className="channel-type-pick"><button className={kind === 'text' ? 'chosen' : ''} onClick={() => setKind('text')}><Hash size={18} /> Văn bản</button><button className={kind === 'voice' ? 'chosen' : ''} onClick={() => setKind('voice')}><Volume2 size={18} /> Thoại</button></div>
          <label>TÊN KÊNH</label><input ref={inputRef} value={name} onChange={(event) => setName(event.target.value.toLowerCase().replace(/\s+/g, '-'))} placeholder="ví-dụ" maxLength={70} onKeyDown={(event) => event.key === 'Enter' && name.trim() && onCreateChannel(name.trim(), kind)} />
          <button className="primary-button modal-submit" disabled={!name.trim()} onClick={() => onCreateChannel(name.trim(), kind)}>Tạo kênh</button>
        </>}
        {type === 'search' && <>
          <div className="search-field"><Search size={19} /><input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Máy chủ, kênh hoặc bạn bè" onKeyDown={(event) => event.key === 'Enter' && query.trim() && onSearch(query.trim())} /></div>
          <p className="search-hint">Nhấn Enter để mở kết quả phù hợp · Esc để đóng</p>
          <div className="search-shortcuts"><span>Máy chủ</span><span>Kênh</span><span>Bạn bè</span><kbd>Ctrl K</kbd></div>
        </>}
        {type === 'auth' && (token ? <div className="auth-local"><Check size={24} /><p>Bạn đang dùng bản demo cục bộ. API đăng nhập có thể bật khi chạy backend.</p></div> : <>
          <p>{register ? 'Tạo tài khoản mới để tham gia cộng đồng.' : 'Đăng nhập để đồng bộ tin nhắn của bạn.'}</p>
          <label>EMAIL</label><input ref={inputRef} type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="ban@example.com" autoComplete="email" />
          <label>MẬT KHẨU</label><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Ít nhất 8 ký tự" autoComplete={register ? 'new-password' : 'current-password'} />
          <button className="primary-button modal-submit" disabled={!email || password.length < 8} onClick={() => void onLogin(email, password, register)}>{register ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
          <button className="auth-switch" onClick={() => setRegister(!register)}>{register ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'}</button>
        </>)}
      </motion.div>
    </motion.div>
  );
}
