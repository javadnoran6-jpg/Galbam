import React, { useState } from 'react';
import { Check, Crown, Palette, Save, Sparkles, User } from 'lucide-react';
import { ASSETS, DEFAULT_CHARACTER_CONFIG } from '../constants/gameData';
import { CharacterConfig, UserPublic } from '../types';

interface CharacterStudioProps {
  profile: UserPublic;
  onSaveCharacter: (
    characterId: 'paria' | 'javad' | 'citizen',
    avatarUrl: string,
    config: CharacterConfig
  ) => Promise<void>;
  onBack: () => void;
}

const HAIR_OPTIONS = ['موج‌دار شبانه', 'کلاسیک مدرن', 'کوتاه اسپرت', 'بلند رمانتیک'];
const OUTFIT_OPTIONS = ['کت مخمل نئونی', 'هودی شهری جواد', 'پیراهن مجلسی پریا', 'استایل کژوال شب'];
const SHOE_OPTIONS = ['کتانی درخشان', 'بوت چرمی مشکی', 'کفش کالج طلایی', 'اسنیکر نئونی'];
const ACCESSORY_OPTIONS = ['تاج طلایی', 'عینک شبانه', 'شال مخمل', 'تاج گل رز', 'بدون اکسسوری'];
const COLOR_PALETTE = ['#ec4899', '#a855f7', '#fbbf24', '#38bdf8', '#f43f5e', '#1e293b'];
const SKIN_TONES = ['#fbdcc4', '#f5c6a5', '#e5a982', '#c98860'];

