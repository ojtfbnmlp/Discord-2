import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/db.js';
import { Permission } from '../src/permissions.js';

async function main() {
  const demoPassword = process.env.PULSECORD_DEMO_PASSWORD;
  if (!demoPassword || demoPassword.length < 12) {
    throw new Error('PULSECORD_DEMO_PASSWORD must contain at least 12 characters.');
  }
  const passwordHash = await bcrypt.hash(demoPassword, 12);
  const user = await prisma.user.upsert({
    where: { email: 'demo@pulsecord.local' },
    update: {},
    create: {
      email: 'demo@pulsecord.local',
      username: 'pulsecord_demo',
      displayName: 'PulseCord Demo',
      passwordHash,
      settings: { create: {} },
    },
  });
  await prisma.server.upsert({
    where: { id: 'pulsecord-demo-server' },
    update: {},
    create: {
      id: 'pulsecord-demo-server',
      ownerId: user.id,
      name: 'Cộng đồng học tập',
      description: 'Không gian học tập và kết nối.',
      members: { create: { userId: user.id } },
      roles: { create: [
        { name: '@everyone', isDefault: true, permissions: Permission.VIEW_CHANNEL | Permission.SEND_MESSAGES | Permission.CONNECT },
        { name: 'Owner', color: '#f0b232', position: 100, permissions: Permission.ADMINISTRATOR },
      ] },
      categories: { create: [
        { name: 'KÊNH VĂN BẢN', position: 0, channels: { create: [
          { serverId: 'pulsecord-demo-server', name: 'chung', topic: 'Nơi mọi người cùng trò chuyện', type: 'TEXT' },
          { serverId: 'pulsecord-demo-server', name: 'hoi-dap', topic: 'Cùng nhau tìm câu trả lời', type: 'TEXT' },
          { serverId: 'pulsecord-demo-server', name: 'thong-bao', topic: 'Tin tức cộng đồng', type: 'ANNOUNCEMENT' },
        ] } },
        { name: 'KÊNH THOẠI', position: 1, channels: { create: [
          { serverId: 'pulsecord-demo-server', name: 'Phòng Voice #1', type: 'VOICE' },
          { serverId: 'pulsecord-demo-server', name: 'Nghe nhạc & Chill', type: 'VOICE' },
        ] } },
      ] },
    },
  });
  console.info('Seeded demo account: demo@pulsecord.local');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => prisma.$disconnect());
