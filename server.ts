import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth, DecodedIdToken } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const ADMIN_EMAIL = 'p94179198@gmail.com';
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Load Firebase projectId safely for verifyIdToken (requires no IAM)
const firebaseConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
let firebaseProjectId = '';
if (fs.existsSync(firebaseConfigPath)) {
  try {
    const raw = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'));
    if (raw.projectId && raw.projectId !== 'remixed-project-id') {
      firebaseProjectId = raw.projectId;
    }
  } catch (err) {
    console.error('Failed to read firebase-applet-config.json:', err);
  }
}

if (firebaseProjectId) {
  const adminApp = getApps().length ? getApp() : initializeApp({ projectId: firebaseProjectId });
  getAuth(adminApp);
}

interface AuthedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

interface AuthedRequest extends Request {
  user?: AuthedUser;
}

async function verifyFirebaseToken(token: string): Promise<AuthedUser | null> {
  if (!token || !firebaseProjectId) return null;
  try {
    const decoded: DecodedIdToken = await getAuth().verifyIdToken(token);
    const email = decoded.email || '';
    const emailVerified = Boolean(decoded.email_verified);
    if (!emailVerified) return null;
    return {
      uid: decoded.uid,
      email,
      emailVerified,
      isAdmin: email.toLowerCase() === ADMIN_EMAIL.toLowerCase(),
    };
  } catch {
    return null;
  }
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const user = await verifyFirebaseToken(token);
  if (!user) {
    res.status(401).json({ error: 'احراز هویت معتبر الزامی است' });
    return;
  }
  req.user = user;
  next();
}

