import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { prisma } from './db.js';
import { verifyAccessToken } from './auth.js';
import { router, ioRef } from './routes.js';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173', credentials: true },
  maxHttpBufferSize: 1e6,
});
ioRef.current = io;

app.disable('x-powered-by');
app.use(cors({
  origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'pulsecord-api' }));
app.use('/api', router);
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof Error && error.name === 'ZodError') {
    res.status(400).json({ error: 'Invalid request data.' });
    return;
  }
  if (error instanceof Error && 'code' in error && error.code === 'P2002') {
    res.status(409).json({ error: 'That email or username is already in use.' });
    return;
  }
  const status = error instanceof Error && 'statusCode' in error ? Number(error.statusCode) : 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ error: status >= 500 ? 'Unexpected server error.' : (error as Error).message });
});

io.use((socket, next) => {
  const token: unknown = socket.handshake.auth.token;
  if (typeof token !== 'string') {
    next(new Error('Authentication required.'));
    return;
  }
  try {
    socket.data.userId = verifyAccessToken(token);
    next();
  } catch {
    next(new Error('Invalid access token.'));
  }
});

io.on('connection', (socket) => {
  socket.on('channel:join', async (channelId: unknown, callback?: (result: { ok: boolean }) => void) => {
    if (typeof channelId !== 'string' || channelId.length > 100) {
      callback?.({ ok: false });
      return;
    }
    const channel = await prisma.channel.findUnique({ where: { id: channelId }, select: { serverId: true } });
    if (!channel) {
      callback?.({ ok: false });
      return;
    }
    const member = await prisma.serverMember.findUnique({
      where: { serverId_userId: { serverId: channel.serverId, userId: socket.data.userId } },
      select: { id: true },
    });
    if (!member) {
      callback?.({ ok: false });
      return;
    }
    await socket.join(`channel:${channelId}`);
    callback?.({ ok: true });
  });
  socket.on('typing:start', async (channelId: unknown) => {
    if (typeof channelId !== 'string' || channelId.length > 100) return;
    const channel = await prisma.channel.findUnique({ where: { id: channelId }, select: { serverId: true } });
    if (!channel) return;
    const member = await prisma.serverMember.findUnique({
      where: { serverId_userId: { serverId: channel.serverId, userId: socket.data.userId } },
      include: { user: { select: { id: true, displayName: true } } },
    });
    if (member && socket.rooms.has(`channel:${channelId}`)) {
      socket.to(`channel:${channelId}`).emit('typing:user', { userId: member.user.id, displayName: member.user.displayName });
    }
  });
});

const port = Number(process.env.API_PORT ?? 4000);
httpServer.listen(port, () => console.info(`PulseCord API listening on http://localhost:${port}`));

async function shutdown() {
  await new Promise<void>((resolve) => io.close(() => resolve()));
  await prisma.$disconnect();
}

process.once('SIGINT', () => void shutdown());
process.once('SIGTERM', () => void shutdown());
