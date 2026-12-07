import React, { useState } from 'react';
import {
  Bell,
  Camera,
  Coins,
  Crown,
  Gamepad2,
  Gem,
  Gift,
  Heart,
  Home,
  Images,
  MapPin,
  MessageCircle,
  Play,
  Plus,
  Send,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Target,
  Trophy,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { ASSETS } from '../constants/gameData';
import { AppPage, ChatMessage, OnlinePlayer, UserPublic } from '../types';
import { AdminTabId } from './AdminPanel';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeLobbyProps {
  profile: UserPublic;
  isAdmin: boolean;
  onlinePlayers: OnlinePlayer[];
  publicMessages: ChatMessage[];
  unreadNotifications: number;
  onNavigate: (page: AppPage) => void;
  onOpenAdminTab: (tab: AdminTabId) => void;
  onSendPublicChat: (text: string) => Promise<void>;
  onOpenDirectMessage: (target: OnlinePlayer) => void;
  onOpenNotifications: () => void;
}

export const HomeLobby: React.FC<HomeLobbyProps> = ({
  profile,
  isAdmin,
  onlinePlayers,
  publicMessages,
  unreadNotifications,
  onNavigate,
  onOpenAdminTab,
  onSendPublicChat,
  onOpenDirectMessage,
  onOpenNotifications,
}) => {
  const [chatInput, setChatInput] = useState('');
  const [sending, setSending] = useState(false);

  const xpPercent = Math.min(100, Math.round(((profile.xp % 500) / 500) * 100));

  const handleSubmitChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || sending) return;
    setSending(true);
    try {
      await onSendPublicChat(chatInput.trim());
      setChatInput('');
    } finally {
      setSending(false);
    }
  };

  const sideMenuItems: { page: AppPage; label: string; icon: React.ReactNode }[] = [
    { page: 'city', label: 'شهر', icon: <Home className="w-6 h-6 text-pink-300" /> },
    { page: 'groups', label: 'گروه‌ها', icon: <Users className="w-6 h-6 text-purple-300" /> },
    { page: 'games', label: 'بازی‌ها', icon: <Gamepad2 className="w-6 h-6 text-amber-300" /> },
    { page: 'friends', label: 'دوستان', icon: <UserCheck className="w-6 h-6 text-emerald-300" /> },
    { page: 'album', label: 'آلبوم عکس', icon: <Images className="w-6 h-6 text-sky-300" /> },
    { page: 'wallet', label: 'کیف پول', icon: <Wallet className="w-6 h-6 text-yellow-300" /> },
    { page: 'shared_home', label: 'خانه ما', icon: <Heart className="w-6 h-6 text-rose-300" /> },
    { page: 'missions', label: 'مأموریت‌ها', icon: <Target className="w-6 h-6 text-fuchsia-300" /> },
  ];

  const topMenuItems: { page: AppPage; label: string; icon: React.ReactNode }[] = [
    { page: 'gifts', label: 'هدایا', icon: <Gift className="w-5 h-5 text-pink-300" /> },
    { page: 'store', label: 'فروشگاه', icon: <ShoppingBag className="w-5 h-5 text-amber-300" /> },
    { page: 'leaderboard', label: 'رتبه‌بندی', icon: <Trophy className="w-5 h-5 text-yellow-300" /> },
    { page: 'settings', label: 'تنظیمات', icon: <Settings className="w-5 h-5 text-purple-200" /> },
  ];

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex flex-col justify-between pb-20 lg:pb-4">
      {/* Night City Backdrop */}
      <img
        src={ASSETS.nightCityBackdrop}
        alt="پس‌زمینه شهر شبانه جواد و پریا"
        className="fixed inset-0 w-full h-full object-cover pointer-events-none"
        referrerPolicy="no-referrer"
      />
      <div className="fixed inset-0 bg-gradient-to-b from-[#130428]/55 via-[#0b1f1a]/25 to-[#0b0318]/85 pointer-events-none" />

      {/* Top Header Zone matching Reference */}
      <header className="relative z-20 px-3 sm:px-6 pt-3 flex flex-wrap lg:flex-nowrap items-start justify-between gap-3">
        {/* Top Action Icons (Gifts, Store, Leaderboard, Settings + Notifications + Admin) */}
        <div className="flex items-center gap-2 order-2 lg:order-3 flex-wrap">
          {topMenuItems.map((item) => (
            <button
              key={item.page}
              type="button"
              onClick={() => onNavigate(item.page)}
              className="city-tile px-3 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 min-w-[64px] min-h-[56px]"
            >
              {item.icon}
              <span className="text-[11px] font-bold text-white whitespace-nowrap">{item.label}</span>
            </button>
          ))}

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="اعلان‌ها"
            className="city-tile relative px-3 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 min-w-[60px] min-h-[56px]"
          >
            <Bell className="w-5 h-5 text-pink-200" />
            <span className="text-[11px] font-bold text-white whitespace-nowrap">اعلان‌ها</span>
            {unreadNotifications > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadNotifications}
              </span>
            )}
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="px-3 py-2 rounded-2xl bg-gradient-to-br from-amber-500/90 to-rose-600/90 border border-amber-200/70 shadow-lg flex flex-col items-center justify-center gap-1 min-w-[74px] min-h-[56px] hover:brightness-110 transition"
            >
              <ShieldCheck className="w-5 h-5 text-white" />
              <span className="text-[11px] font-extrabold text-white whitespace-nowrap">پنل مدیریت</span>
            </button>
          )}
        </div>

        {/* Center Logo Banner */}
        <div className="order-1 lg:order-2 w-full lg:w-auto flex justify-center">
          <div className="city-glass px-6 sm:px-10 py-2.5 rounded-3xl border-2 border-pink-400/60 text-center relative shadow-[0_0_32px_rgba(236,72,153,0.45)]">
            <div className="flex items-center justify-center gap-2">
              <Heart className="w-5 h-5 fill-pink-500 text-pink-300 shrink-0" />
              <h1 className="font-display text-2xl sm:text-4xl text-white logo-glow whitespace-nowrap">
                Javad &amp; Paria
              </h1>
              <Crown className="w-6 h-6 text-amber-300 shrink-0" />
            </div>
            <p className="text-xs sm:text-sm font-bold text-pink-200 flex items-center justify-center gap-1.5">
              <span>عشق واقعی</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-200">سازنده: پریا چشم‌رنگی</span>
            </p>
          </div>
        </div>

        {/* Profile Card + Level + Diamonds + Coins */}
        <div className="order-3 lg:order-1 flex items-center gap-3 w-full sm:w-auto">
          <div className="city-glass rounded-3xl p-2.5 sm:p-3 flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-pink-400 overflow-hidden shrink-0 shadow-[0_0_16px_rgba(236,72,153,0.6)]"
            >
              <img
                src={profile.avatarUrl || (profile.characterId === 'javad' ? ASSETS.avatarJavad : ASSETS.avatarParia)}
                alt={profile.displayName}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </button>
            <div className="space-y-1.5 flex-1 min-w-[140px]">
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="flex items-center gap-1.5 text-right hover:text-pink-200 transition"
              >
                <span className="font-extrabold text-sm sm:text-base text-white truncate max-w-[130px]">
                  {profile.displayName}
                </span>
                {isAdmin && <Crown className="w-4 h-4 text-amber-300 shrink-0" />}
              </button>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-amber-300 tabular-nums whitespace-nowrap">
                  Lv.{profile.level}
                </span>
                <div className="h-2 flex-1 bg-black/50 rounded-full overflow-hidden border border-purple-400/30">
                  <div
                    className="h-full bg-gradient-to-r from-pink-500 to-purple-400 rounded-full"
                    style={{ width: `${xpPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => onNavigate('store')}
                  className="flex items-center gap-1.5 bg-black/45 hover:bg-black/65 border border-sky-400/40 rounded-xl px-2 py-1 text-xs font-bold tabular-nums"
                >
                  <Gem className="w-3.5 h-3.5 text-sky-400" />
                  <span>{profile.diamonds.toLocaleString('fa-IR')}</span>
                  <Plus className="w-3.5 h-3.5 text-pink-300" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('wallet')}
                  className="flex items-center gap-1.5 bg-black/45 hover:bg-black/65 border border-amber-400/40 rounded-xl px-2 py-1 text-xs font-bold tabular-nums"
                >
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span>{profile.coins.toLocaleString('fa-IR')}</span>
                  <Plus className="w-3.5 h-3.5 text-pink-300" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Stage: Online Users (Right), Centerpiece Javad & Paria, Side Menu (Left) */}
      <main className="relative z-10 flex-1 px-3 sm:px-6 py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center max-w-[1440px] w-full mx-auto">
        {/* Right Column (Start in RTL): Online Users + Enter City CTA */}
        <section className="lg:col-span-3 flex flex-col gap-3 order-2 lg:order-1">
          <div className="city-glass rounded-3xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                <h2 className="text-sm font-extrabold text-white">
                  کاربران آنلاین (<span className="tabular-nums text-pink-300">{onlinePlayers.length.toLocaleString('fa-IR')}</span>)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('friends')}
                className="text-xs text-pink-300 hover:text-white font-semibold"
              >
                مشاهده همه
              </button>
            </div>

            <div className="space-y-2 max-h-[220px] overflow-y-auto pl-1">
              {onlinePlayers.length === 0 ? (
                <p className="text-xs text-purple-200/70 py-4 text-center">در حال اتصال به شهر...</p>
              ) : (
                onlinePlayers.slice(0, 6).map((player) => (
                  <button
                    key={player.uid}
                    type="button"
                    onClick={() => onOpenDirectMessage(player)}
                    className="w-full flex items-center justify-between gap-2 p-2 rounded-2xl bg-white/5 hover:bg-pink-500/20 border border-white/10 hover:border-pink-400/50 transition text-right min-h-[44px]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={player.avatarUrl || (player.characterId === 'javad' ? ASSETS.avatarJavad : ASSETS.avatarParia)}
                        alt={player.displayName}
                        className="w-8 h-8 rounded-full object-cover border border-pink-400/50 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate flex items-center gap-1">
                          <span>{player.displayName}</span>
                          {player.badge && <Crown className="w-3 h-3 text-amber-300 shrink-0" />}
                        </div>
                        <div className="text-[11px] text-purple-200/70 tabular-nums">سطح {player.level}</div>
                      </div>
                    </div>
                    <MessageCircle className="w-4 h-4 text-pink-300 shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('city')}
            className="neon-cta-pink w-full py-4 px-6 rounded-3xl font-extrabold text-lg sm:text-xl flex items-center justify-center gap-3 min-h-[60px]"
          >
            <Play className="w-6 h-6 fill-white" />
            <span>ورود به شهر</span>
          </button>

          <div className="flex justify-center">
            <PWAInstallButton compact />
          </div>
        </section>

        {/* Center Hero: Javad & Paria in the Illuminated City */}
        <section className="lg:col-span-6 flex flex-col items-center justify-center gap-3 order-1 lg:order-2">
          <div className="relative w-full max-w-xl rounded-3xl overflow-hidden border-2 border-pink-400/55 shadow-[0_0_45px_rgba(236,72,153,0.38)]">
            <img
              src={ASSETS.coupleCenterCity}
              alt="جواد و پریا در مرکز شهر شبانه"
              className="w-full aspect-[4/3] object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#120426]/95 via-[#120426]/55 to-transparent flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm sm:text-base font-extrabold text-white">مرکز شهر شبانه جواد و پریا</p>
                <p className="text-xs text-pink-200">حرکت آزاد، دیدار دوستان، کافه ستاره و فواره نورانی</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('character')}
                  className="px-3.5 py-2 rounded-xl bg-purple-700/85 hover:bg-purple-600 border border-pink-300/40 text-xs font-bold min-h-[40px]"
                >
                  شخصی‌سازی کاراکتر
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('museum')}
                  className="px-3.5 py-2 rounded-xl bg-pink-600/85 hover:bg-pink-500 border border-pink-200/40 text-xs font-bold min-h-[40px]"
                >
                  موزه خاطرات
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Left Column (End in RTL): Vertical Game & Feature Tiles + Creator Admin Card */}
        <section className="lg:col-span-3 order-3 space-y-3">
          <div className="grid grid-cols-4 lg:grid-cols-2 gap-2.5">
            {sideMenuItems.map((item) => (
              <button
                key={item.page}
                type="button"
                onClick={() => onNavigate(item.page)}
                className="city-tile rounded-2xl p-3 flex flex-col items-center justify-center gap-1.5 min-h-[76px]"
              >
                {item.icon}
                <span className="text-xs font-extrabold text-white whitespace-nowrap">{item.label}</span>
              </button>
            ))}
          </div>

          {isAdmin && (
            <div className="city-glass rounded-3xl p-3.5 border border-amber-400/55 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Crown className="w-4 h-4" />
                  <span>پنل مدیریت سازنده</span>
                </span>
                <span className="text-[11px] font-bold text-emerald-300">فعال ✓</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenAdminTab('users')}
                  className="px-2.5 py-2 rounded-xl bg-purple-800/75 hover:bg-purple-700 text-[11px] font-bold text-white"
                >
                  مدیریت کاربران
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAdminTab('groups')}
                  className="px-2.5 py-2 rounded-xl bg-purple-800/75 hover:bg-purple-700 text-[11px] font-bold text-white"
                >
                  مدیریت گروه‌ها
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAdminTab('store')}
                  className="px-2.5 py-2 rounded-xl bg-purple-800/75 hover:bg-purple-700 text-[11px] font-bold text-white"
                >
                  مدیریت فروشگاه
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAdminTab('announce')}
                  className="px-2.5 py-2 rounded-xl bg-purple-800/75 hover:bg-purple-700 text-[11px] font-bold text-white"
                >
                  ارسال اطلاعیه
                </button>
              </div>
              <button
                type="button"
                onClick={() => onOpenAdminTab('updates')}
                className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-pink-500 text-[#1b0836] font-extrabold text-xs hover:brightness-110 transition"
              >
                انتشار آپدیت · سازنده: پریا چشم‌رنگی ❤️
              </button>
            </div>
          )}
        </section>
      </main>

      {/* Bottom Live Public Chat Bar matching Reference */}
      <footer className="relative z-20 px-3 sm:px-6 max-w-4xl w-full mx-auto">
        <div className="city-glass rounded-3xl p-3 sm:p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-pink-400" />
              <span className="text-xs font-bold text-pink-200">چت زنده عمومی شهر</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="text-xs font-bold text-amber-300 hover:underline flex items-center gap-1"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>باز کردن چت کامل و ارسال عکس</span>
            </button>
          </div>

          <div className="max-h-24 overflow-y-auto space-y-1 text-xs pr-1">
            {publicMessages.length === 0 ? (
              <p className="text-purple-200/60">هنوز پیامی ارسال نشده است. اولین پیام را بفرستید!</p>
            ) : (
              publicMessages.slice(-4).map((m) => (
                <div key={m.id} className="flex items-baseline gap-1.5 leading-relaxed">
                  <span className="font-extrabold text-pink-300 shrink-0">{m.senderName}:</span>
                  <span className="text-white/90 break-words">
                    {m.text || (m.imageUrl ? '📷 تصویر ارسال کرد' : '')}
                  </span>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSubmitChat} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              title="ارسال عکس در چت"
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-pink-200 min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <Camera className="w-5 h-5" />
            </button>
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="پیام خود را بنویسید..."
              maxLength={400}
              className="flex-1 bg-black/45 border border-pink-400/35 focus:border-pink-400 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none min-h-[44px]"
            />
            <button
              type="submit"
              disabled={sending || !chatInput.trim()}
              className="neon-cta-pink px-4 py-2.5 rounded-xl font-bold text-sm min-h-[44px] min-w-[48px] flex items-center justify-center disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </footer>
    </div>
  );
};
