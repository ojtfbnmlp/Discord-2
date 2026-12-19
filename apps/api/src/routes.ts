import { Router, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from './db.js';
import { createAccessToken, requireAuth } from './auth.js';
import { authRateLimit, messageRateLimit } from './rate-limit.js';
import { Permission, assertPermission, hasPermission } from './permissions.js';

export const router = Router();
export const ioRef: { current: import('socket.io').Server | null } = { current: null };

function routeParam(value: string | string[] | undefined, res: Response): string | undefined {
  if (typeof value === 'string') return value;
  res.status(400).json({ error: 'Invalid route parameter.' });
  return undefined;
}

const authLimiter = rateLimit({
  ...authRateLimit,
  handler: (_req, res) => res.status(429).json({ error: 'Too many authentication attempts. Try again later.' }),
});
const messagesLimiter = rateLimit({
  ...messageRateLimit,
  handler: (_req, res) => res.status(429).json({ error: 'You are sending messages too quickly.' }),
});

const registerSchema = z.object({
  email: z.email().max(254),
  username: z.string().min(2).max(32).regex(/^[a-zA-Z0-9_.]+$/),
  displayName: z.string().min(1).max(32),
  password: z.string().min(8).max(128),
});
const loginSchema = z.object({ email: z.email(), password: z.string().min(1).max(128) });
const createServerSchema = z.object({ name: z.string().trim().min(2).max(70), description: z.string().max(500).optional() });
const createChannelSchema = z.object({
  name: z.string().trim().min(1).max(80).regex(/^[\p{L}\p{N}_-]+$/u),
  type: z.enum(['TEXT', 'VOICE', 'STAGE', 'ANNOUNCEMENT', 'FORUM', 'MEDIA']).default('TEXT'),
  topic: z.string().max(1024).optional(),
});
const createMessageSchema = z.object({ content: z.string().trim().min(1).max(2000), replyToId: z.string().optional() });

router.post('/auth/register', authLimiter, async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        username: input.username.toLowerCase(),
        displayName: input.displayName,
        passwordHash,
        settings: { create: {} },
      },
      select: { id: true, email: true, username: true, displayName: true },
    });
    res.status(201).json({ user, accessToken: createAccessToken(user.id) });
  } catch (error) {
    next(error);
  }
});

router.post('/auth/login', authLimiter, async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      res.status(401).json({ error: 'Email or password is incorrect.' });
      return;
    }
    res.json({
      user: { id: user.id, email: user.email, username: user.username, displayName: user.displayName },
      accessToken: createAccessToken(user.id),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/auth/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { id: true, email: true, username: true, displayName: true, avatarUrl: true, status: true, bio: true },
    });
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user });
  } catch (error) {
    next(error);
  }
});

