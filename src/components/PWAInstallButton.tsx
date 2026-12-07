import React, { useState } from 'react';
import { Check, Copy, Download, Package, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard restriction
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {!isInstalled && isInstallable && (
          <button
            type="button"
            onClick={install}
            className={`flex items-center justify-center gap-2 rounded-xl font-bold text-white transition min-h-[44px] ${
              compact
                ? 'px-3 py-2 text-xs bg-emerald-600/90 hover:bg-emerald-500 border border-emerald-300/40'
                : 'px-4 py-2.5 text-sm bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 shadow-lg shadow-emerald-900/40'
            }`}
          >
            <Download className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">نصب مستقیم روی گوشی</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={`flex items-center justify-center gap-2 rounded-xl font-semibold text-purple-100 transition min-h-[44px] ${
            compact
              ? 'px-3 py-2 text-xs bg-purple-900/75 hover:bg-purple-800/85 border border-pink-400/35'
              : 'px-4 py-2.5 text-sm bg-purple-900/75 hover:bg-purple-800/85 border border-pink-400/40'
          }`}
        >
          <Smartphone className="w-4 h-4 shrink-0 text-pink-300" />
          <span className="whitespace-nowrap">{isInstallable ? 'راهنمای APK' : 'نصب روی اندروید / APK'}</span>
        </button>
      </div>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" dir="rtl">
          <div className="city-glass w-full max-w-lg rounded-3xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-pink-300 flex items-center gap-2">
                <Package className="w-5 h-5 text-amber-300" />
                <span>نصب مستقیم روی گوشی و ساخت فایل APK</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isInstallable && !isInstalled && (
              <div className="p-3.5 rounded-2xl bg-emerald-950/50 border border-emerald-400/40 space-y-2">
                <p className="text-xs text-emerald-100 font-bold">هم‌اکنون آماده نصب مستقیم روی گوشی شماست:</p>
                <button
                  type="button"
                  onClick={async () => {
                    await install();
                    setShowGuide(false);
                  }}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>نصب فوری اپلیکیشن روی گوشی</span>
                </button>
              </div>
            )}

            <div className="p-3.5 rounded-2xl bg-black/40 border border-pink-400/30 space-y-2">
              <h4 className="text-sm font-bold text-white">۱. نصب مستقیم روی گوشی (WebAPK واقعی در Chrome)</h4>
              {isIOS ? (
                <ol className="text-xs text-purple-100 space-y-1.5 list-decimal list-inside leading-relaxed">
                  <li>در مرورگر Safari دکمه اشتراک‌گذاری (Share) را لمس کنید.</li>
                  <li>گزینه <strong>Add to Home Screen</strong> را بزنید.</li>
                </ol>
              ) : (
                <ol className="text-xs text-purple-100 space-y-1.5 list-decimal list-inside leading-relaxed">
                  <li>لینک بازی را در مرورگر <strong>Chrome</strong> گوشی اندروید باز کنید.</li>
                  <li>منوی سه‌نقطه بالای کروم را بزنید و گزینه <strong>Install app</strong> یا <strong>Add to Home screen</strong> را انتخاب کنید.</li>
                  <li>اندروید به‌صورت خودکار اپلیکیشن <strong>Javad &amp; Paria ❤️</strong> را روی گوشی نصب می‌کند.</li>
                </ol>
              )}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  dir="ltr"
                  className="flex-1 bg-black/60 border border-white/15 rounded-xl px-2.5 py-2 text-[11px] text-pink-200 text-left"
                />
                <button
                  type="button"
                  onClick={copyLink}
                  className="px-3 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 text-xs font-bold flex items-center gap-1 min-h-[38px]"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'کپی شد' : 'کپی لینک'}</span>
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-black/40 border border-amber-400/35 space-y-2.5">
              <h4 className="text-sm font-bold text-amber-300">۲. ساخت فایل `.apk` با گیت‌هاب و ترموکس (Termux)</h4>
              <p className="text-xs text-purple-100/90 leading-relaxed">
                ورک‌فلو خودکار GitHub Actions و اسکریپت Termux در پروژه آماده است. کافی است پروژه را در Termux پوش کنید تا فایل <code className="text-pink-300">JavadAndParia.apk</code> در بخش Releases گیت‌هاب یا پوشه Download گوشی ذخیره شود:
              </p>
              <pre
                dir="ltr"
                className="bg-black/70 border border-white/15 rounded-xl p-2.5 text-[11px] text-emerald-300 overflow-x-auto text-left leading-relaxed"
              >{`pkg update -y && pkg install -y git gh
termux-setup-storage
bash termux-github-apk.sh`}</pre>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText('pkg update -y && pkg install -y git gh\ntermux-setup-storage\nbash termux-github-apk.sh');
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2500);
                  } catch {
                    // Ignore clipboard restriction
                  }
                }}
                className="w-full py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>کپی دستورات Termux</span>
              </button>
              <p className="text-[11px] text-purple-200/90 leading-relaxed">
                همچنین می‌توانید لینک بازی را در سایت <code className="text-pink-300">pwabuilder.com</code> وارد کرده و مستقیم فایل Android APK بگیرید.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="neon-cta-pink w-full py-3 rounded-2xl font-bold text-sm"
            >
              بستن
            </button>
          </div>
        </div>
      )}
    </>
  );
};