// Simple sliding window rate limiter
const rateLimits = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateLimits.get(key);
  if (!entry || entry.resetAt <= now) {
    rateLimits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

interface OnlinePlayer {
  uid: string;
  displayName: string;
  username: string;
  avatarUrl: string;
  characterId: string;
  characterConfig?: Record<string, string>;
  level: number;
  badge?: string;
  socketIds: Set<string>;
}

interface CityPlayerState {
  uid: string;
  displayName: string;
  avatarUrl: string;
  characterId: string;
  characterConfig?: Record<string, string>;
  x: number;
  y: number;
  venue: string;
  sitting: boolean;
  emote?: string;
  bubbleText?: string;
  bubbleAt?: number;
}

interface GameRoom {
  id: string;
  gameType: 'xo' | 'dice' | 'speed' | 'racing' | 'word' | 'trivia';
  hostId: string;
  hostName: string;
  guestId?: string;
  guestName?: string;
  status: 'waiting' | 'playing' | 'finished';
  turn?: string;
  board?: (string | null)[];
  scores: Record<string, number>;
  picks: Record<string, string | number>;
  winnerId?: string;
  createdAt: number;
}

const onlinePlayers = new Map<string, OnlinePlayer>();
const cityPlayers = new Map<string, CityPlayerState>();
const gameRooms = new Map<string, GameRoom>();

function getPublicOnlineList() {
  return Array.from(onlinePlayers.values()).map((p) => ({
    uid: p.uid,
    displayName: p.displayName,
    username: p.username,
    avatarUrl: p.avatarUrl,
    characterId: p.characterId,
    characterConfig: p.characterConfig,
    level: p.level,
    badge: p.badge,
    isOnline: true,
  }));
}

function getActiveGameRooms() {
  return Array.from(gameRooms.values())
    .filter((r) => r.status !== 'finished' || Date.now() - r.createdAt < 60000)
    .slice(0, 25);
}

function checkXoWinner(board: (string | null)[]): string | null {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];
  for (const [a, b, c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  const httpServer = http.createServer(app);
  const io = new SocketIOServer(httpServer, {
    cors: { origin: false },
    maxHttpBufferSize: 1e6,
  });

  // Socket.IO auth middleware
  io.use(async (socket: Socket, next) => {
    const token = typeof socket.handshake.auth?.token === 'string' ? socket.handshake.auth.token : '';
    const authed = await verifyFirebaseToken(token);
    if (!authed) {
      next(new Error('Unauthorized'));
      return;
    }
    socket.data.user = authed;
    next();
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user as AuthedUser;
    socket.join(`user:${user.uid}`);
    socket.join('room:public');

    socket.on('presence:join', (profile: Partial<OnlinePlayer>) => {
      const displayName = typeof profile.displayName === 'string' ? profile.displayName.slice(0, 60) : 'کاربر شهر';
      const username = typeof profile.username === 'string' ? profile.username.slice(0, 32) : 'citizen';
      const avatarUrl = typeof profile.avatarUrl === 'string' ? profile.avatarUrl.slice(0, 500) : '';
      const characterId = typeof profile.characterId === 'string' ? profile.characterId : 'citizen';
      const level = typeof profile.level === 'number' ? Math.max(1, Math.min(999, profile.level)) : 1;
      const badge = typeof profile.badge === 'string' ? profile.badge.slice(0, 40) : undefined;

      const existing = onlinePlayers.get(user.uid);
      if (existing) {
        existing.displayName = displayName;
        existing.username = username;
        existing.avatarUrl = avatarUrl;
        existing.characterId = characterId;
        existing.characterConfig = profile.characterConfig;
        existing.level = level;
        existing.badge = badge;
        existing.socketIds.add(socket.id);
      } else {
        onlinePlayers.set(user.uid, {
          uid: user.uid,
          displayName,
          username,
          avatarUrl,
          characterId,
          characterConfig: profile.characterConfig,
          level,
          badge,
          socketIds: new Set([socket.id]),
        });
      }

      io.emit('presence:list', getPublicOnlineList());
      socket.emit('city:state', Array.from(cityPlayers.values()));
      socket.emit('game:rooms', getActiveGameRooms());
    });

    socket.on('city:join', (payload: Partial<CityPlayerState>) => {
      const player = onlinePlayers.get(user.uid);
      const x = typeof payload.x === 'number' ? Math.max(40, Math.min(2360, payload.x)) : 1200;
      const y = typeof payload.y === 'number' ? Math.max(40, Math.min(1560, payload.y)) : 820;
      const state: CityPlayerState = {
        uid: user.uid,
        displayName: player?.displayName || 'کاربر شهر',
        avatarUrl: player?.avatarUrl || '',
        characterId: player?.characterId || 'citizen',
        characterConfig: player?.characterConfig,
        x,
        y,
        venue: typeof payload.venue === 'string' ? payload.venue.slice(0, 40) : 'میدان اصلی',
        sitting: Boolean(payload.sitting),
      };
      cityPlayers.set(user.uid, state);
      io.emit('city:state', Array.from(cityPlayers.values()));
    });

    socket.on('city:move', (payload: { x: number; y: number; venue?: string; sitting?: boolean }) => {
      const current = cityPlayers.get(user.uid);
      if (!current) return;
      if (typeof payload.x === 'number' && typeof payload.y === 'number') {
        current.x = Math.max(40, Math.min(2360, payload.x));
        current.y = Math.max(40, Math.min(1560, payload.y));
      }
      if (typeof payload.venue === 'string') {
        current.venue = payload.venue.slice(0, 40);
      }
      if (typeof payload.sitting === 'boolean') {
        current.sitting = payload.sitting;
      }
      io.emit('city:player_moved', current);
    });

    socket.on('city:emote', (payload: { emote?: string; bubbleText?: string }) => {
      const current = cityPlayers.get(user.uid);
      if (!current) return;
      if (typeof payload.emote === 'string') {
        current.emote = payload.emote.slice(0, 12);
      }
      if (typeof payload.bubbleText === 'string') {
        current.bubbleText = payload.bubbleText.slice(0, 80);
        current.bubbleAt = Date.now();
      }
      io.emit('city:player_moved', current);
    });

    socket.on('city:leave', () => {
      cityPlayers.delete(user.uid);
      io.emit('city:state', Array.from(cityPlayers.values()));
    });

    socket.on('chat:join_room', (roomId: string) => {
      if (typeof roomId === 'string' && roomId.length <= 160) {
        socket.join(`room:${roomId}`);
      }
    });

    socket.on('chat:leave_room', (roomId: string) => {
      if (typeof roomId === 'string' && roomId !== 'public') {
        socket.leave(`room:${roomId}`);
      }
    });

    socket.on('chat:send', (msg: {
      id: string;
      roomType: 'public' | 'group' | 'dm';
      roomId: string;
      recipientId?: string;
      text: string;
      imageUrl?: string;
    }) => {
      if (!checkRateLimit(`chat:${user.uid}`, 30, 15000)) return;
      const sender = onlinePlayers.get(user.uid);
      const cleanText = typeof msg.text === 'string' ? msg.text.slice(0, 1000) : '';
      const cleanImage = typeof msg.imageUrl === 'string' && (msg.imageUrl.startsWith('/uploads/') || msg.imageUrl.startsWith('/src/assets/'))
        ? msg.imageUrl.slice(0, 500)
        : undefined;
      if (!cleanText.trim() && !cleanImage) return;

      const payload = {
        id: typeof msg.id === 'string' ? msg.id : crypto.randomUUID(),
        roomType: msg.roomType,
        roomId: msg.roomId,
        senderId: user.uid,
        senderName: sender?.displayName || 'کاربر شهر',
        senderAvatar: sender?.avatarUrl || '',
        recipientId: msg.recipientId,
        text: cleanText,
        imageUrl: cleanImage,
        createdAt: new Date().toISOString(),
      };

      if (msg.roomType === 'dm' && msg.recipientId) {
        io.to(`user:${msg.recipientId}`).emit('chat:message', payload);
        io.to(`user:${user.uid}`).emit('chat:message', payload);
        io.to(`user:${msg.recipientId}`).emit('notification:live', {
          type: 'message',
          title: `پیام جدید از ${payload.senderName}`,
          body: cleanText || 'یک تصویر ارسال کرد',
          roomId: msg.roomId,
        });
      } else {
        io.to(`room:${msg.roomId}`).emit('chat:message', payload);
      }
    });

    socket.on('chat:delete', (payload: { id: string; roomId: string }) => {
      io.to(`room:${payload.roomId}`).emit('chat:deleted', { id: payload.id, roomId: payload.roomId });
    });

    socket.on('notify:user', (payload: { targetUserId: string; type: string; title: string; body: string }) => {
      if (!payload.targetUserId || !checkRateLimit(`notify:${user.uid}`, 20, 15000)) return;
      io.to(`user:${payload.targetUserId}`).emit('notification:live', {
        type: String(payload.type || 'message').slice(0, 24),
        title: String(payload.title || '').slice(0, 80),
        body: String(payload.body || '').slice(0, 200),
      });
    });

    // Multiplayer Two-Player Game Rooms
    socket.on('game:create_room', (payload: { gameType: GameRoom['gameType'] }) => {
      const player = onlinePlayers.get(user.uid);
      const id = crypto.randomBytes(3).toString('hex').toUpperCase();
      const room: GameRoom = {
        id,
        gameType: payload.gameType || 'xo',
        hostId: user.uid,
        hostName: player?.displayName || 'بازیکن ۱',
        status: 'waiting',
        turn: user.uid,
        board: payload.gameType === 'xo' ? Array(9).fill(null) : undefined,
        scores: { [user.uid]: 0 },
        picks: {},
        createdAt: Date.now(),
      };
      gameRooms.set(id, room);
      socket.join(`game:${id}`);
      io.emit('game:rooms', getActiveGameRooms());
      socket.emit('game:room_state', room);
    });

    socket.on('game:join_room', (roomId: string) => {
      const room = gameRooms.get(roomId);
      if (!room || room.status !== 'waiting' || room.hostId === user.uid) return;
      const player = onlinePlayers.get(user.uid);
      room.guestId = user.uid;
      room.guestName = player?.displayName || 'بازیکن ۲';
      room.status = 'playing';
      room.scores[user.uid] = 0;
      socket.join(`game:${roomId}`);
      io.emit('game:rooms', getActiveGameRooms());
      io.to(`game:${roomId}`).emit('game:room_state', room);
    });

    socket.on('game:action', (payload: { roomId: string; action: string; value?: number | string }) => {
      const room = gameRooms.get(payload.roomId);
      if (!room || room.status !== 'playing') return;
      if (user.uid !== room.hostId && user.uid !== room.guestId) return;

      if (room.gameType === 'xo' && payload.action === 'move' && typeof payload.value === 'number') {
        if (room.turn !== user.uid || !room.board) return;
        const idx = payload.value;
        if (idx < 0 || idx > 8 || room.board[idx] !== null) return;
        const mark = user.uid === room.hostId ? 'X' : 'O';
        room.board[idx] = mark;
        const winMark = checkXoWinner(room.board);
        if (winMark) {
          room.status = 'finished';
          room.winnerId = winMark === 'X' ? room.hostId : room.guestId;
        } else if (room.board.every((cell) => cell !== null)) {
          room.status = 'finished';
          room.winnerId = 'draw';
        } else {
          room.turn = user.uid === room.hostId ? room.guestId : room.hostId;
        }
      } else if (room.gameType === 'dice' && payload.action === 'roll') {
        if (room.picks[user.uid] !== undefined) return;
        const roll = Math.floor(Math.random() * 6) + 1 + Math.floor(Math.random() * 6) + 1;
        room.picks[user.uid] = roll;
        room.scores[user.uid] = roll;
        if (room.hostId && room.guestId && room.picks[room.hostId] !== undefined && room.picks[room.guestId] !== undefined) {
          const h = Number(room.picks[room.hostId]);
          const g = Number(room.picks[room.guestId]);
          room.status = 'finished';
          room.winnerId = h > g ? room.hostId : g > h ? room.guestId : 'draw';
        }
      } else if ((room.gameType === 'speed' || room.gameType === 'racing') && payload.action === 'progress') {
        const nextScore = Math.min(100, (room.scores[user.uid] || 0) + (Number(payload.value) || 5));
        room.scores[user.uid] = nextScore;
        if (nextScore >= 100) {
          room.status = 'finished';
          room.winnerId = user.uid;
        }
      } else if ((room.gameType === 'word' || room.gameType === 'trivia') && payload.action === 'score') {
        const delta = Math.max(0, Math.min(20, Number(payload.value) || 0));
        room.scores[user.uid] = (room.scores[user.uid] || 0) + delta;
        room.picks[user.uid] = Number(room.picks[user.uid] || 0) + 1;
        if (Number(room.picks[room.hostId] || 0) >= 3 && room.guestId && Number(room.picks[room.guestId] || 0) >= 3) {
          room.status = 'finished';
          const h = room.scores[room.hostId] || 0;
          const g = room.scores[room.guestId] || 0;
          room.winnerId = h > g ? room.hostId : g > h ? room.guestId : 'draw';
        }
      }

      io.to(`game:${room.id}`).emit('game:room_state', room);
      if (room.status === 'finished') {
        io.emit('game:rooms', getActiveGameRooms());
      }
    });

    socket.on('game:leave_room', (roomId: string) => {
      socket.leave(`game:${roomId}`);
      const room = gameRooms.get(roomId);
      if (room && room.hostId === user.uid && room.status === 'waiting') {
        gameRooms.delete(roomId);
        io.emit('game:rooms', getActiveGameRooms());
      }
    });

    // Admin Live Broadcast
    socket.on('admin:announce', (payload: { title: string; body: string; priority: string }) => {
      if (!user.isAdmin) return;
      io.emit('announcement:live', {
        title: String(payload.title || '').slice(0, 80),
        body: String(payload.body || '').slice(0, 500),
        priority: payload.priority === 'urgent' ? 'urgent' : 'normal',
        createdAt: new Date().toISOString(),
      });
    });

    socket.on('admin:ban_kick', (targetUid: string) => {
      if (!user.isAdmin || !targetUid) return;
      io.to(`user:${targetUid}`).emit('account:banned');
      onlinePlayers.delete(targetUid);
      cityPlayers.delete(targetUid);
      io.emit('presence:list', getPublicOnlineList());
      io.emit('city:state', Array.from(cityPlayers.values()));
    });

    socket.on('disconnect', () => {
      const existing = onlinePlayers.get(user.uid);
      if (existing) {
        existing.socketIds.delete(socket.id);
        if (existing.socketIds.size === 0) {
          onlinePlayers.delete(user.uid);
          cityPlayers.delete(user.uid);
          io.emit('presence:list', getPublicOnlineList());
          io.emit('city:state', Array.from(cityPlayers.values()));
        }
      }
    });
  });

  // REST Endpoints
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, onlineCount: onlinePlayers.size, cityWalkers: cityPlayers.size });
  });

  app.get('/api/server-stats', requireAuth, (req: AuthedRequest, res: Response) => {
    if (!req.user?.isAdmin) {
      res.status(403).json({ error: 'فقط مدیر مجاز است' });
      return;
    }
    res.json({
      onlineCount: onlinePlayers.size,
      cityWalkers: cityPlayers.size,
      activeGameRooms: gameRooms.size,
      uptimeSeconds: Math.floor(process.uptime()),
    });
  });

  // Secure image upload endpoint
  app.post('/api/upload', requireAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.user!.uid;
    if (!checkRateLimit(`upload:${uid}`, 12, 60000)) {
      res.status(429).json({ error: 'تعداد آپلود زیاد است، چند لحظه صبر کنید' });
      return;
    }

    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'فرمت تصویر نامعتبر است (فقط PNG، JPG یا WEBP)' });
      return;
    }

    const mime = match[1];
    const base64Data = match[2];
    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length > 2 * 1024 * 1024 || buffer.length < 16) {
      res.status(400).json({ error: 'حجم تصویر باید کمتر از ۲ مگابایت باشد' });
      return;
    }

    // Magic bytes verification
    const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    const isJpg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isWebp = buffer.slice(0, 4).toString('ascii') === 'RIFF' && buffer.slice(8, 12).toString('ascii') === 'WEBP';
    if ((mime === 'image/png' && !isPng) || ((mime === 'image/jpeg' || mime === 'image/jpg') && !isJpg) || (mime === 'image/webp' && !isWebp)) {
      res.status(400).json({ error: 'محتوای فایل با پسوند تصویر مطابقت ندارد' });
      return;
    }

    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const filename = `${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'مسیر نامعتبر' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.json({ url: `/uploads/${filename}` });
  });

  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const rawName = String(req.params.filename || '');
    if (!/^[a-f0-9-]+\.(png|jpg|webp)$/i.test(rawName)) {
      res.status(404).end();
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Javad & Paria server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