router.get('/servers', requireAuth, async (req, res, next) => {
  try {
    const servers = await prisma.server.findMany({
      where: { members: { some: { userId: req.userId } } },
      include: {
        channels: { orderBy: { position: 'asc' }, select: { id: true, name: true, topic: true, type: true, position: true, categoryId: true } },
        members: { select: { userId: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    res.json({ servers });
  } catch (error) {
    next(error);
  }
});

router.post('/servers', requireAuth, async (req, res, next) => {
  try {
    const input = createServerSchema.parse(req.body);
    const server = await prisma.$transaction(async (transaction) => {
      const created = await transaction.server.create({
        data: {
          ownerId: req.userId!,
          name: input.name,
          description: input.description,
          roles: {
            create: [
              { name: '@everyone', isDefault: true, permissions: Permission.VIEW_CHANNEL | Permission.SEND_MESSAGES | Permission.CONNECT },
              { name: 'Owner', color: '#f0b232', position: 100, permissions: Permission.ADMINISTRATOR },
            ],
          },
          categories: {
            create: [
              { name: 'KÊNH VĂN BẢN', position: 0 },
              { name: 'KÊNH THOẠI', position: 1 },
            ],
          },
        },
      });
      const categories = await transaction.channelCategory.findMany({
        where: { serverId: created.id },
        select: { id: true, name: true },
      });
      const textCategory = categories.find((category) => category.name === 'KÊNH VĂN BẢN');
      const voiceCategory = categories.find((category) => category.name === 'KÊNH THOẠI');
      if (!textCategory || !voiceCategory) throw new Error('Failed to create default channel categories.');
      await transaction.channel.createMany({
        data: [
          { serverId: created.id, categoryId: textCategory.id, name: 'chung', topic: 'Nơi mọi người cùng trò chuyện', type: 'TEXT', position: 0 },
          { serverId: created.id, categoryId: voiceCategory.id, name: 'Phòng thoại', topic: 'Trò chuyện thoại', type: 'VOICE', position: 0 },
        ],
      });
      const ownerRole = await transaction.role.findUniqueOrThrow({
        where: { serverId_name: { serverId: created.id, name: 'Owner' } },
      });
      await transaction.serverMember.create({
        data: { serverId: created.id, userId: req.userId!, roles: { create: { roleId: ownerRole.id } } },
      });
      return transaction.server.findUniqueOrThrow({
        where: { id: created.id },
        include: { channels: { orderBy: { position: 'asc' } } },
      });
    });
    res.status(201).json({ server });
  } catch (error) {
    next(error);
  }
});

router.get('/servers/:serverId/members', requireAuth, async (req, res, next) => {
  try {
    const serverId = routeParam(req.params.serverId, res);
    if (!serverId) return;
    const member = await prisma.serverMember.findUnique({
      where: { serverId_userId: { serverId, userId: req.userId! } },
    });
    if (!member) {
      res.status(404).json({ error: 'Server not found.' });
      return;
    }
    const members = await prisma.serverMember.findMany({
      where: { serverId },
      include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true, status: true } }, roles: { include: { role: true } } },
      orderBy: { joinedAt: 'asc' },
    });
    res.json({ members });
  } catch (error) {
    next(error);
  }
});

router.post('/servers/:serverId/channels', requireAuth, async (req, res, next) => {
  try {
    const serverId = routeParam(req.params.serverId, res);
    if (!serverId) return;
    const input = createChannelSchema.parse(req.body);
    const membership = await prisma.serverMember.findUnique({
      where: { serverId_userId: { serverId, userId: req.userId! } },
      include: { roles: { include: { role: true } } },
    });
    if (!membership) {
      res.status(404).json({ error: 'Server not found.' });
      return;
    }
    const permissions = membership.roles.reduce((value, item) => value | item.role.permissions, 0n);
    assertPermission(permissions, Permission.MANAGE_CHANNELS);
    const channel = await prisma.channel.create({
      data: { serverId, name: input.name, type: input.type, topic: input.topic },
    });
    res.status(201).json({ channel });
  } catch (error) {
    next(error);
  }
});

router.get('/channels/:channelId/messages', requireAuth, async (req, res, next) => {
  try {
    const channelId = routeParam(req.params.channelId, res);
    if (!channelId) return;
    const channel = await prisma.channel.findUnique({
      where: { id: channelId },
      include: { server: { include: { members: { where: { userId: req.userId }, include: { roles: { include: { role: true } } } } } } },
    });
    const membership = channel?.server.members[0];
    if (!channel || !membership) {
      res.status(404).json({ error: 'Channel not found.' });
      return;
    }
    const permissions = membership.roles.reduce((value, item) => value | item.role.permissions, 0n);
    if (!hasPermission(permissions, Permission.VIEW_CHANNEL)) {
      res.status(403).json({ error: 'You cannot view this channel.' });
      return;
    }
    const messages = await prisma.message.findMany({
      where: { channelId: channel.id, deletedAt: null },
      include: { author: { select: { id: true, username: true, displayName: true, avatarUrl: true } }, reactions: true, attachments: true, replyTo: { select: { id: true, content: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ messages: messages.reverse() });
  } catch (error) {
    next(error);
  }
});

router.post('/channels/:channelId/messages', requireAuth, messagesLimiter, async (req, res, next) => {
  try {
    const channelId = routeParam(req.params.channelId, res);
    if (!channelId) return;
    const input = createMessageSchema.parse(req.body);
    const channel = await prisma.channel.findUnique({ where: { id: channelId } });
    if (!channel) {
      res.status(404).json({ error: 'Channel not found.' });
      return;
    }
    const membership = await prisma.serverMember.findUnique({
      where: { serverId_userId: { serverId: channel.serverId, userId: req.userId! } },
      include: { roles: { include: { role: true } } },
    });
    if (!membership) {
      res.status(404).json({ error: 'Channel not found.' });
      return;
    }
    const permissions = membership.roles.reduce((value, item) => value | item.role.permissions, 0n);
    assertPermission(permissions, Permission.SEND_MESSAGES);
    const message = await prisma.message.create({
      data: { channelId: channel.id, authorId: req.userId!, content: input.content, replyToId: input.replyToId },
      include: { author: { select: { id: true, username: true, displayName: true, avatarUrl: true } }, reactions: true, attachments: true },
    });
    ioRef.current?.to(`channel:${channel.id}`).emit('message:new', message);
    res.status(201).json({ message });
  } catch (error) {
    next(error);
  }
});
