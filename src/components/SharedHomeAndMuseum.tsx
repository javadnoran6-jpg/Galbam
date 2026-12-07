import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Heart,
  Home,
  Images,
  Lock,
  Palette,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import { HOME_FURNITURE_CATALOG, HOME_ROOMS } from '../constants/gameData';
import { FurniturePlacement, MemoryItem, SharedHomeData, UserPublic } from '../types';
import { uploadImageFile } from '../utils/upload';

interface SharedHomeProps {
  profile: UserPublic;
  homeData: SharedHomeData;
  memories: MemoryItem[];
  onSaveHome: (next: SharedHomeData) => Promise<void>;
  onBuyFurniture: (itemKey: string, label: string, costCoins: number, room: string) => Promise<void>;
  onBack: () => void;
}

const WALL_PALETTES = ['#3b125e', '#4c114b', '#064e3b', '#0f3d2e', '#0f294a', '#261347'];

const FURNITURE_ICON_MAP: Record<string, string> = {
  sofa_velvet: '🛋️',
  tv_neon: '📺',
  chandelier: '✨',
  piano: '🎹',
  flower_vase: '💐',
  heart_lamp: '💖',
  pool_lounger: '🏖️',
  memory_frame: '🖼️',
  garden_bonfire: '🔥',
  emerald_blossom_tree: '🌳',
};

