import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { Check, Copy, Crown, ExternalLink, Heart, KeyRound, Mail, RefreshCw, Sparkles, UserPlus, X } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import { ASSETS } from '../constants/gameData';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthGateProps {
  currentUser: User | null;
  needsVerification: boolean;
  onRefreshVerification: () => Promise<void>;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  currentUser,
  needsVerification,
  onRefreshVerification,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [showFirebaseHelp, setShowFirebaseHelp] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const firebaseProvidersUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setErrorMsg('پنجره ورود گوگل بسته شد. دوباره تلاش کنید.');
      } else {
        setErrorMsg('خطا در ورود با گوگل: ' + msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);

    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else if (mode === 'register') {
        if (!displayName.trim()) {
          setErrorMsg('لطفاً نام نمایشی خود را وارد کنید.');
          setLoading(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: displayName.trim() });
        await sendEmailVerification(cred.user);
        setInfoMsg('حساب ساخته شد و ایمیل تأیید ارسال گردید. لطفاً ایمیل خود را تأیید کنید.');
      } else if (mode === 'reset') {
        await sendPasswordResetEmail(auth, email.trim());
        setInfoMsg('لینک بازیابی رمز عبور به ایمیل شما ارسال شد.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('operation-not-allowed')) {
        setShowFirebaseHelp(true);
        setErrorMsg(
          'ورود با ایمیل و رمز عبور در کنسول فایربیس این پروژه هنوز روشن نشده است. از دکمه «ورود فوری با حساب گوگل» استفاده کنید یا راهنمای فعال‌سازی ایمیل را ببینید.'
        );
      } else if (msg.includes('invalid-credential') || msg.includes('wrong-password') || msg.includes('user-not-found')) {
        setErrorMsg('ایمیل یا رمز عبور نادرست است.');
      } else if (msg.includes('email-already-in-use')) {
        setErrorMsg('این ایمیل قبلاً ثبت شده است.');
      } else if (msg.includes('weak-password')) {
        setErrorMsg('رمز عبور باید حداقل ۶ کاراکتر باشد.');
      } else {
        setErrorMsg(msg || 'عملیات ناموفق بود.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (currentUser && needsVerification) {
    return (
      <div className="min-h-screen relative flex items-center justify-center p-4 overflow-hidden" dir="rtl">
        <img
          src={ASSETS.nightCityBackdrop}
          alt="پس‌زمینه شهر شبانه"
          className="fixed inset-0 w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="fixed inset-0 bg-[#0d051a]/80 backdrop-blur-sm" />
        <div className="relative z-10 city-glass max-w-md w-full rounded-3xl p-6 space-y-5 text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-pink-500/20 border border-pink-400/50 flex items-center justify-center">
            <Mail className="w-8 h-8 text-pink-300" />
          </div>
          <h2 className="text-xl font-bold text-white">تأیید ایمیل برای ورود امن</h2>
          <p className="text-sm text-purple-100/85 leading-relaxed">
            یک لینک تأیید به ایمیل <strong>{currentUser.email}</strong> ارسال شده است. پس از کلیک روی لینک، دکمه زیر را بزنید.
          </p>
          {infoMsg && <p className="text-xs text-emerald-300 bg-emerald-950/50 p-3 rounded-xl border border-emerald-500/30">{infoMsg}</p>}
          {errorMsg && <p className="text-xs text-rose-300 bg-rose-950/50 p-3 rounded-xl border border-rose-500/30">{errorMsg}</p>}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onRefreshVerification}
              className="neon-cta-pink w-full py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 min-h-[48px]"
            >
              <RefreshCw className="w-4 h-4" />
              <span>تأیید کردم، ورود به شهر</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await sendEmailVerification(currentUser);
                  setInfoMsg('ایمیل تأیید دوباره ارسال شد.');
                } catch {
                  setErrorMsg('لطفاً چند لحظه بعد دوباره تلاش کنید.');
                }
              }}
              className="w-full py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-sm font-medium min-h-[44px]"
            >
              ارسال مجدد ایمیل تأیید
            </button>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="w-full py-2 text-xs text-pink-300 hover:underline"
            >
              خروج و تغییر حساب کاربری
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 overflow-y-auto" dir="rtl">
      <img
        src={ASSETS.nightCityBackdrop}
        alt="شهر شبانه جواد و پریا"
        className="fixed inset-0 w-full h-full object-cover"
        referrerPolicy="no-referrer"
      />
      <div className="fixed inset-0 bg-gradient-to-b from-[#130528]/75 via-[#180732]/70 to-[#090214]/90" />

      <div className="relative z-10 w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch my-6">
        {/* Showcase Side */}
        <div className="city-glass rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-400/15 border border-amber-300/40 text-amber-200 text-xs font-semibold">
              <Crown className="w-4 h-4 text-amber-300" />
              <span>سازنده و مالک: پریا چشم‌رنگی</span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl text-white logo-glow tracking-wide">
              Javad &amp; Paria
            </h1>
            <p className="text-sm text-pink-200 flex items-center justify-center gap-1.5 font-semibold">
              <Heart className="w-4 h-4 fill-pink-500 text-pink-400" />
              <span>دوستی، خاطره و عشق واقعی</span>
              <Heart className="w-4 h-4 fill-pink-500 text-pink-400" />
            </p>
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-pink-400/40 aspect-[4/3]">
            <img
              src={ASSETS.coupleCenterCity}
              alt="شخصیت جواد و پریا در شهر شبانه"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 via-black/40 to-transparent text-xs text-purple-100">
              شهر شبانه زنده، گفت‌وگوی آنلاین، خانه مشترک، موزه خاطرات و بازی‌های دونفره
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <PWAInstallButton />
          </div>
        </div>

        {/* Auth Form Side */}
        <div className="city-glass rounded-3xl p-6 flex flex-col justify-center gap-5">
          <div className="flex items-center gap-1 p-1 bg-black/35 rounded-2xl border border-pink-500/25">
            <button
              type="button"
              onClick={() => { setMode('login'); setErrorMsg(''); setInfoMsg(''); }}
              className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition min-h-[44px] ${
                mode === 'login' ? 'bg-pink-600 text-white shadow' : 'text-purple-200 hover:text-white'
              }`}
            >
              ورود
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setErrorMsg(''); setInfoMsg(''); }}
              className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition min-h-[44px] ${
                mode === 'register' ? 'bg-pink-600 text-white shadow' : 'text-purple-200 hover:text-white'
              }`}
            >
              ثبت‌نام
            </button>
            <button
              type="button"
              onClick={() => { setMode('reset'); setErrorMsg(''); setInfoMsg(''); }}
              className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition min-h-[44px] ${
                mode === 'reset' ? 'bg-pink-600 text-white shadow' : 'text-purple-200 hover:text-white'
              }`}
            >
              بازیابی رمز
            </button>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleLogin}
            className="neon-cta-pink w-full py-3.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2.5 min-h-[50px]"
          >
            <Sparkles className="w-5 h-5" />
            <span>ورود فوری با حساب گوگل (پیشنهادی)</span>
          </button>

          <div className="flex items-center gap-3 text-xs text-purple-200/60">
            <div className="h-px flex-1 bg-white/15" />
            <span>یا با ایمیل و رمز عبور</span>
            <div className="h-px flex-1 bg-white/15" />
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-xs text-pink-200 mb-1.5 font-medium">نام نمایشی شما</label>
                <div className="relative">
                  <UserPlus className="w-4 h-4 text-pink-300 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="مثلاً: پریا یا جواد"
                    maxLength={50}
                    className="w-full bg-black/40 border border-pink-400/35 focus:border-pink-400 rounded-xl pr-10 pl-3 py-3 text-sm text-white outline-none min-h-[46px]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs text-pink-200 mb-1.5 font-medium">ایمیل</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-pink-300 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  dir="ltr"
                  className="w-full bg-black/40 border border-pink-400/35 focus:border-pink-400 rounded-xl pr-10 pl-3 py-3 text-sm text-white outline-none text-left min-h-[46px]"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <label className="block text-xs text-pink-200 mb-1.5 font-medium">رمز عبور</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-pink-300 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="حداقل ۶ کاراکتر"
                    dir="ltr"
                    className="w-full bg-black/40 border border-pink-400/35 focus:border-pink-400 rounded-xl pr-10 pl-3 py-3 text-sm text-white outline-none text-left min-h-[46px]"
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="text-xs text-rose-200 bg-rose-950/60 border border-rose-400/40 rounded-xl p-3 leading-relaxed">
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div className="text-xs text-emerald-200 bg-emerald-950/60 border border-emerald-400/40 rounded-xl p-3 leading-relaxed">
                {infoMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-2xl bg-purple-700/80 hover:bg-purple-600 border border-pink-400/40 font-bold text-sm transition min-h-[48px] disabled:opacity-50"
            >
              {loading
                ? 'در حال پردازش...'
                : mode === 'login'
                ? 'ورود با ایمیل'
                : mode === 'register'
                ? 'ساخت حساب و ارسال ایمیل تأیید'
                : 'ارسال لینک بازیابی رمز'}
            </button>
          </form>

          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={() => setShowFirebaseHelp(true)}
              className="text-xs text-amber-300 hover:underline font-semibold"
            >
              راهنمای فعال‌سازی ایمیل در کنسول فایربیس
            </button>
          </div>
        </div>
      </div>

      {showFirebaseHelp && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
          <div className="city-glass max-w-lg w-full rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-extrabold text-amber-300">
                فعال‌سازی ورود با ایمیل در کنسول فایربیس
              </h3>
              <button
                type="button"
                onClick={() => setShowFirebaseHelp(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-purple-100 leading-relaxed">
              تنظیمات ورود ایمیل در پنل امنیتی Firebase انجام می‌شود. با ایمیل مدیر پروژه وارد لینک زیر شوید و گزینه <strong>Email/Password</strong> را فعال کنید:
            </p>
            <ol className="text-xs text-purple-100 space-y-2 list-decimal list-inside leading-relaxed bg-black/35 p-3.5 rounded-2xl border border-white/10">
              <li>وارد بخش <strong>Authentication &gt; Sign-in method</strong> در پروژه <code className="text-pink-300">{firebaseConfig.projectId}</code> شوید.</li>
              <li>روی <strong>Add new provider</strong> یا <strong>Email/Password</strong> بزنید.</li>
              <li>تیک <strong>Enable</strong> را روشن کرده و دکمه <strong>Save</strong> را بزنید.</li>
              <li>پس از ذخیره، ثبت‌نام و ورود با ایمیل بلافاصله در بازی فعال می‌شود.</li>
            </ol>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                dir="ltr"
                value={firebaseProvidersUrl}
                className="flex-1 bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-[11px] text-pink-200 text-left"
              />
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(firebaseProvidersUrl);
                    setCopiedUrl(true);
                    setTimeout(() => setCopiedUrl(false), 2000);
                  } catch {
                    // Ignore clipboard error
                  }
                }}
                className="px-3 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 text-xs font-bold flex items-center gap-1"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'کپی شد' : 'کپی لینک'}</span>
              </button>
            </div>
            <a
              href={firebaseProvidersUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="neon-cta-pink w-full py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              <span>باز کردن کنسول فایربیس</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
