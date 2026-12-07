import React, { useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Coins,
  Crown,
  Flag,
  Gem,
  Megaphone,
  Plus,
  Rocket,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Target,
  Trash2,
  Users,
} from 'lucide-react';
import { auth } from '../firebase';
import {
  AnnouncementItem,
  AppUpdateItem,
  GroupItem,
  MissionItem,
  OnlinePlayer,
  ReportItem,
  StoreItem,
  UserPublic,
} from '../types';

export type AdminTabId = 'users' | 'groups' | 'reports' | 'store' | 'missions' | 'announce' | 'updates';

interface AdminPanelProps {
  initialTab?: AdminTabId;
  currentUid: string;
  allUsers: UserPublic[];
  onlinePlayers: OnlinePlayer[];
  groups: GroupItem[];
  reports: ReportItem[];
  storeItems: StoreItem[];
  missions: MissionItem[];
  announcements: AnnouncementItem[];
  appUpdates: AppUpdateItem[];
  onAdjustUser: (uid: string, patch: Partial<UserPublic>) => Promise<void>;
  onGrantWallet: (target: UserPublic, diamondsDelta: number, coinsDelta: number, reason: string) => Promise<void>;
  onDeleteGroup: (groupId: string) => Promise<void>;
  onResolveReport: (report: ReportItem, action: 'resolved' | 'dismissed', deleteMessage: boolean) => Promise<void>;
  onSaveStoreItem: (item: Omit<StoreItem, 'id'>) => Promise<void>;
  onToggleStoreItem: (id: string, isActive: boolean) => Promise<void>;
  onDeleteStoreItem: (id: string) => Promise<void>;
  onCreateMission: (mission: Omit<MissionItem, 'id'>) => Promise<void>;
  onDeleteMission: (id: string) => Promise<void>;
  onPublishAnnouncement: (title: string, body: string, priority: 'normal' | 'urgent') => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
  onPublishUpdate: (version: string, title: string, notes: string) => Promise<void>;
  onDeleteUpdate: (id: string) => Promise<void>;
  onBack: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  initialTab = 'users',
  currentUid,
  allUsers,
  onlinePlayers,
  groups,
  reports,
  storeItems,
  missions,
  announcements,
  appUpdates,
  onAdjustUser,
  onGrantWallet,
  onDeleteGroup,
  onResolveReport,
  onSaveStoreItem,
  onToggleStoreItem,
  onDeleteStoreItem,
  onCreateMission,
  onDeleteMission,
  onPublishAnnouncement,
  onDeleteAnnouncement,
  onPublishUpdate,
  onDeleteUpdate,
  onBack,
}) => {
  const [tab, setTab] = useState<AdminTabId>(initialTab);
  const [serverStats, setServerStats] = useState<{ onlineCount: number; cityWalkers: number; activeGameRooms: number } | null>(null);
  const [notice, setNotice] = useState('');

  // User search & custom grant
  const [userSearch, setUserSearch] = useState('');
  const [grantDiamonds, setGrantDiamonds] = useState(100);
  const [grantCoins, setGrantCoins] = useState(1000);
  const [confirmBanUid, setConfirmBanUid] = useState<string | null>(null);

  // Store Form
  const [itemTitle, setItemTitle] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemCat, setItemCat] = useState<StoreItem['category']>('gift');
  const [itemIcon, setItemIcon] = useState('gift');
  const [itemDiamonds, setItemDiamonds] = useState(15);
  const [itemCoins, setItemCoins] = useState(0);

  // Mission Form
  const [mTitle, setMTitle] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mCadence, setMCadence] = useState<'daily' | 'weekly'>('daily');
  const [mActionKey, setMActionKey] = useState<MissionItem['actionKey']>('chat');
  const [mTarget, setMTarget] = useState(3);
  const [mCoins, setMCoins] = useState(150);
  const [mXp, setMXp] = useState(50);

  // Announcement Form
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annUrgent, setAnnUrgent] = useState(false);

  // Update Form
  const latestVersion = appUpdates[0]?.version || '1.0.0';
  const [updVersion, setUpdVersion] = useState('1.1.0');
  const [updTitle, setUpdTitle] = useState('');
  const [updNotes, setUpdNotes] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    (async () => {
      try {
        const token = await auth.currentUser?.getIdToken();
        if (!token) return;
        const res = await fetch('/api/server-stats', { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) setServerStats(await res.json());
      } catch {
        // Ignore transient stats error
      }
    })();
  }, [tab]);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3200);
  };

  const filteredUsers = allUsers.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.displayName.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.shortId.toLowerCase().includes(q)
    );
  });

  const onlineUidSet = new Set(onlinePlayers.map((p) => p.uid));

  return (
    <div className="min-h-screen bg-[#0d051a] p-4 sm:p-6 pb-24" dir="rtl">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Creator Admin Header matching Reference */}
        <div className="city-glass rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 border-2 border-amber-400/60 shadow-[0_0_30px_rgba(251,191,36,0.2)]">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 via-pink-500 to-purple-600 flex items-center justify-center shadow-lg">
              <ShieldCheck className="w-7 h-7 text-white" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
                <span>پنل مدیریت سازنده: پریا چشم‌رنگی</span>
                <Crown className="w-5 h-5 text-amber-300" />
              </h2>
              <p className="text-xs text-amber-200 flex flex-wrap items-center gap-2">
                <span>نام مدیر: paria</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-300 font-bold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> پنل فعال است
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-pink-200">نسخه بازی: {latestVersion}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold min-h-[42px]"
          >
            بازگشت به شهر
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="city-glass rounded-2xl p-4">
            <div className="text-xs text-purple-200">کل کاربران</div>
            <div className="text-2xl font-extrabold text-white tabular-nums">{allUsers.length.toLocaleString('fa-IR')}</div>
          </div>
          <div className="city-glass rounded-2xl p-4">
            <div className="text-xs text-purple-200">کاربران آنلاین</div>
            <div className="text-2xl font-extrabold text-emerald-300 tabular-nums">
              {(serverStats?.onlineCount ?? onlinePlayers.length).toLocaleString('fa-IR')}
            </div>
          </div>
          <div className="city-glass rounded-2xl p-4">
            <div className="text-xs text-purple-200">گروه‌ها</div>
            <div className="text-2xl font-extrabold text-pink-300 tabular-nums">{groups.length.toLocaleString('fa-IR')}</div>
          </div>
          <div className="city-glass rounded-2xl p-4">
            <div className="text-xs text-purple-200">گزارش‌های باز</div>
            <div className="text-2xl font-extrabold text-amber-300 tabular-nums">
              {reports.filter((r) => r.status === 'open').length.toLocaleString('fa-IR')}
            </div>
          </div>
        </div>

        {notice && (
          <div className="city-glass rounded-2xl p-3 text-xs font-bold text-emerald-200 border-emerald-400/50">
            {notice}
          </div>
        )}

        {/* Admin Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'users' as const, label: 'مدیریت کاربران و الماس' },
            { id: 'groups' as const, label: 'مدیریت گروه‌ها' },
            { id: 'reports' as const, label: 'پیام‌های گزارش‌شده' },
            { id: 'store' as const, label: 'مدیریت فروشگاه' },
            { id: 'missions' as const, label: 'مأموریت‌ها' },
            { id: 'announce' as const, label: 'ارسال اطلاعیه' },
            { id: 'updates' as const, label: 'انتشار آپدیت' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border min-h-[42px] transition ${
                tab === t.id
                  ? 'bg-gradient-to-r from-amber-400 to-pink-500 border-amber-200 text-[#1b0836] shadow'
                  : 'bg-white/5 border-white/10 text-purple-100 hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Users & Diamonds */}
        {tab === 'users' && (
          <div className="city-glass rounded-3xl p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end bg-black/30 p-3.5 rounded-2xl border border-white/10">
              <div>
                <label className="block text-[11px] text-purple-200 mb-1">جستجوی کاربر (نام، یوزرنیم یا شناسه)</label>
                <div className="relative">
                  <Search className="w-4 h-4 text-pink-300 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="جستجو..."
                    className="w-full bg-black/50 border border-pink-400/35 rounded-xl pr-9 pl-3 py-2 text-xs text-white outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-sky-300 mb-1">مقدار الماس اعطایی</label>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={grantDiamonds}
                  onChange={(e) => setGrantDiamonds(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full bg-black/50 border border-sky-400/35 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-amber-300 mb-1">مقدار سکه اعطایی</label>
                <input
                  type="number"
                  min={1}
                  max={1000000}
                  value={grantCoins}
                  onChange={(e) => setGrantCoins(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full bg-black/50 border border-amber-400/35 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              {filteredUsers.map((u) => {
                const onlineNow = onlineUidSet.has(u.uid);
                return (
                  <div
                    key={u.uid}
                    className="p-3.5 rounded-2xl bg-black/35 border border-white/10 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="text-sm font-bold text-white flex flex-wrap items-center gap-2">
                        <span>{u.displayName}</span>
                        <span className="text-xs text-pink-300">@{u.username}</span>
                        <span className="text-[11px] text-purple-300/75">#{u.shortId}</span>
                        {u.badge && (
                          <span className="text-[11px] text-amber-300 bg-amber-500/15 border border-amber-400/35 px-2 py-0.5 rounded-lg">
                            {u.badge}
                          </span>
                        )}
                        {onlineNow && <span className="text-[11px] text-emerald-300">آنلاین</span>}
                        {u.isBanned && <span className="text-xs text-rose-400 font-extrabold">(مسدود)</span>}
                      </div>
                      <div className="text-xs text-purple-200 tabular-nums">
                        سطح {u.level} · 💎 {u.diamonds.toLocaleString('fa-IR')} الماس · 🪙 {u.coins.toLocaleString('fa-IR')} سکه
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onGrantWallet(u, grantDiamonds, 0, `هدیه مدیریت پریا (${grantDiamonds} الماس)`).then(() =>
                            showToast(`${grantDiamonds} الماس به ${u.displayName} اضافه شد`)
                          )
                        }
                        className="px-3 py-1.5 rounded-xl bg-sky-600/80 hover:bg-sky-500 text-xs font-bold flex items-center gap-1 min-h-[38px]"
                      >
                        <Gem className="w-3.5 h-3.5" /> +{grantDiamonds} الماس
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onGrantWallet(u, 0, grantCoins, `هدیه مدیریت پریا (${grantCoins} سکه)`).then(() =>
                            showToast(`${grantCoins} سکه به ${u.displayName} اضافه شد`)
                          )
                        }
                        className="px-3 py-1.5 rounded-xl bg-amber-600/80 hover:bg-amber-500 text-xs font-bold flex items-center gap-1 min-h-[38px]"
                      >
                        <Coins className="w-3.5 h-3.5" /> +{grantCoins} سکه
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAdjustUser(u.uid, {
                            badge: u.badge === 'VIP شهر' ? '' : 'VIP شهر',
                          }).then(() => showToast('نشان ویژه کاربر تغییر یافت'))
                        }
                        className="px-3 py-1.5 rounded-xl bg-purple-700/80 hover:bg-purple-600 text-xs font-bold flex items-center gap-1 min-h-[38px]"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        <span>{u.badge === 'VIP شهر' ? 'حذف VIP' : 'اعطای VIP'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAdjustUser(u.uid, { level: Math.min(999, u.level + 1) }).then(() =>
                            showToast(`سطح ${u.displayName} ارتقا یافت`)
                          )
                        }
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold min-h-[38px]"
                      >
                        +۱ سطح
                      </button>
                      {u.uid === currentUid || u.badge === 'سازنده و مالک' || u.username === 'paria' ? (
                        u.isBanned ? (
                          <button
                            type="button"
                            onClick={() =>
                              onAdjustUser(u.uid, { isBanned: false }).then(() =>
                                showToast('حساب مالک از مسدودی خارج شد')
                              )
                            }
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold flex items-center gap-1 min-h-[38px]"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>رفع مسدودیت مالک</span>
                          </button>
                        ) : (
                          <span className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-1 min-h-[38px]">
                            <Crown className="w-3.5 h-3.5" />
                            <span>حساب مالک (محافظت‌شده)</span>
                          </span>
                        )
                      ) : u.isBanned ? (
                        <button
                          type="button"
                          onClick={() =>
                            onAdjustUser(u.uid, { isBanned: false }).then(() =>
                              showToast('مسدودیت کاربر برداشته شد')
                            )
                          }
                          className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-bold flex items-center gap-1 min-h-[38px]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>رفع مسدودیت</span>
                        </button>
                      ) : confirmBanUid === u.uid ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmBanUid(null);
                              onAdjustUser(u.uid, { isBanned: true }).then(() =>
                                showToast('کاربر مسدود و اخراج شد')
                              );
                            }}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-extrabold min-h-[38px]"
                          >
                            تایید مسدودسازی؟
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmBanUid(null)}
                            className="px-2.5 py-1.5 rounded-xl bg-white/10 text-xs font-bold min-h-[38px]"
                          >
                            لغو
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmBanUid(u.uid)}
                          className="px-3 py-1.5 rounded-xl bg-rose-800 hover:bg-rose-700 text-xs font-bold flex items-center gap-1 min-h-[38px]"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>مسدودسازی</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 2: Groups */}
        {tab === 'groups' && (
          <div className="city-glass rounded-3xl p-4 sm:p-5 space-y-3">
            {groups.length === 0 ? (
              <p className="text-xs text-purple-200/70">گروهی ایجاد نشده است.</p>
            ) : (
              groups.map((g) => (
                <div key={g.id} className="p-3.5 rounded-2xl bg-black/35 border border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-white flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-purple-300" />
                      <span>{g.name}</span>
                    </div>
                    <div className="text-xs text-purple-200/80">
                      مدیر: {g.ownerName} · {g.memberCount} عضو · کد دعوت: {g.inviteCode}
                    </div>
                    {g.description && <div className="text-xs text-purple-100/70 mt-0.5">{g.description}</div>}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteGroup(g.id).then(() => showToast('گروه حذف شد'))}
                    className="px-3.5 py-2 rounded-xl bg-rose-800 hover:bg-rose-700 text-xs font-bold flex items-center gap-1 min-h-[40px]"
                  >
                    <Trash2 className="w-4 h-4" /> حذف گروه
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 3: Reports */}
        {tab === 'reports' && (
          <div className="city-glass rounded-3xl p-4 sm:p-5 space-y-3">
            {reports.length === 0 ? (
              <p className="text-xs text-purple-200/70">پیام گزارش‌شده‌ای ثبت نشده است.</p>
            ) : (
              reports.map((r) => (
                <div key={r.id} className="p-4 rounded-2xl bg-black/35 border border-pink-400/25 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-amber-300 flex items-center gap-1.5">
                      <Flag className="w-3.5 h-3.5" /> گزارش‌دهنده: {r.reporterName} علیه {r.targetUserName}
                    </span>
                    <span className="text-pink-300 font-bold">
                      {r.status === 'open' ? 'در انتظار بررسی' : r.status === 'resolved' ? 'بررسی و حذف شد' : 'رد شد'}
                    </span>
                  </div>
                  <p className="text-xs text-white bg-black/45 p-2.5 rounded-xl">متن پیام: «{r.messageText}»</p>
                  <p className="text-xs text-purple-200">علت گزارش: {r.reason}</p>
                  {r.status === 'open' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onResolveReport(r, 'resolved', true).then(() => showToast('پیام حذف و گزارش بسته شد'))}
                        className="px-3 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-xs font-bold"
                      >
                        حذف پیام و تایید تخلف
                      </button>
                      {r.targetUserId !== currentUid && (
                        <button
                          type="button"
                          onClick={() =>
                            onAdjustUser(r.targetUserId, { isBanned: true })
                              .then(() => onResolveReport(r, 'resolved', true))
                              .then(() => showToast('کاربر متخلف مسدود و پیام حذف شد'))
                          }
                          className="px-3 py-2 rounded-xl bg-rose-900 hover:bg-rose-800 border border-rose-400/40 text-xs font-bold"
                        >
                          مسدودسازی کاربر + حذف پیام
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onResolveReport(r, 'dismissed', false).then(() => showToast('گزارش رد شد'))}
                        className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold"
                      >
                        رد گزارش
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 4: Store */}
        {tab === 'store' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!itemTitle.trim()) return;
                await onSaveStoreItem({
                  title: itemTitle.trim(),
                  description: itemDesc.trim() || 'آیتم ویژه فروشگاه',
                  category: itemCat,
                  priceDiamonds: Math.max(0, Number(itemDiamonds) || 0),
                  priceCoins: Math.max(0, Number(itemCoins) || 0),
                  iconKey: itemIcon,
                  isActive: true,
                });
                setItemTitle('');
                setItemDesc('');
                showToast('آیتم جدید به فروشگاه اضافه شد');
              }}
              className="city-glass rounded-3xl p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4" /> افزودن آیتم به فروشگاه
              </h3>
              <input
                type="text"
                required
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
                placeholder="عنوان آیتم..."
                className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3 py-2.5 text-sm text-white outline-none"
              />
              <input
                type="text"
                value={itemDesc}
                onChange={(e) => setItemDesc(e.target.value)}
                placeholder="توضیحات آیتم..."
                className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3 py-2.5 text-sm text-white outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={itemCat}
                  onChange={(e) => setItemCat(e.target.value as StoreItem['category'])}
                  className="bg-black/50 border border-pink-400/35 rounded-xl px-2.5 py-2.5 text-xs text-white"
                >
                  <option value="gift">هدیه</option>
                  <option value="outfit">لباس</option>
                  <option value="furniture">وسایل خانه</option>
                  <option value="frame">قاب عکس</option>
                  <option value="decor">دکوراسیون</option>
                  <option value="vip">VIP</option>
                </select>
                <select
                  value={itemIcon}
                  onChange={(e) => setItemIcon(e.target.value)}
                  className="bg-black/50 border border-pink-400/35 rounded-xl px-2.5 py-2.5 text-xs text-white"
                >
                  <option value="gift">آیکون هدیه</option>
                  <option value="crown">آیکون تاج</option>
                  <option value="gem">آیکون الماس</option>
                  <option value="heart">آیکون قلب</option>
                  <option value="sparkles">آیکون درخشش</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-sky-300 mb-1">قیمت الماس</label>
                  <input
                    type="number"
                    min={0}
                    value={itemDiamonds}
                    onChange={(e) => setItemDiamonds(Number(e.target.value))}
                    className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-amber-300 mb-1">قیمت سکه</label>
                  <input
                    type="number"
                    min={0}
                    value={itemCoins}
                    onChange={(e) => setItemCoins(Number(e.target.value))}
                    className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <button type="submit" className="neon-cta-pink w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1 min-h-[42px]">
                <Plus className="w-4 h-4" /> افزودن به فروشگاه
              </button>
            </form>

            <div className="city-glass rounded-3xl p-5 space-y-2.5 max-h-[460px] overflow-y-auto">
              <h4 className="text-xs font-bold text-purple-200 mb-2">آیتم‌های موجود ({storeItems.length})</h4>
              {storeItems.map((it) => (
                <div key={it.id} className="p-3 rounded-xl bg-black/35 border border-white/10 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{it.title}</div>
                    <div className="text-[11px] text-purple-200/80">💎 {it.priceDiamonds} · 🪙 {it.priceCoins}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onToggleStoreItem(it.id, !it.isActive).then(() =>
                          showToast(it.isActive ? 'آیتم مخفی شد' : 'آیتم فعال شد')
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg font-bold ${
                        it.isActive ? 'bg-emerald-700/70 text-emerald-100' : 'bg-white/10 text-purple-300'
                      }`}
                    >
                      {it.isActive ? 'فعال' : 'غیرفعال'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteStoreItem(it.id).then(() => showToast('آیتم حذف شد'))}
                      className="p-1.5 rounded-lg bg-rose-900/60 text-rose-200 hover:bg-rose-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 5: Missions */}
        {tab === 'missions' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!mTitle.trim()) return;
                await onCreateMission({
                  title: mTitle.trim(),
                  description: mDesc.trim() || 'مأموریت جدید شهر',
                  cadence: mCadence,
                  actionKey: mActionKey,
                  targetCount: Math.max(1, Number(mTarget) || 1),
                  rewardCoins: Math.max(0, Number(mCoins) || 100),
                  rewardXp: Math.max(0, Number(mXp) || 50),
                  isActive: true,
                });
                setMTitle('');
                setMDesc('');
                showToast('مأموریت منتشر شد');
              }}
              className="city-glass rounded-3xl p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-fuchsia-300 flex items-center gap-1.5">
                <Target className="w-4 h-4" /> ساخت مأموریت جدید
              </h3>
              <input
                type="text"
                required
                value={mTitle}
                onChange={(e) => setMTitle(e.target.value)}
                placeholder="عنوان مأموریت..."
                className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3 py-2.5 text-sm text-white outline-none"
              />
              <input
                type="text"
                value={mDesc}
                onChange={(e) => setMDesc(e.target.value)}
                placeholder="توضیحات..."
                className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3 py-2.5 text-sm text-white outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={mCadence}
                  onChange={(e) => setMCadence(e.target.value as 'daily' | 'weekly')}
                  className="bg-black/50 border border-pink-400/35 rounded-xl px-2 py-2.5 text-xs text-white"
                >
                  <option value="daily">روزانه</option>
                  <option value="weekly">هفتگی</option>
                </select>
                <select
                  value={mActionKey}
                  onChange={(e) => setMActionKey(e.target.value as MissionItem['actionKey'])}
                  className="bg-black/50 border border-pink-400/35 rounded-xl px-2 py-2.5 text-xs text-white"
                >
                  <option value="chat">ارسال پیام</option>
                  <option value="game">برد بازی</option>
                  <option value="friend">دوست جدید</option>
                  <option value="login">ورود روزانه</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-purple-200 mb-1">هدف</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={mTarget}
                    onChange={(e) => setMTarget(Number(e.target.value))}
                    className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-2 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-amber-300 mb-1">جایزه سکه</label>
                  <input
                    type="number"
                    min={10}
                    value={mCoins}
                    onChange={(e) => setMCoins(Number(e.target.value))}
                    className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-2 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-pink-300 mb-1">امتیاز XP</label>
                  <input
                    type="number"
                    min={10}
                    value={mXp}
                    onChange={(e) => setMXp(Number(e.target.value))}
                    className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-2 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <button type="submit" className="neon-cta-pink w-full py-2.5 rounded-xl font-bold text-xs min-h-[42px]">
                انتشار مأموریت
              </button>
            </form>

            <div className="city-glass rounded-3xl p-5 space-y-2.5 max-h-[460px] overflow-y-auto">
              <h4 className="text-xs font-bold text-purple-200 mb-2">مأموریت‌های فعال ({missions.length})</h4>
              {missions.map((m) => (
                <div key={m.id} className="p-3 rounded-xl bg-black/35 border border-white/10 flex items-center justify-between text-xs">
                  <span>{m.title} (+{m.rewardCoins} سکه · +{m.rewardXp} XP)</span>
                  <button
                    type="button"
                    onClick={() => onDeleteMission(m.id).then(() => showToast('مأموریت حذف شد'))}
                    className="p-1.5 rounded-lg bg-rose-900/60 text-rose-200 hover:bg-rose-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 6: Announcements */}
        {tab === 'announce' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!annTitle.trim() || !annBody.trim()) return;
                await onPublishAnnouncement(annTitle.trim(), annBody.trim(), annUrgent ? 'urgent' : 'normal');
                setAnnTitle('');
                setAnnBody('');
                showToast('اطلاعیه زنده برای تمام بازیکنان ارسال شد!');
              }}
              className="city-glass rounded-3xl p-5 space-y-3"
            >
              <h3 className="text-base font-bold text-amber-300 flex items-center gap-1.5">
                <Megaphone className="w-5 h-5" /> ارسال اطلاعیه عمومی زنده
              </h3>
              <input
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="تیتر اطلاعیه..."
                className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <textarea
                required
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                placeholder="متن اطلاعیه..."
                rows={4}
                className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
              />
              <label className="flex items-center gap-2 text-xs text-purple-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={annUrgent}
                  onChange={(e) => setAnnUrgent(e.target.checked)}
                  className="w-4 h-4 accent-pink-500"
                />
                <span>اطلاعیه فوری و مهم</span>
              </label>
              <button type="submit" className="neon-cta-pink w-full py-3 rounded-xl font-bold text-sm">
                انتشار زنده اطلاعیه
              </button>
            </form>

            <div className="city-glass rounded-3xl p-5 space-y-2.5 max-h-[420px] overflow-y-auto">
              <h4 className="text-xs font-bold text-purple-200">اطلاعیه‌های منتشرشده ({announcements.length})</h4>
              {announcements.length === 0 ? (
                <p className="text-xs text-purple-200/70">اطلاعیه‌ای ثبت نشده است.</p>
              ) : (
                announcements.map((a) => (
                  <div key={a.id} className="p-3 rounded-xl bg-black/35 border border-white/10 flex items-start justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-amber-200">{a.title}</div>
                      <p className="text-purple-100/80 mt-0.5">{a.body}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteAnnouncement(a.id).then(() => showToast('اطلاعیه حذف شد'))}
                      className="p-1.5 rounded-lg bg-rose-900/60 text-rose-200 hover:bg-rose-700 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 7: App Updates */}
        {tab === 'updates' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!updVersion.trim() || !updTitle.trim() || !updNotes.trim()) return;
                await onPublishUpdate(updVersion.trim(), updTitle.trim(), updNotes.trim());
                setUpdTitle('');
                setUpdNotes('');
                showToast('نسخه جدید منتشر شد!');
              }}
              className="city-glass rounded-3xl p-5 space-y-3"
            >
              <h3 className="text-base font-bold text-pink-300 flex items-center gap-1.5">
                <Rocket className="w-5 h-5" /> مدیریت و انتشار به‌روزرسانی
              </h3>
              <input
                type="text"
                required
                value={updVersion}
                onChange={(e) => setUpdVersion(e.target.value)}
                placeholder="شماره نسخه مثلاً 1.2.0"
                dir="ltr"
                className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3.5 py-2.5 text-sm text-white text-left outline-none"
              />
              <input
                type="text"
                required
                value={updTitle}
                onChange={(e) => setUpdTitle(e.target.value)}
                placeholder="عنوان به‌روزرسانی..."
                className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <textarea
                required
                value={updNotes}
                onChange={(e) => setUpdNotes(e.target.value)}
                placeholder="تغییرات این نسخه..."
                rows={4}
                className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
              />
              <button type="submit" className="neon-cta-pink w-full py-3 rounded-xl font-bold text-sm">
                انتشار رسمی نسخه
              </button>
            </form>

            <div className="city-glass rounded-3xl p-5 space-y-2.5 max-h-[420px] overflow-y-auto">
              <h4 className="text-xs font-bold text-purple-200">تاریخچه نسخه‌های منتشرشده ({appUpdates.length})</h4>
              {appUpdates.length === 0 ? (
                <p className="text-xs text-purple-200/70">نسخه ۱.۰.۰ — نسخه پایه</p>
              ) : (
                appUpdates.map((u) => (
                  <div key={u.id} className="p-3 rounded-xl bg-black/35 border border-white/10 flex items-start justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-pink-300">v{u.version} — {u.title}</div>
                      <p className="text-purple-100/80 mt-0.5">{u.notes}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteUpdate(u.id).then(() => showToast('نسخه حذف شد'))}
                      className="p-1.5 rounded-lg bg-rose-900/60 text-rose-200 hover:bg-rose-700 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
