import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { io, Socket } from 'socket.io-client';
import {
  Bell,
  Crown,
  Gamepad2,
  Heart,
  Home,
  MapPin,
  MessageCircle,
  User as UserIcon,
  WifiOff,
  X,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  ASSETS,
  DEFAULT_CHARACTER_CONFIG,
  DEFAULT_MISSIONS,
  DEFAULT_STORE_ITEMS,
} from './constants/gameData';
import {
  AnnouncementItem,
  AppPage,
  AppUpdateItem,
  CharacterConfig,
  ChatMessage,
  CityPlayer,
  Friendship,
  GameRoomState,
  GiftRecord,
  GroupItem,
  MemoryItem,
  MissionItem,
  NotificationItem,
  OnlinePlayer,
  ReportItem,
  SharedHomeData,
  StoreItem,
  UserPrivate,
  UserPublic,
  WalletTx,
} from './types';
import { playFx } from './utils/sound';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { AuthGate } from './components/AuthGate';
import { HomeLobby } from './components/HomeLobby';
import { VirtualCity } from './components/VirtualCity';
import { CharacterStudio } from './components/CharacterStudio';
import { ChatHub } from './components/ChatHub';
import { FriendsPage, GroupsPage } from './components/GroupsAndFriends';
import { MemoryMuseumPage, SharedHomePage } from './components/SharedHomeAndMuseum';
import { GamesArena } from './components/GamesArena';
import { GiftsPage, StorePage, WalletPage } from './components/StoreGiftsWallet';
import {
  LeaderboardPage,
  MissionsPage,
  ProfilePage,
  SettingsPage,
} from './components/SocialExtras';
import { AdminPanel, AdminTabId } from './components/AdminPanel';

function toIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [showSplash, setShowSplash] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserPublic | null>(null);
  const [privateSettings, setPrivateSettings] = useState<UserPrivate | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [page, setPage] = useState<AppPage>('home');
  const [adminTab, setAdminTab] = useState<AdminTabId>('users');
  const [viewedProfile, setViewedProfile] = useState<UserPublic | null>(null);

  // Real-time data state
  const [onlinePlayers, setOnlinePlayers] = useState<OnlinePlayer[]>([]);
  const [cityPlayers, setCityPlayers] = useState<CityPlayer[]>([]);
  const [allUsers, setAllUsers] = useState<UserPublic[]>([]);
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [sharedHome, setSharedHome] = useState<SharedHomeData | null>(null);
  const [storeItems, setStoreItems] = useState<StoreItem[]>([]);
  const [gifts, setGifts] = useState<GiftRecord[]>([]);
  const [walletTxs, setWalletTxs] = useState<WalletTx[]>([]);
  const [missions, setMissions] = useState<MissionItem[]>([]);
  const [claimedMissions, setClaimedMissions] = useState<string[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [appUpdates, setAppUpdates] = useState<AppUpdateItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);
  const [liveBanner, setLiveBanner] = useState<string>('');

  // Chat state
  const [chatTab, setChatTab] = useState<'public' | 'dm' | 'group'>('public');
  const [chatRoomId, setChatRoomId] = useState('public');
  const [chatRoomTitle, setChatRoomTitle] = useState('چت عمومی شهر');
  const [dmTarget, setDmTarget] = useState<UserPublic | OnlinePlayer | null>(null);
  const [publicMessages, setPublicMessages] = useState<ChatMessage[]>([]);
  const [roomMessages, setRoomMessages] = useState<ChatMessage[]>([]);

  // Games state
  const [gameRooms, setGameRooms] = useState<GameRoomState[]>([]);
  const [activeGameRoom, setActiveGameRoom] = useState<GameRoomState | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const soundEnabled = privateSettings?.soundEnabled ?? true;

  // Brief Splash Screen timer
  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 850);
    return () => clearTimeout(t);
  }, []);

  // Auth Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      setAuthReady(true);
      if (!user || !user.emailVerified) {
        setProfile(null);
        setPrivateSettings(null);
        setIsAdmin(false);
        return;
      }

      try {
        const isOwnerEmail = user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
        const adminDoc = await getDoc(doc(db, 'admins', user.uid)).catch(() => null);
        const adminFlag = isOwnerEmail || Boolean(adminDoc?.exists());
        setIsAdmin(adminFlag);

        const pubRef = doc(db, 'users_public', user.uid);
        const pubSnap = await getDoc(pubRef);

        if (!pubSnap.exists()) {
          const shortId = user.uid.slice(0, 6).toUpperCase();
          const rawName = isOwnerEmail
            ? 'پریا چشم‌رنگی'
            : user.displayName || user.email?.split('@')[0] || 'شهروند شبانه';
          const cleanUser = isOwnerEmail
            ? 'paria'
            : (user.email?.split('@')[0] || `user_${shortId}`).replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 24) || `user_${shortId}`;

          const initialPublic = {
            uid: user.uid,
            shortId,
            displayName: rawName,
            username: cleanUser,
            bio: isOwnerEmail ? 'سازنده و مالک شهر جواد و پریا 👑' : 'ساکن جدید شهر شبانه ❤️',
            avatarUrl: isOwnerEmail ? ASSETS.avatarParia : ASSETS.avatarJavad,
            characterId: (isOwnerEmail ? 'paria' : 'javad') as 'paria' | 'javad',
            characterConfig: DEFAULT_CHARACTER_CONFIG,
            level: 1,
            xp: 0,
            diamonds: 50,
            coins: 500,
            friendsCount: 0,
            messagesCount: 0,
            gamesWon: 0,
            badge: isOwnerEmail ? 'سازنده و مالک' : '',
            ownedItems: [],
            isOnline: true,
            isBanned: false,
            lastSeen: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(pubRef, initialPublic);
        } else {
          const existingData = pubSnap.data();
          await updateDoc(pubRef, {
            isOnline: true,
            ...(isOwnerEmail ? { isBanned: false } : {}),
            ...(isOwnerEmail && !existingData?.badge ? { badge: 'سازنده و مالک' } : {}),
            lastSeen: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const privRef = doc(db, 'users_private', user.uid);
        const privSnap = await getDoc(privRef);
        if (!privSnap.exists()) {
          const initialPriv = {
            uid: user.uid,
            email: user.email || '',
            notificationsEnabled: true,
            soundEnabled: true,
            allowFriendRequests: true,
            blockedUsers: [],
            updatedAt: serverTimestamp(),
          };
          await setDoc(privRef, initialPriv);
          setPrivateSettings(initialPriv);
        } else {
          setPrivateSettings(privSnap.data() as UserPrivate);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'users_public');
      }
    });
    return unsub;
  }, []);

  // Bootstrap initial store items & missions once if admin logs in and collection is empty
  useEffect(() => {
    if (!authReady || !fbUser?.emailVerified || !isAdmin) return;
    (async () => {
      try {
        const sSnap = await getDocs(query(collection(db, 'store_items'), where('isActive', '==', true), limit(5)));
        if (sSnap.empty) {
          const batch = writeBatch(db);
          for (const item of DEFAULT_STORE_ITEMS) {
            batch.set(doc(db, 'store_items', item.id), {
              title: item.title,
              description: item.description,
              category: item.category,
              priceDiamonds: item.priceDiamonds,
              priceCoins: item.priceCoins,
              iconKey: item.iconKey,
              isActive: item.isActive,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        }
        const mSnap = await getDocs(query(collection(db, 'missions'), where('isActive', '==', true), limit(5)));
        if (mSnap.empty) {
          const batch = writeBatch(db);
          for (const m of DEFAULT_MISSIONS) {
            batch.set(doc(db, 'missions', m.id), {
              title: m.title,
              description: m.description,
              cadence: m.cadence,
              actionKey: m.actionKey,
              targetCount: m.targetCount,
              rewardCoins: m.rewardCoins,
              rewardXp: m.rewardXp,
              isActive: m.isActive,
              createdAt: serverTimestamp(),
            });
          }
          await batch.commit();
        }
      } catch {
        // Ignore non-fatal seed check
      }
    })();
  }, [authReady, fbUser?.emailVerified, isAdmin]);

  // Listen to own profile & private settings
  useEffect(() => {
    const uid = fbUser?.uid;
    if (!authReady || !uid || !fbUser?.emailVerified) return;

    const unsubPub = onSnapshot(
      doc(db, 'users_public', uid),
      (snap) => {
        if (snap.exists()) setProfile(snap.data() as UserPublic);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users_public/${uid}`)
    );

    const unsubPriv = onSnapshot(
      doc(db, 'users_private', uid),
      (snap) => {
        if (snap.exists()) setPrivateSettings(snap.data() as UserPrivate);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users_private/${uid}`)
    );

    return () => {
      unsubPub();
      unsubPriv();
    };
  }, [authReady, fbUser?.uid, fbUser?.emailVerified]);

  // Auto-unban safeguard for Creator/Owner account (p94179198@gmail.com)
  useEffect(() => {
    if (!fbUser || !profile?.isBanned) return;
    const isOwnerEmail = fbUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    if (!isOwnerEmail) return;
    updateDoc(doc(db, 'users_public', profile.uid), {
      isBanned: false,
      isOnline: true,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }, [fbUser?.uid, fbUser?.email, profile?.uid, profile?.isBanned]);

  // Socket.IO Real-Time Connection
  useEffect(() => {
    const isOwnerEmail = fbUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    if (!authReady || !fbUser || !fbUser.emailVerified || !profile || (profile.isBanned && !isOwnerEmail)) return;

    let active = true;
    (async () => {
      const token = await fbUser.getIdToken();
      if (!active) return;

      const socket = io({
        auth: { token },
        transports: ['websocket', 'polling'],
      });
      socketRef.current = socket;

      socket.on('connect', () => {
        socket.emit('presence:join', {
          displayName: profile.displayName,
          username: profile.username,
          avatarUrl: profile.avatarUrl || '',
          characterId: profile.characterId,
          characterConfig: profile.characterConfig,
          level: profile.level,
          badge: profile.badge,
        });
      });

      socket.on('presence:list', (list: OnlinePlayer[]) => setOnlinePlayers(list));
      socket.on('city:state', (list: CityPlayer[]) => setCityPlayers(list));
      socket.on('city:player_moved', (moved: CityPlayer) => {
        setCityPlayers((prev) => {
          const exists = prev.some((p) => p.uid === moved.uid);
          return exists ? prev.map((p) => (p.uid === moved.uid ? moved : p)) : [...prev, moved];
        });
      });

      socket.on('chat:message', (msg: ChatMessage) => {
        if (msg.roomId === 'public') {
          setPublicMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        }
        setRoomMessages((prev) => {
          if (msg.roomId !== chatRoomId) return prev;
          return prev.some((m) => m.id === msg.id) ? prev : [...prev, msg];
        });
        if (msg.senderId !== fbUser.uid) {
          playFx('message', soundEnabled);
        }
      });

      socket.on('chat:deleted', ({ id }: { id: string }) => {
        setPublicMessages((prev) => prev.filter((m) => m.id !== id));
        setRoomMessages((prev) => prev.filter((m) => m.id !== id));
      });

      socket.on('game:rooms', (rooms: GameRoomState[]) => setGameRooms(rooms));
      socket.on('game:room_state', (room: GameRoomState) => setActiveGameRoom(room));

      socket.on('announcement:live', (ann: { title: string; body: string }) => {
        setLiveBanner(`📢 ${ann.title}: ${ann.body}`);
        playFx('gift', soundEnabled);
        setTimeout(() => setLiveBanner(''), 7000);
      });

      socket.on('notification:live', (n: { title: string; body: string }) => {
        setLiveBanner(`🔔 ${n.title}`);
        playFx('message', soundEnabled);
        setTimeout(() => setLiveBanner(''), 4500);
      });

      socket.on('account:banned', () => {
        signOut(auth);
      });
    })();

    return () => {
      active = false;
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [authReady, fbUser?.uid, fbUser?.emailVerified, profile?.uid, profile?.isBanned]);

  // Sync chatRoomId subscription with socket
  useEffect(() => {
    if (socketRef.current && chatRoomId) {
      socketRef.current.emit('chat:join_room', chatRoomId);
    }
  }, [chatRoomId]);

  // Core Firestore Live Listeners (bounded & rule-compliant)
  useEffect(() => {
    const uid = fbUser?.uid;
    const isOwnerEmail = fbUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    if (!authReady || !uid || !fbUser?.emailVerified || (profile?.isBanned && !isOwnerEmail)) return;

    // 1. All Users
    const usersQ = isAdmin
      ? query(collection(db, 'users_public'), limit(60))
      : query(collection(db, 'users_public'), where('isBanned', '==', false), limit(60));
    const unsubUsers = onSnapshot(
      usersQ,
      (snap) => setAllUsers(snap.docs.map((d) => d.data() as UserPublic)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'users_public')
    );

    // 2. Public Groups
    const groupsQ = query(collection(db, 'groups'), where('isPrivate', '==', false), limit(40));
    const unsubGroups = onSnapshot(
      groupsQ,
      (snap) => setGroups(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GroupItem, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'groups')
    );

    // 3. Public Messages
    const pubMsgQ = query(collection(db, 'messages'), where('roomType', '==', 'public'), limit(50));
    const unsubPubMsgs = onSnapshot(
      pubMsgQ,
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              roomType: data.roomType,
              roomId: data.roomId,
              senderId: data.senderId,
              senderName: data.senderName,
              senderAvatar: data.senderAvatar,
              recipientId: data.recipientId,
              text: data.text,
              imageUrl: data.imageUrl,
              isReported: data.isReported,
              createdAt: toIso(data.createdAt),
            } as ChatMessage;
          })
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        setPublicMessages(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'messages')
    );

    // 4. Friendships
    const frQ = query(collection(db, 'friendships'), where('participants', 'array-contains', uid), limit(50));
    const unsubFriends = onSnapshot(
      frQ,
      (snap) => setFriendships(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Friendship, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'friendships')
    );

    // 5. Memories (Public + Own)
    const memPubQ = query(collection(db, 'memories'), where('isPrivate', '==', false), limit(40));
    const memOwnQ = query(collection(db, 'memories'), where('authorId', '==', uid), limit(40));
    let pubMems: MemoryItem[] = [];
    let ownMems: MemoryItem[] = [];
    const mergeMems = () => {
      const map = new Map<string, MemoryItem>();
      [...pubMems, ...ownMems].forEach((m) => map.set(m.id, m));
      setMemories(Array.from(map.values()));
    };
    const unsubMemPub = onSnapshot(
      memPubQ,
      (snap) => {
        pubMems = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MemoryItem, 'id'>) }));
        mergeMems();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'memories')
    );
    const unsubMemOwn = onSnapshot(
      memOwnQ,
      (snap) => {
        ownMems = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MemoryItem, 'id'>) }));
        mergeMems();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'memories')
    );

    // 6. Store Items
    const storeQ = isAdmin
      ? query(collection(db, 'store_items'), limit(50))
      : query(collection(db, 'store_items'), where('isActive', '==', true), limit(50));
    const unsubStore = onSnapshot(
      storeQ,
      (snap) => {
        if (snap.empty) {
          setStoreItems(DEFAULT_STORE_ITEMS);
        } else {
          setStoreItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StoreItem, 'id'>) })));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'store_items')
    );

    // 7. Missions
    const missionsQ = isAdmin
      ? query(collection(db, 'missions'), limit(30))
      : query(collection(db, 'missions'), where('isActive', '==', true), limit(30));
    const unsubMissions = onSnapshot(
      missionsQ,
      (snap) => {
        if (snap.empty) {
          setMissions(DEFAULT_MISSIONS);
        } else {
          setMissions(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MissionItem, 'id'>) })));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'missions')
    );

    // 8. Notifications
    const notifQ = query(collection(db, 'notifications'), where('userId', '==', uid), limit(30));
    const unsubNotif = onSnapshot(
      notifQ,
      (snap) => setNotifications(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    // 9. Announcements & App Updates
    const annQ = query(collection(db, 'announcements'), where('priority', 'in', ['normal', 'urgent']), limit(15));
    const unsubAnn = onSnapshot(
      annQ,
      (snap) => setAnnouncements(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementItem, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'announcements')
    );
    const updQ = query(collection(db, 'app_updates'), where('version', '!=', ''), limit(15));
    const unsubUpd = onSnapshot(
      updQ,
      (snap) => setAppUpdates(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppUpdateItem, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'app_updates')
    );

    return () => {
      unsubUsers();
      unsubGroups();
      unsubPubMsgs();
      unsubFriends();
      unsubMemPub();
      unsubMemOwn();
      unsubStore();
      unsubMissions();
      unsubNotif();
      unsubAnn();
      unsubUpd();
    };
  }, [authReady, fbUser?.uid, fbUser?.emailVerified, isAdmin, profile?.isBanned]);

  // Fetch room messages when switching chat room
  useEffect(() => {
    const uid = fbUser?.uid;
    if (!authReady || !uid || !fbUser?.emailVerified) return;

    if (chatTab === 'public') {
      setRoomMessages(publicMessages);
      return;
    }

    if (chatTab === 'group') {
      const q = query(collection(db, 'messages'), where('roomType', '==', 'group'), where('roomId', '==', chatRoomId), limit(60));
      const unsub = onSnapshot(
        q,
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id' | 'createdAt'>), createdAt: toIso(d.data().createdAt) }))
            .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
          setRoomMessages(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'messages')
      );
      return unsub;
    }

    if (chatTab === 'dm') {
      const qSent = query(collection(db, 'messages'), where('senderId', '==', uid), where('roomType', '==', 'dm'), limit(50));
      const qRecv = query(collection(db, 'messages'), where('recipientId', '==', uid), where('roomType', '==', 'dm'), limit(50));
      let sentList: ChatMessage[] = [];
      let recvList: ChatMessage[] = [];
      const merge = () => {
        const map = new Map<string, ChatMessage>();
        [...sentList, ...recvList]
          .filter((m) => m.roomId === chatRoomId)
          .forEach((m) => map.set(m.id, m));
        setRoomMessages(Array.from(map.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
      };
      const u1 = onSnapshot(
        qSent,
        (snap) => {
          sentList = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id' | 'createdAt'>), createdAt: toIso(d.data().createdAt) }));
          merge();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'messages')
      );
      const u2 = onSnapshot(
        qRecv,
        (snap) => {
          recvList = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id' | 'createdAt'>), createdAt: toIso(d.data().createdAt) }));
          merge();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'messages')
      );
      return () => {
        u1();
        u2();
      };
    }
  }, [authReady, fbUser?.uid, chatTab, chatRoomId, publicMessages]);

  // Fetch Gifts, Wallet Txs, SharedHome, and Admin Reports when needed
  useEffect(() => {
    const uid = fbUser?.uid;
    if (!authReady || !uid || !fbUser?.emailVerified) return;

    const gRecvQ = query(collection(db, 'gifts'), where('receiverId', '==', uid), limit(30));
    const gSentQ = query(collection(db, 'gifts'), where('senderId', '==', uid), limit(30));
    let gr: GiftRecord[] = [];
    let gs: GiftRecord[] = [];
    const mergeGifts = () => {
      const m = new Map<string, GiftRecord>();
      [...gr, ...gs].forEach((g) => m.set(g.id, g));
      setGifts(Array.from(m.values()));
    };
    const u1 = onSnapshot(gRecvQ, (s) => { gr = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GiftRecord, 'id'>) })); mergeGifts(); }, (e) => handleFirestoreError(e, OperationType.LIST, 'gifts'));
    const u2 = onSnapshot(gSentQ, (s) => { gs = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GiftRecord, 'id'>) })); mergeGifts(); }, (e) => handleFirestoreError(e, OperationType.LIST, 'gifts'));

    const txQ = query(collection(db, 'wallet_transactions'), where('userId', '==', uid), limit(40));
    const u3 = onSnapshot(txQ, (s) => setWalletTxs(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WalletTx, 'id'>) }))), (e) => handleFirestoreError(e, OperationType.LIST, 'wallet_transactions'));

    getDoc(doc(db, 'shared_homes', uid)).then((snap) => {
      if (snap.exists()) {
        setSharedHome(snap.data() as SharedHomeData);
      } else {
        setSharedHome({
          ownerId: uid,
          activeRoom: 'living',
          wallColors: { living: '#3b125e' },
          furniture: [],
        });
      }
    }).catch(() => {});

    let uRep = () => {};
    if (isAdmin) {
      uRep = onSnapshot(
        query(collection(db, 'reports'), limit(50)),
        (s) => setReports(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReportItem, 'id'>) }))),
        (e) => handleFirestoreError(e, OperationType.LIST, 'reports')
      );
    }

    return () => {
      u1();
      u2();
      u3();
      uRep();
    };
  }, [authReady, fbUser?.uid, fbUser?.emailVerified, isAdmin]);

  // Helper Handlers
  const grantReward = useCallback(
    async (coinsDelta: number, diamondsDelta: number, xpDelta: number, reason: string, txType: WalletTx['type'] = 'game_reward') => {
      if (!profile) return;
      const newXp = profile.xp + xpDelta;
      const newLevel = Math.min(profile.level + 1, Math.max(profile.level, Math.floor(newXp / 500) + 1));
      try {
        await updateDoc(doc(db, 'users_public', profile.uid), {
          coins: Math.max(0, profile.coins + coinsDelta),
          diamonds: Math.max(0, profile.diamonds + diamondsDelta),
          xp: newXp,
          level: newLevel,
          updatedAt: serverTimestamp(),
        });
        if (coinsDelta !== 0) {
          await addDoc(collection(db, 'wallet_transactions'), {
            userId: profile.uid,
            type: txType,
            currency: 'coins',
            amount: coinsDelta,
            description: reason,
            createdAt: serverTimestamp(),
          });
        }
        if (diamondsDelta !== 0) {
          await addDoc(collection(db, 'wallet_transactions'), {
            userId: profile.uid,
            type: txType,
            currency: 'diamonds',
            amount: diamondsDelta,
            description: reason,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users_public/${profile.uid}`);
      }
    },
    [profile]
  );

  const handleSendMessage = async (
    roomType: 'public' | 'group' | 'dm',
    roomId: string,
    text: string,
    imageUrl?: string,
    recipientId?: string
  ) => {
    if (!profile) return;
    try {
      const ref = doc(collection(db, 'messages'));
      const payload = {
        roomType,
        roomId,
        senderId: profile.uid,
        senderName: profile.displayName,
        senderAvatar: profile.avatarUrl || '',
        ...(recipientId ? { recipientId } : {}),
        text: text.slice(0, 1000),
        ...(imageUrl ? { imageUrl } : {}),
        isReported: false,
        createdAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      await updateDoc(doc(db, 'users_public', profile.uid), {
        messagesCount: (profile.messagesCount || 0) + 1,
        xp: profile.xp + 5,
        level: Math.min(profile.level + 1, Math.max(profile.level, Math.floor((profile.xp + 5) / 500) + 1)),
        updatedAt: serverTimestamp(),
      });
      socketRef.current?.emit('chat:send', {
        id: ref.id,
        roomType,
        roomId,
        recipientId,
        text,
        imageUrl,
      });
      if (roomType === 'dm' && recipientId) {
        await addDoc(collection(db, 'notifications'), {
          userId: recipientId,
          type: 'message',
          title: `پیام خصوصی از ${profile.displayName}`,
          body: text || 'یک تصویر ارسال کرد',
          isRead: false,
          createdAt: serverTimestamp(),
        });
      }
      playFx('message', soundEnabled);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'messages');
    }
  };

  const navigate = (nextPage: AppPage) => {
    playFx('tap', soundEnabled);
    if (page === 'city' && nextPage !== 'city') {
      socketRef.current?.emit('city:leave');
    }
    if (nextPage === 'profile' && profile) {
      setViewedProfile(profile);
    }
    setPage(nextPage);
  };

  // Splash Screen
  if (showSplash) {
    return (
      <div className="min-h-screen bg-[#0d051a] flex flex-col items-center justify-center p-6 text-center" dir="rtl">
        <div className="relative w-28 h-28 rounded-3xl overflow-hidden border-2 border-pink-400 shadow-[0_0_40px_rgba(236,72,153,0.6)] mb-5">
          <img src={ASSETS.coupleCenterCity} alt="Javad & Paria" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        </div>
        <h1 className="font-display text-4xl text-white logo-glow">Javad &amp; Paria ❤️</h1>
        <p className="text-sm text-pink-200 mt-2 font-bold">دوستی، خاطره و عشق واقعی</p>
        <p className="text-xs text-amber-300 mt-4">سازنده و مالک: پریا چشم‌رنگی 👑</p>
      </div>
    );
  }

  // Auth Gate
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0d051a] flex items-center justify-center text-pink-200 text-sm" dir="rtl">
        در حال آماده‌سازی دنیای شهر شبانه...
      </div>
    );
  }

  if (!fbUser || !fbUser.emailVerified) {
    return (
      <AuthGate
        currentUser={fbUser}
        needsVerification={Boolean(fbUser && !fbUser.emailVerified)}
        onRefreshVerification={async () => {
          await auth.currentUser?.reload();
          if (auth.currentUser?.emailVerified) {
            window.location.reload();
          }
        }}
      />
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#0d051a] flex items-center justify-center text-pink-200 text-sm" dir="rtl">
        در حال بارگذاری پروفایل شهروند...
      </div>
    );
  }

  const isOwnerEmail = fbUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  if (profile.isBanned && !isOwnerEmail) {
    return (
      <div className="min-h-screen bg-[#0d051a] flex items-center justify-center p-6 text-center" dir="rtl">
        <div className="city-glass max-w-md w-full rounded-3xl p-6 space-y-4">
          <h2 className="text-xl font-bold text-rose-400">حساب کاربری شما مسدود شده است</h2>
          <p className="text-sm text-purple-100">دسترسی این حساب توسط مدیریت (پریا) محدود شده است.</p>
          <button type="button" onClick={() => signOut(auth)} className="neon-cta-pink w-full py-3 rounded-2xl font-bold text-sm">
            خروج از حساب
          </button>
        </div>
      </div>
    );
  }

  const unreadNotifs = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="min-h-screen bg-[#0d051a] text-white" dir="rtl">
      {/* Live Offline Indicator */}
      {!isOnline && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 bg-amber-600 text-white px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xl">
          <WifiOff className="w-4 h-4" />
          <span>اتصال اینترنت قطع است — حالت آفلاین</span>
        </div>
      )}

      {/* Live Toast Banner */}
      {liveBanner && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 city-glass px-5 py-3 rounded-2xl border-pink-400 text-xs sm:text-sm font-bold text-amber-200 shadow-2xl">
          {liveBanner}
        </div>
      )}

      {/* Page Router */}
      {page === 'home' && (
        <HomeLobby
          profile={profile}
          isAdmin={isAdmin}
          onlinePlayers={onlinePlayers}
          publicMessages={publicMessages}
          unreadNotifications={unreadNotifs + announcements.length}
          onNavigate={navigate}
          onOpenAdminTab={(t) => {
            setAdminTab(t);
            navigate('admin');
          }}
          onSendPublicChat={(txt) => handleSendMessage('public', 'public', txt)}
          onOpenDirectMessage={(target) => {
            const pairId = [profile.uid, target.uid].sort().join('_');
            setChatTab('dm');
            setChatRoomId(`dm:${pairId}`);
            setChatRoomTitle(`گفت‌وگو با ${target.displayName}`);
            setDmTarget(target);
            setPage('chat');
          }}
          onOpenNotifications={() => setShowNotifDrawer(true)}
        />
      )}

      {page === 'city' && (
        <VirtualCity
          profile={profile}
          cityPlayers={cityPlayers}
          onMove={(x, y, venue, sitting) => {
            if (!socketRef.current) return;
            const joined = cityPlayers.some((p) => p.uid === profile.uid);
            if (!joined) {
              socketRef.current.emit('city:join', { x, y, venue, sitting });
            } else {
              socketRef.current.emit('city:move', { x, y, venue, sitting });
            }
          }}
          onEmote={(emote, bubbleText) => {
            socketRef.current?.emit('city:emote', { emote, bubbleText });
          }}
          onNavigate={navigate}
          onBackHome={() => navigate('home')}
        />
      )}

      {page === 'character' && (
        <CharacterStudio
          profile={profile}
          onSaveCharacter={async (characterId, avatarUrl, characterConfig: CharacterConfig) => {
            try {
              await updateDoc(doc(db, 'users_public', profile.uid), {
                characterId,
                avatarUrl,
                characterConfig,
                updatedAt: serverTimestamp(),
              });
              socketRef.current?.emit('presence:join', {
                ...profile,
                characterId,
                avatarUrl,
                characterConfig,
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `users_public/${profile.uid}`);
            }
          }}
          onBack={() => navigate('home')}
        />
      )}

      {(page === 'chat' || page === 'dm') && (
        <ChatHub
          profile={profile}
          activeTab={chatTab}
          activeRoomId={chatRoomId}
          activeRoomTitle={chatRoomTitle}
          dmTarget={dmTarget}
          messages={roomMessages}
          groups={groups}
          allUsers={allUsers}
          blockedUsers={privateSettings?.blockedUsers || []}
          onSwitchRoom={(tab, roomId, title, target) => {
            setChatTab(tab);
            setChatRoomId(roomId);
            setChatRoomTitle(title);
            setDmTarget(target || null);
          }}
          onSendMessage={handleSendMessage}
          onDeleteMessage={async (id, rId) => {
            try {
              await deleteDoc(doc(db, 'messages', id));
              socketRef.current?.emit('chat:delete', { id, roomId: rId });
            } catch (err) {
              handleFirestoreError(err, OperationType.DELETE, `messages/${id}`);
            }
          }}
          onReportMessage={async (msg, reason) => {
            try {
              await updateDoc(doc(db, 'messages', msg.id), { isReported: true }).catch(() => {});
              await addDoc(collection(db, 'reports'), {
                reporterId: profile.uid,
                reporterName: profile.displayName,
                messageId: msg.id,
                messageText: msg.text || 'تصویر',
                targetUserId: msg.senderId,
                targetUserName: msg.senderName,
                reason,
                status: 'open',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, 'reports');
            }
          }}
          onBlockUser={async (targetUid) => {
            const current = privateSettings?.blockedUsers || [];
            const next = current.includes(targetUid)
              ? current.filter((id) => id !== targetUid)
              : [...current, targetUid];
            try {
              await updateDoc(doc(db, 'users_private', profile.uid), {
                blockedUsers: next,
                updatedAt: serverTimestamp(),
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `users_private/${profile.uid}`);
            }
          }}
          onBack={() => navigate('home')}
        />
      )}

      {page === 'groups' && (
        <GroupsPage
          profile={profile}
          groups={groups}
          onCreateGroup={async (name, description, isPrivate, accentTheme) => {
            const code = Math.random().toString(36).substring(2, 8).toUpperCase();
            try {
              await setDoc(doc(db, 'groups', code), {
                name,
                description,
                inviteCode: code,
                ownerId: profile.uid,
                ownerName: profile.displayName,
                isPrivate,
                memberCount: 1,
                accentTheme,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              await setDoc(doc(db, 'groups', code, 'members', profile.uid), {
                uid: profile.uid,
                displayName: profile.displayName,
                avatarUrl: profile.avatarUrl || '',
                role: 'owner',
                joinedAt: serverTimestamp(),
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, `groups/${code}`);
            }
          }}
          onJoinGroup={async (group) => {
            try {
              const memberRef = doc(db, 'groups', group.id, 'members', profile.uid);
              const existing = await getDoc(memberRef);
              if (!existing.exists()) {
                await setDoc(memberRef, {
                  uid: profile.uid,
                  displayName: profile.displayName,
                  avatarUrl: profile.avatarUrl || '',
                  role: 'member',
                  joinedAt: serverTimestamp(),
                });
                await updateDoc(doc(db, 'groups', group.id), {
                  memberCount: group.memberCount + 1,
                  updatedAt: serverTimestamp(),
                });
              }
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, `groups/${group.id}/members`);
            }
          }}
          onJoinByCode={async (code) => {
            try {
              const snap = await getDoc(doc(db, 'groups', code));
              if (!snap.exists()) {
                setLiveBanner('گروهی با این کد پیدا نشد');
                return;
              }
              const grp = { id: snap.id, ...(snap.data() as Omit<GroupItem, 'id'>) };
              await setDoc(doc(db, 'groups', grp.id, 'members', profile.uid), {
                uid: profile.uid,
                displayName: profile.displayName,
                avatarUrl: profile.avatarUrl || '',
                role: 'member',
                joinedAt: serverTimestamp(),
              });
              setChatTab('group');
              setChatRoomId(`group:${grp.id}`);
              setChatRoomTitle(`گروه: ${grp.name}`);
              setPage('chat');
            } catch (err) {
              handleFirestoreError(err, OperationType.GET, `groups/${code}`);
            }
          }}
          onOpenGroupChat={(group) => {
            setChatTab('group');
            setChatRoomId(`group:${group.id}`);
            setChatRoomTitle(`گروه: ${group.name}`);
            setPage('chat');
          }}
          onDeleteGroup={async (groupId) => {
            try {
              await deleteDoc(doc(db, 'groups', groupId));
            } catch (err) {
              handleFirestoreError(err, OperationType.DELETE, `groups/${groupId}`);
            }
          }}
          onBack={() => navigate('home')}
        />
      )}

      {page === 'friends' && (
        <FriendsPage
          profile={profile}
          allUsers={allUsers}
          friendships={friendships}
          onSendRequest={async (target) => {
            const pairId = [profile.uid, target.uid].sort().join('_');
            try {
              await setDoc(doc(db, 'friendships', pairId), {
                requesterId: profile.uid,
                requesterName: profile.displayName,
                requesterAvatar: profile.avatarUrl || '',
                recipientId: target.uid,
                recipientName: target.displayName,
                recipientAvatar: target.avatarUrl || '',
                participants: [profile.uid, target.uid],
                status: 'pending',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              await addDoc(collection(db, 'notifications'), {
                userId: target.uid,
                type: 'friend',
                title: 'درخواست دوستی جدید',
                body: `${profile.displayName} برای شما درخواست دوستی فرستاد`,
                isRead: false,
                createdAt: serverTimestamp(),
              });
              socketRef.current?.emit('notify:user', {
                targetUserId: target.uid,
                type: 'friend',
                title: 'درخواست دوستی جدید',
                body: `${profile.displayName} درخواست دوستی فرستاد`,
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, `friendships/${pairId}`);
            }
          }}
          onRespondRequest={async (friendshipId, accept) => {
            try {
              await updateDoc(doc(db, 'friendships', friendshipId), {
                status: accept ? 'accepted' : 'declined',
                updatedAt: serverTimestamp(),
              });
              if (accept) {
                await updateDoc(doc(db, 'users_public', profile.uid), {
                  friendsCount: (profile.friendsCount || 0) + 1,
                  updatedAt: serverTimestamp(),
                });
              }
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `friendships/${friendshipId}`);
            }
          }}
          onRemoveFriend={async (friendshipId) => {
            try {
              await deleteDoc(doc(db, 'friendships', friendshipId));
            } catch (err) {
              handleFirestoreError(err, OperationType.DELETE, `friendships/${friendshipId}`);
            }
          }}
          onOpenDM={(target) => {
            const pairId = [profile.uid, target.uid].sort().join('_');
            setChatTab('dm');
            setChatRoomId(`dm:${pairId}`);
            setChatRoomTitle(`گفت‌وگو با ${target.displayName}`);
            setDmTarget(target);
            setPage('chat');
          }}
          onViewProfile={(u) => {
            setViewedProfile(u);
            setPage('profile');
          }}
          onBack={() => navigate('home')}
        />
      )}

      {page === 'shared_home' && sharedHome && (
        <SharedHomePage
          profile={profile}
          homeData={sharedHome}
          memories={memories}
          onSaveHome={async (next) => {
            try {
              await setDoc(doc(db, 'shared_homes', profile.uid), {
                ownerId: profile.uid,
                activeRoom: next.activeRoom,
                wallColors: next.wallColors,
                furniture: next.furniture,
                updatedAt: serverTimestamp(),
              });
              setSharedHome(next);
            } catch (err) {
              handleFirestoreError(err, OperationType.WRITE, `shared_homes/${profile.uid}`);
            }
          }}
          onBuyFurniture={async (_key, label, costCoins) => {
            if (profile.coins < costCoins) throw new Error('سکه کافی نیست!');
            await grantReward(-costCoins, 0, 15, `خرید وسیله خانه: ${label}`, 'purchase');
          }}
          onBack={() => navigate('home')}
        />
      )}

      {(page === 'album' || page === 'museum') && (
        <MemoryMuseumPage
          profile={profile}
          memories={memories}
          mode={page}
          onCreateMemory={async (payload) => {
            try {
              await addDoc(collection(db, 'memories'), {
                authorId: profile.uid,
                authorName: profile.displayName,
                authorAvatar: profile.avatarUrl || '',
                ...payload,
                likesCount: 0,
                createdAt: serverTimestamp(),
              });
              await grantReward(0, 0, 20, 'ثبت خاطره جدید', 'mission_reward');
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, 'memories');
            }
          }}
          onToggleLike={async (mem) => {
            try {
              const likeRef = doc(db, 'memories', mem.id, 'likes', profile.uid);
              const snap = await getDoc(likeRef);
              if (snap.exists()) {
                await deleteDoc(likeRef);
                await updateDoc(doc(db, 'memories', mem.id), { likesCount: Math.max(0, mem.likesCount - 1) });
              } else {
                await setDoc(likeRef, { userId: profile.uid, createdAt: serverTimestamp() });
                await updateDoc(doc(db, 'memories', mem.id), { likesCount: mem.likesCount + 1 });
              }
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `memories/${mem.id}`);
            }
          }}
          onDeleteMemory={async (id) => {
            try {
              await deleteDoc(doc(db, 'memories', id));
            } catch (err) {
              handleFirestoreError(err, OperationType.DELETE, `memories/${id}`);
            }
          }}
          onToggleHomeDisplay={async (mem) => {
            try {
              await updateDoc(doc(db, 'memories', mem.id), { showInHome: !mem.showInHome });
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `memories/${mem.id}`);
            }
          }}
          onBack={() => navigate('home')}
        />
      )}

      {page === 'games' && (
        <GamesArena
          profile={profile}
          gameRooms={gameRooms}
          activeRoom={activeGameRoom}
          onCreateRoom={(gameType) => socketRef.current?.emit('game:create_room', { gameType })}
          onJoinRoom={(roomId) => socketRef.current?.emit('game:join_room', roomId)}
          onRoomAction={(roomId, action, value) => socketRef.current?.emit('game:action', { roomId, action, value })}
          onLeaveRoom={(roomId) => {
            socketRef.current?.emit('game:leave_room', roomId);
            setActiveGameRoom(null);
          }}
          onRecordWin={async (gameType, rewardCoins, opponentName, won) => {
            try {
              await addDoc(collection(db, 'game_matches'), {
                player1Id: profile.uid,
                player1Name: profile.displayName,
                player2Id: 'opponent',
                player2Name: opponentName,
                gameType,
                winnerId: won ? profile.uid : 'opponent',
                rewardCoins,
                createdAt: serverTimestamp(),
              });
              await updateDoc(doc(db, 'users_public', profile.uid), {
                coins: profile.coins + rewardCoins,
                xp: profile.xp + (won ? 40 : 15),
                gamesWon: (profile.gamesWon || 0) + (won ? 1 : 0),
                updatedAt: serverTimestamp(),
              });
              if (won) playFx('win', soundEnabled);
              else playFx('coin', soundEnabled);
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, 'game_matches');
            }
          }}
          onBack={() => navigate('home')}
        />
      )}

      {page === 'store' && (
        <StorePage
          profile={profile}
          items={storeItems}
          onBuyItem={async (item) => {
            if (profile.diamonds < item.priceDiamonds) throw new Error('الماس کافی نیست!');
            if (profile.coins < item.priceCoins) throw new Error('سکه کافی نیست!');
            try {
              const owned = Array.from(new Set([...(profile.ownedItems || []), item.id]));
              await updateDoc(doc(db, 'users_public', profile.uid), {
                diamonds: profile.diamonds - item.priceDiamonds,
                coins: profile.coins - item.priceCoins,
                ownedItems: owned,
                badge: item.category === 'vip' ? item.title : profile.badge || '',
                updatedAt: serverTimestamp(),
              });
              await addDoc(collection(db, 'wallet_transactions'), {
                userId: profile.uid,
                type: 'purchase',
                currency: item.priceDiamonds > 0 ? 'diamonds' : 'coins',
                amount: -(item.priceDiamonds > 0 ? item.priceDiamonds : item.priceCoins),
                description: `خرید از فروشگاه: ${item.title}`,
                createdAt: serverTimestamp(),
              });
              playFx('coin', soundEnabled);
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `users_public/${profile.uid}`);
            }
          }}
          onBack={() => navigate('home')}
        />
      )}

      {page === 'gifts' && (
        <GiftsPage
          profile={profile}
          allUsers={allUsers}
          gifts={gifts}
          onSendGift={async (receiver, itemTitle, diamondValue, message) => {
            if (profile.diamonds < diamondValue) throw new Error('الماس کافی ندارید!');
            try {
              await addDoc(collection(db, 'gifts'), {
                senderId: profile.uid,
                senderName: profile.displayName,
                receiverId: receiver.uid,
                receiverName: receiver.displayName,
                itemTitle,
                diamondValue,
                message,
                status: 'sent',
                createdAt: serverTimestamp(),
              });
              await grantReward(0, -diamondValue, 25, `ارسال هدیه به ${receiver.displayName}`, 'gift_sent');
              await addDoc(collection(db, 'notifications'), {
                userId: receiver.uid,
                type: 'gift',
                title: `هدیه جدید از ${profile.displayName}`,
                body: `${itemTitle} (💎 ${diamondValue} الماس)`,
                isRead: false,
                createdAt: serverTimestamp(),
              });
              socketRef.current?.emit('notify:user', {
                targetUserId: receiver.uid,
                type: 'gift',
                title: `هدیه جدید از ${profile.displayName}`,
                body: itemTitle,
              });
              playFx('gift', soundEnabled);
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, 'gifts');
            }
          }}
          onClaimGift={async (gift) => {
            try {
              await updateDoc(doc(db, 'gifts', gift.id), { status: 'claimed' });
              await grantReward(0, gift.diamondValue, 20, `دریافت هدیه از ${gift.senderName}`, 'gift_claimed');
              playFx('gift', soundEnabled);
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `gifts/${gift.id}`);
            }
          }}
          onBack={() => navigate('home')}
        />
      )}

      {page === 'wallet' && (
        <WalletPage
          profile={profile}
          transactions={walletTxs}
          onClaimDailyBonus={async () => {
            const todayKey = `jp_daily_${profile.uid}_${new Date().toISOString().slice(0, 10)}`;
            if (localStorage.getItem(todayKey)) {
              throw new Error('پاداش امروز قبلاً دریافت شده است');
            }
            await grantReward(100, 5, 30, 'پاداش ورود روزانه به شهر', 'daily_bonus');
            localStorage.setItem(todayKey, '1');
            playFx('coin', soundEnabled);
          }}
          onBack={() => navigate('home')}
        />
      )}

      {page === 'leaderboard' && (
        <LeaderboardPage
          users={allUsers}
          groups={groups}
          onViewProfile={(u) => {
            setViewedProfile(u);
            setPage('profile');
          }}
          onBack={() => navigate('home')}
        />
      )}

      {page === 'missions' && (
        <MissionsPage
          profile={profile}
          missions={missions}
          claimedIds={claimedMissions}
          onClaimMission={async (m) => {
            if (claimedMissions.includes(m.id)) return;
            await grantReward(m.rewardCoins, 0, m.rewardXp, `پاداش مأموریت: ${m.title}`, 'mission_reward');
            setClaimedMissions((prev) => [...prev, m.id]);
            playFx('win', soundEnabled);
          }}
          onBack={() => navigate('home')}
        />
      )}

      {page === 'profile' && (
        <ProfilePage
          viewedUser={viewedProfile || profile}
          isOwnProfile={!viewedProfile || viewedProfile.uid === profile.uid}
          onUpdateProfile={async (displayName, bio) => {
            try {
              await updateDoc(doc(db, 'users_public', profile.uid), {
                displayName,
                bio,
                updatedAt: serverTimestamp(),
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `users_public/${profile.uid}`);
            }
          }}
          onOpenDM={(target) => {
            const pairId = [profile.uid, target.uid].sort().join('_');
            setChatTab('dm');
            setChatRoomId(`dm:${pairId}`);
            setChatRoomTitle(`گفت‌وگو با ${target.displayName}`);
            setDmTarget(target);
            setPage('chat');
          }}
          onOpenAlbum={() => navigate('album')}
          onBack={() => navigate('home')}
        />
      )}

      {page === 'settings' && privateSettings && (
        <SettingsPage
          privateSettings={privateSettings}
          appUpdates={appUpdates}
          onSaveSettings={async (next) => {
            try {
              await updateDoc(doc(db, 'users_private', profile.uid), {
                ...next,
                updatedAt: serverTimestamp(),
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `users_private/${profile.uid}`);
            }
          }}
          onSignOut={() => signOut(auth)}
          onBack={() => navigate('home')}
        />
      )}

      {page === 'admin' && isAdmin && (
        <AdminPanel
          initialTab={adminTab}
          currentUid={profile.uid}
          allUsers={allUsers}
          onlinePlayers={onlinePlayers}
          groups={groups}
          reports={reports}
          storeItems={storeItems}
          missions={missions}
          announcements={announcements}
          appUpdates={appUpdates}
          onAdjustUser={async (uid, patch) => {
            try {
              await updateDoc(doc(db, 'users_public', uid), {
                ...patch,
                updatedAt: serverTimestamp(),
              });
              if (patch.isBanned) {
                socketRef.current?.emit('admin:ban_kick', uid);
              }
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `users_public/${uid}`);
            }
          }}
          onGrantWallet={async (target, diamondsDelta, coinsDelta, reason) => {
            const dDelta = Math.trunc(diamondsDelta);
            const cDelta = Math.trunc(coinsDelta);
            try {
              await updateDoc(doc(db, 'users_public', target.uid), {
                diamonds: Math.max(0, target.diamonds + dDelta),
                coins: Math.max(0, target.coins + cDelta),
                updatedAt: serverTimestamp(),
              });
              if (dDelta !== 0) {
                await addDoc(collection(db, 'wallet_transactions'), {
                  userId: target.uid,
                  type: 'admin_grant',
                  currency: 'diamonds',
                  amount: dDelta,
                  description: reason.slice(0, 150),
                  createdAt: serverTimestamp(),
                });
              }
              if (cDelta !== 0) {
                await addDoc(collection(db, 'wallet_transactions'), {
                  userId: target.uid,
                  type: 'admin_grant',
                  currency: 'coins',
                  amount: cDelta,
                  description: reason.slice(0, 150),
                  createdAt: serverTimestamp(),
                });
              }
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `users_public/${target.uid}`);
            }
          }}
          onDeleteGroup={async (groupId) => {
            try {
              await deleteDoc(doc(db, 'groups', groupId));
            } catch (err) {
              handleFirestoreError(err, OperationType.DELETE, `groups/${groupId}`);
            }
          }}
          onResolveReport={async (report, action, delMsg) => {
            try {
              await updateDoc(doc(db, 'reports', report.id), {
                status: action,
                updatedAt: serverTimestamp(),
              });
              if (delMsg && report.messageId) {
                await deleteDoc(doc(db, 'messages', report.messageId)).catch(() => {});
              }
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `reports/${report.id}`);
            }
          }}
          onSaveStoreItem={async (item) => {
            try {
              await addDoc(collection(db, 'store_items'), {
                ...item,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, 'store_items');
            }
          }}
          onToggleStoreItem={async (id, isActive) => {
            try {
              await updateDoc(doc(db, 'store_items', id), {
                isActive,
                updatedAt: serverTimestamp(),
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.UPDATE, `store_items/${id}`);
            }
          }}
          onDeleteStoreItem={async (id) => {
            try {
              await deleteDoc(doc(db, 'store_items', id));
            } catch (err) {
              handleFirestoreError(err, OperationType.DELETE, `store_items/${id}`);
            }
          }}
          onCreateMission={async (mission) => {
            try {
              await addDoc(collection(db, 'missions'), {
                ...mission,
                createdAt: serverTimestamp(),
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, 'missions');
            }
          }}
          onDeleteMission={async (id) => {
            try {
              await deleteDoc(doc(db, 'missions', id));
            } catch (err) {
              handleFirestoreError(err, OperationType.DELETE, `missions/${id}`);
            }
          }}
          onPublishAnnouncement={async (title, body, priority) => {
            try {
              await addDoc(collection(db, 'announcements'), {
                title,
                body,
                authorName: 'پریا چشم‌رنگی',
                priority,
                createdAt: serverTimestamp(),
              });
              socketRef.current?.emit('admin:announce', { title, body, priority });
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, 'announcements');
            }
          }}
          onDeleteAnnouncement={async (id) => {
            try {
              await deleteDoc(doc(db, 'announcements', id));
            } catch (err) {
              handleFirestoreError(err, OperationType.DELETE, `announcements/${id}`);
            }
          }}
          onPublishUpdate={async (version, title, notes) => {
            try {
              await addDoc(collection(db, 'app_updates'), {
                version,
                title,
                notes,
                publishedBy: 'پریا چشم‌رنگی',
                createdAt: serverTimestamp(),
              });
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, 'app_updates');
            }
          }}
          onDeleteUpdate={async (id) => {
            try {
              await deleteDoc(doc(db, 'app_updates', id));
            } catch (err) {
              handleFirestoreError(err, OperationType.DELETE, `app_updates/${id}`);
            }
          }}
          onBack={() => navigate('home')}
        />
      )}

      {/* Notifications & Announcements Drawer */}
      {showNotifDrawer && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end" dir="rtl">
          <div className="city-glass w-full max-w-md h-full p-5 flex flex-col gap-4 overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Bell className="w-5 h-5 text-pink-400" />
                <span>اعلان‌ها و اطلاعیه‌های شهر</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowNotifDrawer(false)}
                className="p-2 rounded-xl bg-white/10 min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {announcements.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-amber-300 flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5" /> اطلاعیه‌های رسمی مدیریت پریا
                </div>
                {announcements.map((a) => (
                  <div key={a.id} className="p-3 rounded-2xl bg-amber-500/15 border border-amber-400/40 space-y-1">
                    <div className="text-xs font-extrabold text-amber-200">{a.title}</div>
                    <p className="text-xs text-purple-100">{a.body}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-pink-300">اعلان‌های شما</span>
                {unreadNotifs > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      const unread = notifications.filter((n) => !n.isRead);
                      for (const n of unread) {
                        await updateDoc(doc(db, 'notifications', n.id), { isRead: true }).catch(() => {});
                      }
                    }}
                    className="text-[11px] text-emerald-300 hover:underline"
                  >
                    خواندن همه
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-purple-200/70">اعلان جدیدی وجود ندارد.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-3 rounded-2xl border text-xs space-y-1 ${
                      n.isRead ? 'bg-black/30 border-white/10 opacity-75' : 'bg-pink-600/20 border-pink-400/45'
                    }`}
                  >
                    <div className="font-bold text-white">{n.title}</div>
                    <div className="text-purple-200">{n.body}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Android Bottom Thumb Navigation (<= 15% sticky height cap) */}
      {page !== 'city' && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#130626]/95 backdrop-blur-md border-t border-pink-500/35 grid grid-cols-5 items-center">
          <button
            type="button"
            onClick={() => navigate('home')}
            className={`flex flex-col items-center justify-center gap-0.5 h-full ${page === 'home' ? 'text-pink-400' : 'text-purple-200/80'}`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] font-bold">خانه</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('city')}
            className="flex flex-col items-center justify-center gap-0.5 h-full text-purple-200/80"
          >
            <MapPin className="w-5 h-5" />
            <span className="text-[10px] font-bold">شهر</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('chat')}
            className={`flex flex-col items-center justify-center gap-0.5 h-full ${page === 'chat' ? 'text-pink-400' : 'text-purple-200/80'}`}
          >
            <MessageCircle className="w-5 h-5" />
            <span className="text-[10px] font-bold">چت</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('games')}
            className={`flex flex-col items-center justify-center gap-0.5 h-full ${page === 'games' ? 'text-pink-400' : 'text-purple-200/80'}`}
          >
            <Gamepad2 className="w-5 h-5" />
            <span className="text-[10px] font-bold">بازی‌ها</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('profile')}
            className={`flex flex-col items-center justify-center gap-0.5 h-full ${page === 'profile' ? 'text-pink-400' : 'text-purple-200/80'}`}
          >
            <UserIcon className="w-5 h-5" />
            <span className="text-[10px] font-bold">پروفایل</span>
          </button>
        </nav>
      )}
    </div>
  );
}