export const CharacterStudio: React.FC<CharacterStudioProps> = ({
  profile,
  onSaveCharacter,
  onBack,
}) => {
  const [characterId, setCharacterId] = useState<'paria' | 'javad' | 'citizen'>(profile.characterId || 'paria');
  const [config, setConfig] = useState<CharacterConfig>(profile.characterConfig || DEFAULT_CHARACTER_CONFIG);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const selectedAvatar = characterId === 'javad' ? ASSETS.avatarJavad : ASSETS.avatarParia;

  const handleSave = async () => {
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSaveCharacter(characterId, selectedAvatar, config);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d051a] p-4 sm:p-6 pb-24" dir="rtl">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
            <User className="w-6 h-6 text-pink-400" />
            <span>طراحی و شخصی‌سازی شخصیت</span>
          </h2>
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold min-h-[44px]"
          >
            بازگشت
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Live Character Preview */}
          <div className="lg:col-span-5 city-glass rounded-3xl p-6 flex flex-col items-center justify-between gap-4">
            <div className="text-center">
              <span className="text-xs text-pink-300 font-bold">پیش‌نمایش زنده در شهر</span>
              <h3 className="text-lg font-extrabold text-white mt-1">{profile.displayName}</h3>
            </div>

            <div className="relative w-44 h-44 rounded-full p-1.5 bg-gradient-to-tr from-pink-500 via-purple-500 to-amber-400 shadow-[0_0_30px_rgba(236,72,153,0.45)]">
              <img
                src={selectedAvatar}
                alt="شخصیت انتخابی"
                className="w-full h-full rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
              {config.accessory === 'تاج طلایی' && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-400 text-[#1b0836] p-1.5 rounded-full shadow">
                  <Crown className="w-5 h-5" />
                </div>
              )}
            </div>

            {/* Stylized Full-Body Outfit Preview */}
            <div className="w-full bg-black/35 rounded-2xl p-4 border border-pink-400/25 flex items-center justify-around">
              <svg width="74" height="110" viewBox="0 0 80 120" aria-hidden="true">
                <circle cx="40" cy="24" r="15" fill={config.skinTone} stroke="#fff" strokeWidth="2" />
                <path d="M25 22 Q40 4 55 22" fill="#1e1b4b" />
                <rect x="23" y="42" width="34" height="42" rx="10" fill={config.outfitColor} stroke="#fff" strokeWidth="2" />
                <rect x="27" y="84" width="11" height="22" rx="4" fill="#1f2937" />
                <rect x="42" y="84" width="11" height="22" rx="4" fill="#1f2937" />
                <rect x="25" y="104" width="15" height="7" rx="3" fill="#f472b6" />
                <rect x="40" y="104" width="15" height="7" rx="3" fill="#f472b6" />
              </svg>
              <div className="text-xs space-y-1.5 text-purple-100">
                <div>مدل مو: <strong className="text-pink-300">{config.hair}</strong></div>
                <div>لباس: <strong className="text-pink-300">{config.outfit}</strong></div>
                <div>کفش: <strong className="text-pink-300">{config.shoes}</strong></div>
                <div>اکسسوری: <strong className="text-amber-300">{config.accessory}</strong></div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="neon-cta-pink w-full py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 min-h-[48px]"
            >
              {savedNotice ? <Check className="w-5 h-5" /> : <Save className="w-5 h-5" />}
              <span>{saving ? 'در حال ذخیره...' : savedNotice ? 'ظاهر شخصیت ذخیره شد!' : 'ذخیره ظاهر شخصیت'}</span>
            </button>
          </div>

          {/* Customization Controls */}
          <div className="lg:col-span-7 city-glass rounded-3xl p-6 space-y-5">
            <div>
              <label className="text-sm font-bold text-pink-200 block mb-2.5">انتخاب شخصیت پایه (جواد و پریا)</label>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: 'paria' as const, name: 'پریا (ملکه شهر)', img: ASSETS.avatarParia },
                  { id: 'javad' as const, name: 'جواد (شوالیه شهر)', img: ASSETS.avatarJavad },
                  { id: 'citizen' as const, name: 'شهروند شبانه', img: ASSETS.avatarParia },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCharacterId(c.id)}
                    className={`p-3 rounded-2xl border text-center space-y-2 transition min-h-[92px] ${
                      characterId === c.id
                        ? 'bg-pink-600/35 border-pink-400 shadow-lg'
                        : 'bg-black/30 border-white/10 hover:border-pink-400/40'
                    }`}
                  >
                    <img src={c.img} alt={c.name} className="w-12 h-12 rounded-full mx-auto object-cover" referrerPolicy="no-referrer" />
                    <div className="text-xs font-bold text-white">{c.name}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-bold text-pink-200 flex items-center gap-1.5 mb-2">
                <Palette className="w-4 h-4" />
                <span>رنگ لباس و چهره</span>
              </label>
              <div className="flex flex-wrap items-center gap-3">
                {COLOR_PALETTE.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setConfig({ ...config, outfitColor: col })}
                    className={`w-10 h-10 rounded-full border-2 transition ${
                      config.outfitColor === col ? 'border-white scale-110 shadow-lg' : 'border-white/25'
                    }`}
                    style={{ backgroundColor: col }}
                    aria-label={col}
                  />
                ))}
                <div className="h-6 w-px bg-white/15 mx-1" />
                {SKIN_TONES.map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => setConfig({ ...config, skinTone: tone })}
                    className={`w-9 h-9 rounded-full border-2 transition ${
                      config.skinTone === tone ? 'border-pink-400 scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: tone }}
                    aria-label={tone}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-purple-200 block mb-2">مدل مو</label>
                <div className="grid grid-cols-2 gap-2">
                  {HAIR_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setConfig({ ...config, hair: opt })}
                      className={`p-2.5 rounded-xl text-xs font-semibold border min-h-[42px] ${
                        config.hair === opt ? 'bg-pink-600/40 border-pink-400 text-white' : 'bg-black/30 border-white/10 text-purple-200'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-purple-200 block mb-2">سبک لباس</label>
                <div className="grid grid-cols-2 gap-2">
                  {OUTFIT_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setConfig({ ...config, outfit: opt })}
                      className={`p-2.5 rounded-xl text-xs font-semibold border min-h-[42px] ${
                        config.outfit === opt ? 'bg-pink-600/40 border-pink-400 text-white' : 'bg-black/30 border-white/10 text-purple-200'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-purple-200 block mb-2">کفش</label>
                <div className="grid grid-cols-2 gap-2">
                  {SHOE_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setConfig({ ...config, shoes: opt })}
                      className={`p-2.5 rounded-xl text-xs font-semibold border min-h-[42px] ${
                        config.shoes === opt ? 'bg-pink-600/40 border-pink-400 text-white' : 'bg-black/30 border-white/10 text-purple-200'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-purple-200 flex items-center gap-1 mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>اکسسوری</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {ACCESSORY_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setConfig({ ...config, accessory: opt })}
                      className={`p-2.5 rounded-xl text-xs font-semibold border min-h-[42px] ${
                        config.accessory === opt ? 'bg-amber-500/30 border-amber-300 text-white' : 'bg-black/30 border-white/10 text-purple-200'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
