export type AppPage =
  | 'home'
  | 'city'
  | 'chat'
  | 'dm'
  | 'groups'
  | 'friends'
  | 'profile'
  | 'shared_home'
  | 'album'
  | 'museum'
  | 'games'
  | 'store'
  | 'gifts'
  | 'wallet'
  | 'leaderboard'
  | 'missions'
  | 'settings'
  | 'character'
  | 'admin';

export interface CharacterConfig {
  hair: string;
  outfit: string;
  outfitColor: string;
  shoes: string;
  accessory: string;
  skinTone: string;
}

export interface UserPublic {
  uid: string;
  shortId: string;
  displayName: string;
  username: string;
  bio?: string;
  avatarUrl?: string;
  characterId: 'paria' | 'javad' | 'citizen';
  characterConfig?: CharacterConfig;
  level: number;
  xp: number;
  diamonds: number;
  coins: number;
  friendsCount?: number;
  messagesCount?: number;
  gamesWon?: number;
  badge?: string;
  ownedItems?: string[];
  isOnline: boolean;
  isBanned: boolean;
  lastSeen?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivate {
  uid: string;
  email: string;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  allowFriendRequests: boolean;
  blockedUsers?: string[];
  updatedAt?: unknown;
}

export interface OnlinePlayer {
  uid: string;
  displayName: string;
  username: string;
  avatarUrl: string;
  characterId: string;
  characterConfig?: CharacterConfig;
  level: number;
  badge?: string;
  isOnline: boolean;
}

export interface CityPlayer {
  uid: string;
  displayName: string;
  avatarUrl: string;
  characterId: string;
  characterConfig?: CharacterConfig;
  x: number;
  y: number;
  venue: string;
  sitting: boolean;
  emote?: string;
  bubbleText?: string;
  bubbleAt?: number;
}

export interface ChatMessage {
  id: string;
  roomType: 'public' | 'group' | 'dm';
  roomId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  recipientId?: string;
  text: string;
  imageUrl?: string;
  isReported: boolean;
  createdAt: string;
}

export interface GroupItem {
  id: string;
  name: string;
  description: string;
  inviteCode: string;
  ownerId: string;
  ownerName: string;
  isPrivate: boolean;
  memberCount: number;
  accentTheme: 'rose' | 'amethyst' | 'gold' | 'indigo';
  createdAt?: unknown;
}

export interface GroupMember {
  uid: string;
  displayName: string;
  avatarUrl?: string;
  role: 'owner' | 'moderator' | 'member';
  joinedAt?: unknown;
}

export interface Friendship {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterAvatar?: string;
  recipientId: string;
  recipientName: string;
  recipientAvatar?: string;
  participants: string[];
  status: 'pending' | 'accepted' | 'declined';
  createdAt?: unknown;
}

export interface MemoryItem {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  albumName?: string;
  frameStyle?: 'gold' | 'neon_pink' | 'amethyst' | 'classic';
  title: string;
  caption: string;
  imageUrl: string;
  locationName?: string;
  memoryDate?: string;
  isPrivate: boolean;
  showInHome: boolean;
  likesCount: number;
  createdAt?: unknown;
}

export interface FurniturePlacement {
  id: string;
  room: string;
  itemKey: string;
  label: string;
  x: number;
  y: number;
}

export interface SharedHomeData {
  ownerId: string;
  activeRoom: string;
  wallColors: Record<string, string>;
  furniture: FurniturePlacement[];
  updatedAt?: unknown;
}

export interface StoreItem {
  id: string;
  title: string;
  description: string;
  category: 'outfit' | 'furniture' | 'frame' | 'decor' | 'gift' | 'vip';
  priceDiamonds: number;
  priceCoins: number;
  iconKey: string;
  isActive: boolean;
}

export interface GiftRecord {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  receiverName: string;
  itemTitle: string;
  diamondValue: number;
  message: string;
  status: 'sent' | 'claimed';
  createdAt?: unknown;
}

export interface WalletTx {
  id: string;
  userId: string;
  type: 'purchase' | 'gift_sent' | 'gift_claimed' | 'game_reward' | 'mission_reward' | 'admin_grant' | 'daily_bonus';
  currency: 'diamonds' | 'coins';
  amount: number;
  description: string;
  createdAt?: unknown;
}

export interface MissionItem {
  id: string;
  title: string;
  description: string;
  cadence: 'daily' | 'weekly';
  actionKey: 'login' | 'chat' | 'game' | 'group' | 'friend' | 'memory';
  targetCount: number;
  rewardCoins: number;
  rewardXp: number;
  isActive: boolean;
}

export interface ReportItem {
  id: string;
  reporterId: string;
  reporterName: string;
  messageId: string;
  messageText: string;
  targetUserId: string;
  targetUserName: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt?: unknown;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  authorName: string;
  priority: 'normal' | 'urgent';
  createdAt?: unknown;
}

export interface AppUpdateItem {
  id: string;
  version: string;
  title: string;
  notes: string;
  publishedBy: string;
  createdAt?: unknown;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: 'message' | 'friend' | 'group' | 'gift' | 'game' | 'announcement' | 'mission';
  title: string;
  body: string;
  isRead: boolean;
  createdAt?: unknown;
}

export interface GameRoomState {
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
}