export const SharedHomePage: React.FC<SharedHomeProps> = ({
  profile,
  homeData,
  memories,
  onSaveHome,
  onBuyFurniture,
  onBack,
}) => {
  const [activeRoom, setActiveRoom] = useState(homeData.activeRoom || 'living');
  const [wallColors, setWallColors] = useState<Record<string, string>>(homeData.wallColors || {});
  const [furniture, setFurniture] = useState<FurniturePlacement[]>(homeData.furniture || []);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const currentRoomInfo = HOME_ROOMS.find((r) => r.id === activeRoom) || HOME_ROOMS[0];
  const currentWallColor = wallColors[activeRoom] || currentRoomInfo.defaultColor;
  const isOutdoorGarden = activeRoom === 'yard' || activeRoom === 'garden';
  const floorTopColor = isOutdoorGarden ? '#065f46' : '#1a0b2e';
  const floorBottomColor = isOutdoorGarden ? '#022c22' : '#0f051c';
  const roomFurniture = furniture.filter((f) => f.room === activeRoom);
  const wallPhotos = memories.filter((m) => m.authorId === profile.uid && m.showInHome);

  const handleRoomClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!selectedItemId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setFurniture((prev) =>
      prev.map((item) =>
        item.id === selectedItemId
          ? { ...item, x: Math.max(8, Math.min(92, x)), y: Math.max(25, Math.min(88, y)) }
          : item
      )
    );
  };

  const handlePlaceBought = async (key: string, label: string, costCoins: number) => {
    try {
      await onBuyFurniture(key, label, costCoins, activeRoom);
      const newPlacement: FurniturePlacement = {
        id: `furn_${Date.now()}`,
        room: activeRoom,
        itemKey: key,
        label,
        x: 50,
        y: 65,
      };
      const nextFurn = [...furniture, newPlacement];
      setFurniture(nextFurn);
      setSelectedItemId(newPlacement.id);
      await onSaveHome({ ownerId: profile.uid, activeRoom, wallColors, furniture: nextFurn });
      setNotice(`«${label}» خریداری و در اتاق قرار داده شد!`);
      setTimeout(() => setNotice(''), 3000);
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'سکه کافی نیست');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveHome({ ownerId: profile.uid, activeRoom, wallColors, furniture });
      setNotice('دکوراسیون خانه مشترک ذخیره شد!');
      setTimeout(() => setNotice(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d051a] p-4 sm:p-6 pb-24" dir="rtl">
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Home className="w-6 h-6 text-pink-400" />
            <span>خانه مشترک جواد و پریا</span>
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="neon-cta-pink px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 min-h-[42px]"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'در حال ذخیره...' : 'ذخیره دکوراسیون'}</span>
            </button>
            <button type="button" onClick={onBack} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold min-h-[42px]">
              بازگشت
            </button>
          </div>
        </div>

        {notice && <div className="city-glass rounded-2xl p-3 text-xs font-bold text-amber-200">{notice}</div>}

        {/* 8 Rooms Selector */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {HOME_ROOMS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setActiveRoom(r.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border min-h-[42px] ${
                activeRoom === r.id ? 'bg-pink-600 border-pink-300 text-white' : 'bg-white/5 border-white/10 text-purple-200'
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Interactive Room Stage */}
          <div className="lg:col-span-8 space-y-3">
            <div
              onClick={handleRoomClick}
              className="relative h-[400px] sm:h-[460px] rounded-3xl border-2 border-pink-400/50 overflow-hidden cursor-pointer shadow-2xl"
              style={{
                background: `linear-gradient(180deg, ${currentWallColor} 0%, ${currentWallColor} 64%, ${floorTopColor} 64%, ${floorBottomColor} 100%)`,
              }}
            >
              {/* Room Header */}
              <div className="absolute top-4 right-4 bg-black/45 backdrop-blur-sm px-3.5 py-1.5 rounded-xl text-xs font-bold text-pink-200 border border-white/10">
                {currentRoomInfo.name} · {selectedItemId ? 'روی هر نقطه اتاق کلیک کنید تا وسیله جابه‌جا شود' : 'برای جابه‌جایی، یک وسیله را انتخاب کنید'}
              </div>

              {/* Framed Memories on the Wall */}
              <div className="absolute top-16 inset-x-6 flex items-center justify-center gap-4 flex-wrap pointer-events-none">
                {wallPhotos.slice(0, 3).map((mem) => (
                  <div
                    key={mem.id}
                    className={`w-24 h-20 rounded-xl overflow-hidden shadow-lg border-4 ${
                      mem.frameStyle === 'gold'
                        ? 'border-amber-400'
                        : mem.frameStyle === 'neon_pink'
                        ? 'border-pink-400'
                        : 'border-purple-300'
                    }`}
                  >
                    <img src={mem.imageUrl} alt={mem.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                ))}
              </div>

              {/* Placed Furniture */}
              {roomFurniture.map((f) => {
                const icon = FURNITURE_ICON_MAP[f.itemKey] || '🛋️';
                const isBonfire = f.itemKey === 'garden_bonfire';
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedItemId(selectedItemId === f.id ? null : f.id);
                    }}
                    style={{ left: `${f.x}%`, top: `${f.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-2 rounded-2xl text-xs font-bold transition shadow-lg border ${
                      selectedItemId === f.id
                        ? 'bg-pink-600 border-white scale-110 z-20'
                        : isBonfire
                        ? 'bg-orange-950/90 border-amber-400/80 text-amber-100 shadow-[0_0_22px_rgba(251,146,60,0.6)]'
                        : 'bg-purple-900/90 border-pink-300/60 hover:bg-purple-800'
                    }`}
                  >
                    {icon} {f.label}
                  </button>
                );
              })}
            </div>

            {selectedItemId && (
              <div className="flex items-center justify-between city-glass rounded-2xl p-3">
                <span className="text-xs text-pink-200">وسیله انتخاب شده است. برای جابه‌جایی روی فضای اتاق کلیک کنید.</span>
                <button
                  type="button"
                  onClick={() => {
                    setFurniture((prev) => prev.filter((item) => item.id !== selectedItemId));
                    setSelectedItemId(null);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-700 text-xs font-bold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف از اتاق</span>
                </button>
              </div>
            )}
          </div>

          {/* Decor & Furniture Controls */}
          <div className="lg:col-span-4 city-glass rounded-3xl p-5 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-pink-300 flex items-center gap-1.5 mb-2.5">
                <Palette className="w-4 h-4" />
                <span>تغییر رنگ دیوار ({currentRoomInfo.name})</span>
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {WALL_PALETTES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setWallColors((prev) => ({ ...prev, [activeRoom]: c }))}
                    className={`w-9 h-9 rounded-full border-2 ${currentWallColor === c ? 'border-white scale-110' : 'border-white/25'}`}
                    style={{ backgroundColor: c }}
                    aria-label={c}
                  />
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-amber-300 mb-2.5">خرید و چیدمان وسایل</h3>
              <div className="space-y-2 max-h-[300px] overflow-y-auto pl-1">
                {HOME_FURNITURE_CATALOG.map((item) => (
                  <div key={item.key} className="p-2.5 rounded-2xl bg-black/35 border border-white/10 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-white">{item.label}</div>
                      <div className="text-[11px] text-amber-300 tabular-nums">{item.costCoins} سکه</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePlaceBought(item.key, item.label, item.costCoins)}
                      className="neon-cta-pink px-3 py-1.5 rounded-xl text-xs font-bold min-h-[36px]"
                    >
                      خرید و چیدمان
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface MemoryMuseumProps {
  profile: UserPublic;
  memories: MemoryItem[];
  mode: 'album' | 'museum';
  onCreateMemory: (payload: {
    title: string;
    caption: string;
    albumName: string;
    frameStyle: 'gold' | 'neon_pink' | 'amethyst' | 'classic';
    locationName: string;
    memoryDate: string;
    isPrivate: boolean;
    showInHome: boolean;
    imageUrl: string;
  }) => Promise<void>;
  onToggleLike: (memory: MemoryItem) => Promise<void>;
  onDeleteMemory: (id: string) => Promise<void>;
  onToggleHomeDisplay: (memory: MemoryItem) => Promise<void>;
  onBack: () => void;
}

export const MemoryMuseumPage: React.FC<MemoryMuseumProps> = ({
  profile,
  memories,
  mode,
  onCreateMemory,
  onToggleLike,
  onDeleteMemory,
  onToggleHomeDisplay,
  onBack,
}) => {
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [albumName, setAlbumName] = useState('خاطرات شهر');
  const [frameStyle, setFrameStyle] = useState<'gold' | 'neon_pink' | 'amethyst' | 'classic'>('gold');
  const [locationName, setLocationName] = useState('میدان اصلی');
  const [memoryDate, setMemoryDate] = useState(new Date().toLocaleDateString('fa-IR'));
  const [isPrivate, setIsPrivate] = useState(false);
  const [showInHome, setShowInHome] = useState(true);
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filterAlbum, setFilterAlbum] = useState('همه');
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const visibleList = memories.filter((m) => {
    if (mode === 'album' && m.authorId !== profile.uid) return false;
    if (filterAlbum !== 'همه' && (m.albumName || 'خاطرات شهر') !== filterAlbum) return false;
    return true;
  });

  const albums = ['همه', ...Array.from(new Set(memories.map((m) => m.albumName || 'خاطرات شهر')))];

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploading(true);
    setError('');
    try {
      const url = await uploadImageFile(f);
      setImageUrl(url);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'آپلود ناموفق بود');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl || saving) return;
    setSaving(true);
    setError('');
    try {
      await onCreateMemory({
        title: title.trim(),
        caption: caption.trim(),
        albumName: albumName.trim() || 'خاطرات شهر',
        frameStyle,
        locationName: locationName.trim(),
        memoryDate: memoryDate.trim(),
        isPrivate,
        showInHome,
        imageUrl,
      });
      setTitle('');
      setCaption('');
      setImageUrl('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت خاطره');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d051a] p-4 sm:p-6 pb-24" dir="rtl">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            {mode === 'museum' ? <Sparkles className="w-6 h-6 text-amber-300" /> : <Images className="w-6 h-6 text-sky-300" />}
            <span>{mode === 'museum' ? 'موزه خاطرات جواد و پریا' : 'آلبوم عکس شخصی'}</span>
          </h2>
          <button type="button" onClick={onBack} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold min-h-[44px]">
            بازگشت
          </button>
        </div>

        {/* Upload Memory Form */}
        <form onSubmit={handleSubmit} className="city-glass rounded-3xl p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-pink-300 flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>ثبت عکس و خاطره جدید</span>
            </h3>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="عنوان خاطره..."
              maxLength={70}
              className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none min-h-[44px]"
            />
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="توضیحات یا یادداشت خاطره..."
              maxLength={350}
              rows={2}
              className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={albumName}
                onChange={(e) => setAlbumName(e.target.value)}
                placeholder="نام آلبوم"
                className="bg-black/45 border border-pink-400/35 rounded-xl px-3 py-2 text-xs text-white outline-none min-h-[40px]"
              />
              <input
                type="text"
                value={memoryDate}
                onChange={(e) => setMemoryDate(e.target.value)}
                placeholder="تاریخ"
                className="bg-black/45 border border-pink-400/35 rounded-xl px-3 py-2 text-xs text-white outline-none min-h-[40px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="مکان"
                className="bg-black/45 border border-pink-400/35 rounded-xl px-3 py-2 text-xs text-white outline-none min-h-[40px]"
              />
              <select
                value={frameStyle}
                onChange={(e) => setFrameStyle(e.target.value as 'gold' | 'neon_pink' | 'amethyst' | 'classic')}
                className="bg-black/50 border border-pink-400/35 rounded-xl px-3 py-2 text-xs text-white min-h-[40px]"
              >
                <option value="gold">قاب طلایی</option>
                <option value="neon_pink">قاب صورتی نئونی</option>
                <option value="amethyst">قاب بنفش</option>
                <option value="classic">قاب کلاسیک</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3">
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile} className="hidden" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex-1 min-h-[130px] rounded-2xl border-2 border-dashed border-pink-400/45 bg-black/35 hover:bg-black/50 flex flex-col items-center justify-center gap-2 overflow-hidden"
            >
              {imageUrl ? (
                <img src={imageUrl} alt="پیش‌نمایش" className="w-full h-36 object-cover" referrerPolicy="no-referrer" />
              ) : (
                <>
                  <Camera className="w-8 h-8 text-pink-300" />
                  <span className="text-xs font-bold text-purple-100">
                    {uploading ? 'در حال آپلود تصویر...' : 'انتخاب و آپلود عکس (حداکثر ۲ مگابایت)'}
                  </span>
                </>
              )}
            </button>

            <div className="flex flex-wrap items-center gap-4 text-xs text-purple-100">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} className="w-4 h-4 accent-pink-500" />
                <span>فقط خودم ببینم (خصوصی)</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={showInHome} onChange={(e) => setShowInHome(e.target.checked)} className="w-4 h-4 accent-pink-500" />
                <span>نمایش در خانه مشترک</span>
              </label>
            </div>

            {error && <p className="text-xs text-rose-300">{error}</p>}

            <button
              type="submit"
              disabled={saving || !imageUrl || !title.trim()}
              className="neon-cta-pink w-full py-3 rounded-xl font-bold text-sm min-h-[46px] disabled:opacity-50"
            >
              {saving ? 'در حال ثبت...' : 'افزودن به گالری و موزه'}
            </button>
          </div>
        </form>

        {/* Album Filter */}
        <div className="flex items-center gap-2 overflow-x-auto">
          {albums.map((alb) => (
            <button
              key={alb}
              type="button"
              onClick={() => setFilterAlbum(alb)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border ${
                filterAlbum === alb ? 'bg-pink-600 border-pink-300 text-white' : 'bg-white/5 border-white/10 text-purple-200'
              }`}
            >
              {alb}
            </button>
          ))}
        </div>

        {/* Framed Gallery */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleList.length === 0 ? (
            <div className="col-span-full city-glass rounded-3xl p-8 text-center text-sm text-purple-200/70">
              هنوز عکسی در این بخش ثبت نشده است.
            </div>
          ) : (
            visibleList.map((mem) => {
              const frameClass =
                mem.frameStyle === 'gold'
                  ? 'border-4 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.3)]'
                  : mem.frameStyle === 'neon_pink'
                  ? 'border-4 border-pink-400 shadow-[0_0_20px_rgba(236,72,153,0.4)]'
                  : mem.frameStyle === 'amethyst'
                  ? 'border-4 border-purple-400'
                  : 'border-2 border-white/30';

              return (
                <div key={mem.id} className="city-glass rounded-3xl p-4 space-y-3 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <div className={`rounded-2xl overflow-hidden aspect-[4/3] ${frameClass}`}>
                      <img src={mem.imageUrl} alt={mem.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-extrabold text-sm text-white truncate">{mem.title}</h4>
                      {mem.isPrivate ? (
                        <Lock className="w-4 h-4 text-amber-300 shrink-0" />
                      ) : (
                        <Unlock className="w-4 h-4 text-emerald-300 shrink-0" />
                      )}
                    </div>
                    {mem.caption && <p className="text-xs text-purple-100/80 leading-relaxed">{mem.caption}</p>}
                    <div className="text-[11px] text-pink-300 flex items-center gap-1.5 flex-wrap">
                      <span>{mem.authorName}</span>
                      <span>·</span>
                      <span>{mem.albumName || 'خاطرات شهر'}</span>
                      {mem.memoryDate && (
                        <>
                          <span>·</span>
                          <span>{mem.memoryDate}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => onToggleLike(mem)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-pink-500/20 text-xs font-bold tabular-nums min-h-[38px]"
                    >
                      <Heart className="w-4 h-4 text-pink-400 fill-pink-500" />
                      <span>{mem.likesCount}</span>
                    </button>

                    {mem.authorId === profile.uid && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleHomeDisplay(mem)}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 min-h-[38px] ${
                            mem.showInHome ? 'bg-emerald-600/40 text-emerald-200' : 'bg-white/10 text-purple-200'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>در خانه</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMemory(mem.id)}
                          className="p-2 rounded-xl bg-rose-950/70 hover:bg-rose-900 text-rose-200 min-h-[38px] min-w-[38px] flex items-center justify-center"
                          title="حذف عکس"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
