import React, { useState } from 'react';
import {
  Award,
  Bell,
  Check,
  Crown,
  LogOut,
  Save,
  Settings,
  Sparkles,
  Target,
  Trophy,
  User,
} from 'lucide-react';
import { ASSETS } from '../constants/gameData';
import { AppUpdateItem, GroupItem, MissionItem, UserPrivate, UserPublic } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface LeaderboardProps {
  users: UserPublic[];
  groups: GroupItem[];
  onViewProfile: (u: UserPublic) => void;
  onBack: () => void;
}

export const LeaderboardPage: React.FC<LeaderboardProps> = ({ users, groups, onViewProfile, onBack }) => {
  const [tab, setTab] = useState<'xp' | 'popular' | 'active' | 'groups' | 'diamonds' | 'games'>('xp');

  const sortedUsers = [...users].sort((a, b) => {
    if (tab === 'popular') return (b.friendsCount || 0) - (a.friendsCount || 0);
    if (tab === 'active') return (b.messagesCount || 0) - (a.messagesCount || 0);
    if (tab === 'diamonds') return b.diamonds - a.diamonds;
    if (tab === 'games') return (b.gamesWon || 0) - (a.gamesWon || 0);
    return b.xp - a.xp;
  });

  const sortedGroups = [...groups].sort((a, b) => b.memberCount - a.memberCount);

  const tabs: { id: typeof tab; label: string }[] = [
    { id: 'xp', label: 'کاربران برتر' },
    { id: 'popular', label: 'محبوب‌ترین‌ها' },
    { id: 'active', label: 'فعال‌ترین‌ها' },
    { id: 'groups', label: 'گروه‌های برتر' },
    { id: 'diamonds', label: 'بیشترین الماس' },
    { id: 'games', label: 'برترین بازیکنان' },
  ];

  return (
    <div className="min-h-screen bg-[#0d051a] p-4 sm:p-6 pb-24" dir="rtl">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Trophy className="w-6 h-6 text-yellow-300" />
            <span>رتبه‌بندی واقعی شهر</span>
          </h2>
          <button type="button" onClick={onBack} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold min-h-[42px]">
            بازگشت
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border min-h-[40px] ${
                tab === t.id ? 'bg-pink-600 border-pink-300 text-white' : 'bg-white/5 border-white/10 text-purple-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="city-glass rounded-3xl p-4 space-y-2.5">
          {tab === 'groups' ? (
            sortedGroups.map((g, i) => (
              <div key={g.id} className="p-3 rounded-2xl bg-black/35 border border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-amber-400/20 text-amber-300 font-extrabold text-sm flex items-center justify-center tabular-nums">
                    {i + 1}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-white">{g.name}</div>
                    <div className="text-[11px] text-purple-200/75">مدیر: {g.ownerName}</div>
                  </div>
                </div>
                <span className="text-xs font-bold text-pink-300 tabular-nums">{g.memberCount} عضو</span>
              </div>
            ))
          ) : (
            sortedUsers.slice(0, 30).map((u, i) => (
              <button
                key={u.uid}
                type="button"
                onClick={() => onViewProfile(u)}
                className="w-full p-3 rounded-2xl bg-black/35 hover:bg-pink-500/15 border border-white/10 flex items-center justify-between text-right transition"
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-pink-500/20 text-pink-300 font-extrabold text-sm flex items-center justify-center tabular-nums">
                    {i + 1}
                  </span>
                  <img src={u.avatarUrl || ASSETS.avatarParia} alt={u.displayName} className="w-10 h-10 rounded-full object-cover" referrerPolicy="no-referrer" />
                  <div>
                    <div className="text-sm font-bold text-white flex items-center gap-1">
                      <span>{u.displayName}</span>
                      {u.badge && <Crown className="w-3.5 h-3.5 text-amber-300" />}
                    </div>
                    <div className="text-[11px] text-purple-200/75 tabular-nums">سطح {u.level}</div>
                  </div>
                </div>
                <div className="text-xs font-extrabold text-amber-300 tabular-nums">
                  {tab === 'popular' && `${u.friendsCount || 0} دوست`}
                  {tab === 'active' && `${u.messagesCount || 0} پیام`}
                  {tab === 'diamonds' && `💎 ${u.diamonds}`}
                  {tab === 'games' && `${u.gamesWon || 0} برد`}
                  {tab === 'xp' && `${u.xp} امتیاز`}
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

interface MissionsPageProps {
  profile: UserPublic;
  missions: MissionItem[];
  claimedIds: string[];
  onClaimMission: (m: MissionItem) => Promise<void>;
  onBack: () => void;
}

export const MissionsPage: React.FC<MissionsPageProps> = ({
  profile,
  missions,
  claimedIds,
  onClaimMission,
  onBack,
}) => {
  const getProgress = (m: MissionItem) => {
    if (m.actionKey === 'login') return 1;
    if (m.actionKey === 'chat') return profile.messagesCount || 0;
    if (m.actionKey === 'game') return profile.gamesWon || 0;
    if (m.actionKey === 'friend') return profile.friendsCount || 0;
    return 1;
  };

  return (
    <div className="min-h-screen bg-[#0d051a] p-4 sm:p-6 pb-24" dir="rtl">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Target className="w-6 h-6 text-fuchsia-300" />
            <span>مأموریت‌های روزانه و هفتگی</span>
          </h2>
          <button type="button" onClick={onBack} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold min-h-[42px]">
            بازگشت
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {missions.filter((m) => m.isActive).map((m) => {
            const prog = Math.min(m.targetCount, getProgress(m));
            const completed = prog >= m.targetCount;
            const claimed = claimedIds.includes(m.id);
            return (
              <div key={m.id} className="city-glass rounded-3xl p-5 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-pink-300">{m.cadence === 'daily' ? 'مأموریت روزانه' : 'مأموریت هفتگی'}</span>
                    <span className="text-amber-300 font-bold tabular-nums">🪙 {m.rewardCoins} · ⭐ {m.rewardXp} XP</span>
                  </div>
                  <h3 className="text-base font-extrabold text-white">{m.title}</h3>
                  <p className="text-xs text-purple-200/80">{m.description}</p>
                  <div className="h-2 bg-black/45 rounded-full overflow-hidden mt-2">
                    <div className="h-full bg-pink-500" style={{ width: `${(prog / m.targetCount) * 100}%` }} />
                  </div>
                  <div className="text-[11px] text-purple-200 tabular-nums">{prog} / {m.targetCount}</div>
                </div>
                <button
                  type="button"
                  disabled={!completed || claimed}
                  onClick={() => onClaimMission(m)}
                  className="neon-cta-pink w-full py-2.5 rounded-xl font-bold text-xs min-h-[42px] disabled:opacity-50"
                >
                  {claimed ? 'پاداش دریافت شد ✓' : completed ? 'دریافت جایزه مأموریت' : 'در حال انجام...'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface ProfilePageProps {
  viewedUser: UserPublic;
  isOwnProfile: boolean;
  onUpdateProfile: (displayName: string, bio: string) => Promise<void>;
  onOpenDM?: (u: UserPublic) => void;
  onOpenAlbum: () => void;
  onBack: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  viewedUser,
  isOwnProfile,
  onUpdateProfile,
  onOpenDM,
  onOpenAlbum,
  onBack,
}) => {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(viewedUser.displayName);
  const [bio, setBio] = useState(viewedUser.bio || '');

  return (
    <div className="min-h-screen bg-[#0d051a] p-4 sm:p-6 pb-24" dir="rtl">
      <div className="max-w-3xl mx-auto city-glass rounded-3xl p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <User className="w-6 h-6 text-pink-400" />
            <span>پروفایل شهروند</span>
          </h2>
          <button type="button" onClick={onBack} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold min-h-[42px]">
            بازگشت
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-5">
          <img
            src={viewedUser.avatarUrl || ASSETS.avatarParia}
            alt={viewedUser.displayName}
            className="w-28 h-28 rounded-full object-cover border-4 border-pink-400 shadow-xl"
            referrerPolicy="no-referrer"
          />
          <div className="flex-1 text-center sm:text-right space-y-1.5">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <h3 className="text-2xl font-extrabold text-white">{viewedUser.displayName}</h3>
              {viewedUser.badge && <Crown className="w-5 h-5 text-amber-300" />}
            </div>
            <div className="text-xs text-pink-300">@{viewedUser.username} · شناسه: #{viewedUser.shortId}</div>
            <p className="text-sm text-purple-100/85">{viewedUser.bio || 'شهروند شبانه در دنیای جواد و پریا ❤️'}</p>
            <div className="text-xs text-emerald-300 font-bold">{viewedUser.isOnline ? 'هم‌اکنون آنلاین' : 'آفلاین'}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="p-3 rounded-2xl bg-black/35 border border-white/10">
            <div className="text-xs text-purple-200">سطح</div>
            <div className="text-lg font-extrabold text-amber-300 tabular-nums">Lv.{viewedUser.level}</div>
          </div>
          <div className="p-3 rounded-2xl bg-black/35 border border-white/10">
            <div className="text-xs text-purple-200">امتیاز کل</div>
            <div className="text-lg font-extrabold text-pink-300 tabular-nums">{viewedUser.xp}</div>
          </div>
          <div className="p-3 rounded-2xl bg-black/35 border border-white/10">
            <div className="text-xs text-purple-200">دوستان</div>
            <div className="text-lg font-extrabold text-emerald-300 tabular-nums">{viewedUser.friendsCount || 0}</div>
          </div>
          <div className="p-3 rounded-2xl bg-black/35 border border-white/10">
            <div className="text-xs text-purple-200">نشان‌ها</div>
            <div className="text-xs font-bold text-amber-200 mt-1 flex items-center justify-center gap-1">
              <Award className="w-4 h-4" />
              <span>{viewedUser.badge || 'شهروند فعال'}</span>
            </div>
          </div>
        </div>

        {isOwnProfile ? (
          editing ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await onUpdateProfile(name.trim() || viewedUser.displayName, bio.trim());
                setEditing(false);
              }}
              className="space-y-3 bg-black/30 p-4 rounded-2xl"
            >
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={50}
                className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={200}
                rows={2}
                placeholder="درباره من..."
                className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
              />
              <button type="submit" className="neon-cta-pink px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5">
                <Save className="w-4 h-4" />
                <span>ذخیره تغییرات</span>
              </button>
            </form>
          ) : (
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => setEditing(true)} className="neon-cta-pink px-5 py-2.5 rounded-xl font-bold text-xs min-h-[44px]">
                ویرایش پروفایل
              </button>
              <button type="button" onClick={onOpenAlbum} className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 font-bold text-xs min-h-[44px]">
                آلبوم عکس من
              </button>
            </div>
          )
        ) : (
          onOpenDM && (
            <button type="button" onClick={() => onOpenDM(viewedUser)} className="neon-cta-pink px-6 py-3 rounded-xl font-bold text-sm">
              شروع گفت‌وگوی خصوصی
            </button>
          )
        )}
      </div>
    </div>
  );
};

interface SettingsPageProps {
  privateSettings: UserPrivate;
  appUpdates: AppUpdateItem[];
  onSaveSettings: (next: Partial<UserPrivate>) => Promise<void>;
  onSignOut: () => Promise<void>;
  onBack: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  privateSettings,
  appUpdates,
  onSaveSettings,
  onSignOut,
  onBack,
}) => {
  const [saved, setSaved] = useState(false);

  return (
    <div className="min-h-screen bg-[#0d051a] p-4 sm:p-6 pb-24" dir="rtl">
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Settings className="w-6 h-6 text-purple-200" />
            <span>تنظیمات و نصب اپلیکیشن</span>
          </h2>
          <button type="button" onClick={onBack} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold min-h-[42px]">
            بازگشت
          </button>
        </div>

        <div className="city-glass rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between py-2 border-b border-white/10">
            <span className="text-sm font-bold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-pink-300" />
              <span>اعلان‌های پیام و هدیه</span>
            </span>
            <input
              type="checkbox"
              checked={privateSettings.notificationsEnabled}
              onChange={async (e) => {
                await onSaveSettings({ notificationsEnabled: e.target.checked });
                setSaved(true);
              }}
              className="w-5 h-5 accent-pink-500"
            />
          </div>

          <div className="flex items-center justify-between py-2 border-b border-white/10">
            <span className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>افکت‌های صوتی بازی</span>
            </span>
            <input
              type="checkbox"
              checked={privateSettings.soundEnabled}
              onChange={async (e) => {
                await onSaveSettings({ soundEnabled: e.target.checked });
                setSaved(true);
              }}
              className="w-5 h-5 accent-pink-500"
            />
          </div>

          <div className="flex items-center justify-between py-2">
            <span className="text-sm font-bold text-white">پذیرش درخواست دوستی از شهروندان</span>
            <input
              type="checkbox"
              checked={privateSettings.allowFriendRequests}
              onChange={async (e) => {
                await onSaveSettings({ allowFriendRequests: e.target.checked });
                setSaved(true);
              }}
              className="w-5 h-5 accent-pink-500"
            />
          </div>

          {saved && (
            <div className="text-xs text-emerald-300 font-bold flex items-center gap-1">
              <Check className="w-4 h-4" /> تنظیمات ذخیره شد
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2.5 rounded-xl bg-rose-900/70 hover:bg-rose-800 border border-rose-400/35 text-xs font-bold flex items-center gap-1.5 min-h-[44px]"
            >
              <LogOut className="w-4 h-4" />
              <span>خروج از حساب کاربری</span>
            </button>
          </div>
        </div>

        {/* App Updates Changelog */}
        <div className="city-glass rounded-3xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-pink-300">به‌روزرسانی‌های رسمی بازی (منتشرشده توسط پریا)</h3>
          {appUpdates.length === 0 ? (
            <p className="text-xs text-purple-200/70">نسخه ۱.۰.۰ — راه‌اندازی کامل دنیای جواد و پریا</p>
          ) : (
            appUpdates.map((u) => (
              <div key={u.id} className="p-3 rounded-2xl bg-black/35 border border-white/10 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-amber-300">{u.title}</span>
                  <span className="text-pink-300 tabular-nums">v{u.version}</span>
                </div>
                <p className="text-xs text-purple-100/85 leading-relaxed">{u.notes}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
