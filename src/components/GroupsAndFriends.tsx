import React, { useState } from 'react';
import {
  Check,
  Key,
  Lock,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ASSETS } from '../constants/gameData';
import { Friendship, GroupItem, UserPublic } from '../types';

interface GroupsPageProps {
  profile: UserPublic;
  groups: GroupItem[];
  onCreateGroup: (name: string, description: string, isPrivate: boolean, accentTheme: GroupItem['accentTheme']) => Promise<void>;
  onJoinGroup: (group: GroupItem) => Promise<void>;
  onJoinByCode: (code: string) => Promise<void>;
  onOpenGroupChat: (group: GroupItem) => void;
  onDeleteGroup: (groupId: string) => Promise<void>;
  onBack: () => void;
}

export const GroupsPage: React.FC<GroupsPageProps> = ({
  profile,
  groups,
  onCreateGroup,
  onJoinGroup,
  onJoinByCode,
  onOpenGroupChat,
  onDeleteGroup,
  onBack,
}) => {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [theme, setTheme] = useState<GroupItem['accentTheme']>('rose');
  const [inviteCode, setInviteCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      await onCreateGroup(name.trim(), desc.trim() || 'اتاق گفت‌وگوی دوستانه', isPrivate, theme);
      setName('');
      setDesc('');
      setNotice('گروه با موفقیت ساخته شد!');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d051a] p-4 sm:p-6 pb-24" dir="rtl">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-purple-300" />
            <span>گروه‌ها و اتاق‌های گفتگو</span>
          </h2>
          <button type="button" onClick={onBack} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold min-h-[44px]">
            بازگشت
          </button>
        </div>

        {notice && <div className="city-glass rounded-2xl p-3 text-xs text-emerald-300 font-bold">{notice}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Create & Join by Code */}
          <div className="lg:col-span-5 space-y-4">
            <form onSubmit={handleCreate} className="city-glass rounded-3xl p-5 space-y-3">
              <h3 className="text-base font-bold text-pink-300 flex items-center gap-1.5">
                <Plus className="w-4 h-4" />
                <span>ساخت گروه جدید</span>
              </h3>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="نام گروه..."
                maxLength={50}
                className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none min-h-[44px]"
              />
              <textarea
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="توضیحات گروه..."
                maxLength={200}
                rows={2}
                className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
              />
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs text-purple-100 cursor-pointer">
                  <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} className="w-4 h-4 accent-pink-500" />
                  <span>گروه خصوصی (فقط با کد دعوت)</span>
                </label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as GroupItem['accentTheme'])}
                  className="bg-black/50 border border-pink-400/35 rounded-xl px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="rose">صورتی نئونی</option>
                  <option value="amethyst">بنفش</option>
                  <option value="gold">طلایی</option>
                  <option value="indigo">سرمه‌ای</option>
                </select>
              </div>
              <button type="submit" disabled={busy} className="neon-cta-pink w-full py-3 rounded-xl font-bold text-sm min-h-[46px]">
                {busy ? 'در حال ساخت...' : 'ایجاد گروه'}
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!inviteCode.trim()) return;
                await onJoinByCode(inviteCode.trim().toUpperCase());
                setInviteCode('');
              }}
              className="city-glass rounded-3xl p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                <Key className="w-4 h-4" />
                <span>عضویت با کد اختصاصی</span>
              </h3>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="کد دعوت مثلاً JP74A1"
                  dir="ltr"
                  className="flex-1 bg-black/45 border border-pink-400/35 rounded-xl px-3 py-2.5 text-sm text-white outline-none text-left min-h-[44px]"
                />
                <button type="submit" className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold min-h-[44px]">
                  ورود
                </button>
              </div>
            </form>
          </div>

          {/* Groups List */}
          <div className="lg:col-span-7 space-y-3">
            {groups.length === 0 ? (
              <div className="city-glass rounded-3xl p-8 text-center text-sm text-purple-200/70">
                هنوز گروهی ساخته نشده است. اولین گروه را بسازید!
              </div>
            ) : (
              groups.map((g) => (
                <div key={g.id} className="city-glass rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-extrabold text-white">{g.name}</h4>
                      {g.isPrivate && <Lock className="w-3.5 h-3.5 text-amber-300" />}
                    </div>
                    <p className="text-xs text-purple-200/80">{g.description}</p>
                    <div className="text-[11px] text-pink-300 flex items-center gap-2 tabular-nums">
                      <span>مدیر: {g.ownerName}</span>
                      <span>·</span>
                      <span>{g.memberCount} عضو</span>
                      <span>·</span>
                      <span>کد: {g.inviteCode}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onJoinGroup(g).then(() => onOpenGroupChat(g))}
                      className="neon-cta-pink px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 min-h-[42px]"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>ورود و چت</span>
                    </button>
                    {g.ownerId === profile.uid && (
                      <button
                        type="button"
                        onClick={() => onDeleteGroup(g.id)}
                        className="p-2.5 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-400/30 text-rose-200 min-h-[42px] min-w-[42px] flex items-center justify-center"
                        title="حذف گروه"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface FriendsPageProps {
  profile: UserPublic;
  allUsers: UserPublic[];
  friendships: Friendship[];
  onSendRequest: (target: UserPublic) => Promise<void>;
  onRespondRequest: (friendshipId: string, accept: boolean) => Promise<void>;
  onRemoveFriend: (friendshipId: string) => Promise<void>;
  onOpenDM: (target: UserPublic) => void;
  onViewProfile: (target: UserPublic) => void;
  onBack: () => void;
}

export const FriendsPage: React.FC<FriendsPageProps> = ({
  profile,
  allUsers,
  friendships,
  onSendRequest,
  onRespondRequest,
  onRemoveFriend,
  onOpenDM,
  onViewProfile,
  onBack,
}) => {
  const [search, setSearch] = useState('');

  const incoming = friendships.filter((f) => f.status === 'pending' && f.recipientId === profile.uid);
  const accepted = friendships.filter((f) => f.status === 'accepted');

  const getRelation = (uid: string) =>
    friendships.find((f) => f.participants.includes(uid));

  const filteredUsers = allUsers.filter(
    (u) =>
      u.uid !== profile.uid &&
      (u.displayName.toLowerCase().includes(search.toLowerCase()) ||
        u.username.toLowerCase().includes(search.toLowerCase()) ||
        u.shortId.includes(search))
  );

  return (
    <div className="min-h-screen bg-[#0d051a] p-4 sm:p-6 pb-24" dir="rtl">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-emerald-300" />
            <span>دوستان و شهروندان</span>
          </h2>
          <button type="button" onClick={onBack} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold min-h-[44px]">
            بازگشت
          </button>
        </div>

        {/* Incoming Requests */}
        {incoming.length > 0 && (
          <div className="city-glass rounded-3xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-amber-300">درخواست‌های دوستی جدید</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {incoming.map((req) => (
                <div key={req.id} className="p-3 rounded-2xl bg-black/35 border border-pink-400/30 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <img src={req.requesterAvatar || ASSETS.avatarParia} alt={req.requesterName} className="w-10 h-10 rounded-full object-cover" referrerPolicy="no-referrer" />
                    <span className="text-sm font-bold text-white">{req.requesterName}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onRespondRequest(req.id, true)}
                      className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 min-h-[40px] min-w-[40px] flex items-center justify-center"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondRequest(req.id, false)}
                      className="p-2 rounded-xl bg-rose-700 hover:bg-rose-600 min-h-[40px] min-w-[40px] flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Active Friends */}
        <div className="city-glass rounded-3xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-pink-300">دوستان من ({accepted.length})</h3>
          {accepted.length === 0 ? (
            <p className="text-xs text-purple-200/70">هنوز دوستی اضافه نکرده‌اید. از لیست شهروندان پایین درخواست بفرستید!</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {accepted.map((fr) => {
                const otherUid = fr.requesterId === profile.uid ? fr.recipientId : fr.requesterId;
                const otherUser = allUsers.find((u) => u.uid === otherUid);
                const otherName = otherUser?.displayName || (fr.requesterId === profile.uid ? fr.recipientName : fr.requesterName);
                const otherAvatar = otherUser?.avatarUrl || ASSETS.avatarParia;
                return (
                  <div key={fr.id} className="p-3 rounded-2xl bg-black/35 border border-white/10 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img src={otherAvatar} alt={otherName} className="w-11 h-11 rounded-full object-cover shrink-0" referrerPolicy="no-referrer" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">{otherName}</div>
                        <div className="text-[11px] text-emerald-300">{otherUser?.isOnline ? 'آنلاین' : 'آفلاین'}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {otherUser && (
                        <>
                          <button type="button" onClick={() => onOpenDM(otherUser)} className="p-2 rounded-xl bg-pink-600/70 hover:bg-pink-500 min-h-[40px] min-w-[40px] flex items-center justify-center" title="چت خصوصی">
                            <MessageCircle className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => onViewProfile(otherUser)} className="px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold min-h-[40px]">
                            پروفایل
                          </button>
                        </>
                      )}
                      <button type="button" onClick={() => onRemoveFriend(fr.id)} className="p-2 rounded-xl bg-rose-950/70 hover:bg-rose-900 text-rose-300 min-h-[40px] min-w-[40px] flex items-center justify-center" title="حذف دوست">
                        <UserMinus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Search & Add Citizens */}
        <div className="city-glass rounded-3xl p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-pink-300 absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جست‌وجوی کاربران با نام، نام کاربری یا شناسه..."
              className="w-full bg-black/45 border border-pink-400/35 rounded-xl pr-10 pl-3 py-2.5 text-sm text-white outline-none min-h-[44px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredUsers.map((u) => {
              const rel = getRelation(u.uid);
              return (
                <div key={u.uid} className="p-3 rounded-2xl bg-black/35 border border-white/10 flex items-center justify-between gap-2">
                  <button type="button" onClick={() => onViewProfile(u)} className="flex items-center gap-2.5 text-right min-w-0">
                    <img src={u.avatarUrl || ASSETS.avatarParia} alt={u.displayName} className="w-10 h-10 rounded-full object-cover shrink-0" referrerPolicy="no-referrer" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{u.displayName}</div>
                      <div className="text-[11px] text-purple-200/70 tabular-nums">سطح {u.level} · #{u.shortId}</div>
                    </div>
                  </button>
                  {!rel ? (
                    <button
                      type="button"
                      onClick={() => onSendRequest(u)}
                      className="neon-cta-pink px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 min-h-[40px] shrink-0"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>دوستی</span>
                    </button>
                  ) : (
                    <span className="text-[11px] font-bold text-pink-300 shrink-0">
                      {rel.status === 'accepted' ? 'دوست شما' : rel.status === 'pending' ? 'در انتظار' : 'رد شده'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
