import React, { useState } from 'react';
import {
  Check,
  Coins,
  Gem,
  Gift,
  Info,
  Send,
  ShoppingBag,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { ASSETS } from '../constants/gameData';
import { GiftRecord, StoreItem, UserPublic, WalletTx } from '../types';

interface StorePageProps {
  profile: UserPublic;
  items: StoreItem[];
  onBuyItem: (item: StoreItem) => Promise<void>;
  onBack: () => void;
}

export const StorePage: React.FC<StorePageProps> = ({ profile, items, onBuyItem, onBack }) => {
  const [cat, setCat] = useState<'all' | StoreItem['category']>('all');
  const [notice, setNotice] = useState('');

  const filtered = items.filter((i) => i.isActive && (cat === 'all' || i.category === cat));

  const categories: { id: 'all' | StoreItem['category']; label: string }[] = [
    { id: 'all', label: 'همه' },
    { id: 'outfit', label: 'لباس و تاج' },
    { id: 'furniture', label: 'وسایل خانه' },
    { id: 'frame', label: 'قاب عکس' },
    { id: 'gift', label: 'هدایا' },
    { id: 'vip', label: 'آیتم‌های ویژه' },
  ];

  return (
    <div className="min-h-screen bg-[#0d051a] p-4 sm:p-6 pb-24" dir="rtl">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-amber-300" />
            <span>فروشگاه شهر جواد و پریا</span>
          </h2>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1.5 rounded-xl bg-black/45 border border-sky-400/35 text-xs font-bold flex items-center gap-1.5 tabular-nums">
              <Gem className="w-4 h-4 text-sky-400" />
              {profile.diamonds.toLocaleString('fa-IR')}
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-black/45 border border-amber-400/35 text-xs font-bold flex items-center gap-1.5 tabular-nums">
              <Coins className="w-4 h-4 text-amber-400" />
              {profile.coins.toLocaleString('fa-IR')}
            </span>
            <button type="button" onClick={onBack} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold min-h-[42px]">
              بازگشت
            </button>
          </div>
        </div>

        {notice && <div className="city-glass rounded-2xl p-3 text-xs font-bold text-emerald-200">{notice}</div>}

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border min-h-[40px] ${
                cat === c.id ? 'bg-pink-600 border-pink-300 text-white' : 'bg-white/5 border-white/10 text-purple-200'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const owned = profile.ownedItems?.includes(item.id);
            return (
              <div key={item.id} className="city-glass rounded-3xl p-4 flex flex-col justify-between gap-4">
                <div className="flex items-start gap-3">
                  <img src={ASSETS.giftBox} alt={item.title} className="w-16 h-16 rounded-2xl object-cover border border-pink-400/40 shrink-0" referrerPolicy="no-referrer" />
                  <div className="space-y-1">
                    <h3 className="text-sm font-extrabold text-white">{item.title}</h3>
                    <p className="text-xs text-purple-200/80">{item.description}</p>
                    <div className="flex items-center gap-2 text-xs font-bold pt-1 tabular-nums">
                      {item.priceDiamonds > 0 && <span className="text-sky-300">💎 {item.priceDiamonds} الماس</span>}
                      {item.priceCoins > 0 && <span className="text-amber-300">🪙 {item.priceCoins} سکه</span>}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={owned && item.category !== 'gift'}
                  onClick={async () => {
                    try {
                      await onBuyItem(item);
                      setNotice(`«${item.title}» با موفقیت خریداری شد!`);
                    } catch (err: unknown) {
                      setNotice(err instanceof Error ? err.message : 'موجودی کافی نیست');
                    }
                  }}
                  className="neon-cta-pink w-full py-2.5 rounded-xl font-bold text-xs min-h-[42px] disabled:opacity-50"
                >
                  {owned && item.category !== 'gift' ? 'خریداری شده ✓' : 'خرید از فروشگاه'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Honest Server-Verified Payment Gateway Notice */}
        <div className="city-glass rounded-3xl p-4 flex items-start gap-3 border border-amber-400/40">
          <Info className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
          <div className="text-xs text-purple-100/90 leading-relaxed">
            <strong className="text-amber-300 block mb-1">بسته‌های الماس بانکی (تأیید درگاه سرور)</strong>
            خرید ریالی الماس صرفاً پس از اتصال کلید درگاه پرداخت معتبر در تنظیمات سرور انجام می‌شود. برای حفاظت از امنیت کاربران، هیچ پرداخت آزمایشی به‌عنوان خرید واقعی ثبت نمی‌شود. می‌توانید از طریق بازی‌ها، مأموریت‌ها، جایزه روزانه و هدایا الماس و سکه کسب کنید.
          </div>
        </div>
      </div>
    </div>
  );
};

interface GiftsPageProps {
  profile: UserPublic;
  allUsers: UserPublic[];
  gifts: GiftRecord[];
  onSendGift: (receiver: UserPublic, itemTitle: string, diamondValue: number, message: string) => Promise<void>;
  onClaimGift: (gift: GiftRecord) => Promise<void>;
  onBack: () => void;
}

export const GiftsPage: React.FC<GiftsPageProps> = ({
  profile,
  allUsers,
  gifts,
  onSendGift,
  onClaimGift,
  onBack,
}) => {
  const [receiverId, setReceiverId] = useState('');
  const [giftPreset, setGiftPreset] = useState({ title: 'باکس الماس و رز صورتی', value: 15 });
  const [msg, setMsg] = useState('');
  const [notice, setNotice] = useState('');

  const received = gifts.filter((g) => g.receiverId === profile.uid);
  const sent = gifts.filter((g) => g.senderId === profile.uid);

  const presets = [
    { title: 'شاخه رز بنفش', value: 5 },
    { title: 'باکس الماس و رز صورتی', value: 15 },
    { title: 'تاج عشق واقعی', value: 35 },
  ];

  return (
    <div className="min-h-screen bg-[#0d051a] p-4 sm:p-6 pb-24" dir="rtl">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Gift className="w-6 h-6 text-pink-400" />
            <span>هدایا و ارسال الماس</span>
          </h2>
          <button type="button" onClick={onBack} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold min-h-[42px]">
            بازگشت
          </button>
        </div>

        {notice && <div className="city-glass rounded-2xl p-3 text-xs font-bold text-emerald-200">{notice}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Send Gift */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const target = allUsers.find((u) => u.uid === receiverId);
              if (!target) {
                setNotice('لطفاً گیرنده هدیه را انتخاب کنید');
                return;
              }
              try {
                await onSendGift(target, giftPreset.title, giftPreset.value, msg.trim() || 'تقدیم با عشق');
                setMsg('');
                setNotice(`هدیه برای ${target.displayName} ارسال شد!`);
              } catch (err: unknown) {
                setNotice(err instanceof Error ? err.message : 'الماس کافی نیست');
              }
            }}
            className="lg:col-span-5 city-glass rounded-3xl p-5 space-y-4"
          >
            <h3 className="text-base font-bold text-pink-300">ارسال هدیه الماسی</h3>
            <select
              value={receiverId}
              onChange={(e) => setReceiverId(e.target.value)}
              className="w-full bg-black/50 border border-pink-400/35 rounded-xl px-3 py-2.5 text-sm text-white min-h-[44px]"
            >
              <option value="">انتخاب دوست یا شهروند...</option>
              {allUsers.filter((u) => u.uid !== profile.uid).map((u) => (
                <option key={u.uid} value={u.uid}>{u.displayName} (@{u.username})</option>
              ))}
            </select>

            <div className="grid grid-cols-3 gap-2">
              {presets.map((p) => (
                <button
                  key={p.title}
                  type="button"
                  onClick={() => setGiftPreset(p)}
                  className={`p-2.5 rounded-xl text-xs font-bold border text-center ${
                    giftPreset.title === p.title ? 'bg-pink-600/45 border-pink-400' : 'bg-black/35 border-white/10'
                  }`}
                >
                  <div>{p.title}</div>
                  <div className="text-sky-300 mt-1 tabular-nums">💎 {p.value}</div>
                </button>
              ))}
            </div>

            <input
              type="text"
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              placeholder="پیام تبریک یا محبت..."
              maxLength={160}
              className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3 py-2.5 text-sm text-white outline-none min-h-[44px]"
            />

            <button type="submit" className="neon-cta-pink w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 min-h-[46px]">
              <Send className="w-4 h-4" />
              <span>ارسال هدیه ({giftPreset.value} الماس)</span>
            </button>
          </form>

          {/* Received & Sent */}
          <div className="lg:col-span-7 space-y-4">
            <div className="city-glass rounded-3xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-amber-300">هدایای دریافتی ({received.length})</h3>
              {received.length === 0 ? (
                <p className="text-xs text-purple-200/70">هنوز هدیه‌ای دریافت نکرده‌اید.</p>
              ) : (
                received.map((g) => (
                  <div key={g.id} className="p-3 rounded-2xl bg-black/35 border border-pink-400/25 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-white">{g.itemTitle} از {g.senderName}</div>
                      <div className="text-xs text-purple-200/80">«{g.message}» · 💎 {g.diamondValue} الماس</div>
                    </div>
                    {g.status === 'sent' ? (
                      <button
                        type="button"
                        onClick={() => onClaimGift(g)}
                        className="neon-cta-pink px-3.5 py-2 rounded-xl text-xs font-bold min-h-[40px]"
                      >
                        دریافت الماس
                      </button>
                    ) : (
                      <span className="text-xs text-emerald-300 font-bold flex items-center gap-1">
                        <Check className="w-4 h-4" /> دریافت شد
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="city-glass rounded-3xl p-5 space-y-2.5">
              <h3 className="text-sm font-bold text-purple-200">هدایای ارسالی شما ({sent.length})</h3>
              {sent.slice(0, 5).map((g) => (
                <div key={g.id} className="text-xs text-purple-100/85 flex items-center justify-between py-1.5 border-b border-white/10">
                  <span>{g.itemTitle} برای {g.receiverName}</span>
                  <span className="text-sky-300 tabular-nums">💎 {g.diamondValue}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface WalletPageProps {
  profile: UserPublic;
  transactions: WalletTx[];
  onClaimDailyBonus: () => Promise<void>;
  onBack: () => void;
}

export const WalletPage: React.FC<WalletPageProps> = ({
  profile,
  transactions,
  onClaimDailyBonus,
  onBack,
}) => {
  const [bonusMsg, setBonusMsg] = useState('');

  return (
    <div className="min-h-screen bg-[#0d051a] p-4 sm:p-6 pb-24" dir="rtl">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Wallet className="w-6 h-6 text-yellow-300" />
            <span>کیف پول و تاریخچه تراکنش‌ها</span>
          </h2>
          <button type="button" onClick={onBack} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold min-h-[42px]">
            بازگشت
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="city-glass rounded-3xl p-5 text-center space-y-1">
            <Gem className="w-8 h-8 text-sky-400 mx-auto" />
            <div className="text-xs text-purple-200">موجودی الماس</div>
            <div className="text-2xl font-extrabold text-white tabular-nums">{profile.diamonds.toLocaleString('fa-IR')}</div>
          </div>
          <div className="city-glass rounded-3xl p-5 text-center space-y-1">
            <Coins className="w-8 h-8 text-amber-400 mx-auto" />
            <div className="text-xs text-purple-200">موجودی سکه</div>
            <div className="text-2xl font-extrabold text-white tabular-nums">{profile.coins.toLocaleString('fa-IR')}</div>
          </div>
          <div className="city-glass rounded-3xl p-5 flex flex-col justify-center gap-2">
            <button
              type="button"
              onClick={async () => {
                try {
                  await onClaimDailyBonus();
                  setBonusMsg('پاداش روزانه +100 سکه و +5 الماس دریافت شد!');
                } catch (err: unknown) {
                  setBonusMsg(err instanceof Error ? err.message : 'پاداش امروز قبلاً دریافت شده است');
                }
              }}
              className="neon-cta-pink w-full py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 min-h-[46px]"
            >
              <Sparkles className="w-4 h-4" />
              <span>دریافت پاداش روزانه</span>
            </button>
            {bonusMsg && <p className="text-[11px] text-center text-emerald-300">{bonusMsg}</p>}
          </div>
        </div>

        <div className="city-glass rounded-3xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-pink-300">تاریخچه تراکنش‌های ثبت‌شده</h3>
          {transactions.length === 0 ? (
            <p className="text-xs text-purple-200/70">تراکنشی ثبت نشده است.</p>
          ) : (
            <div className="space-y-2">
              {transactions.map((tx) => (
                <div key={tx.id} className="p-3 rounded-2xl bg-black/35 border border-white/10 flex items-center justify-between gap-2 text-xs">
                  <span className="text-white font-semibold">{tx.description}</span>
                  <span className={`font-extrabold tabular-nums ${tx.amount >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} {tx.currency === 'diamonds' ? 'الماس' : 'سکه'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
