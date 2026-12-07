import { CharacterConfig } from '../types';

export const ASSETS = {
  nightCityBackdrop: '/src/assets/images/lush_fire_city_1796588469336.jpg',
  avatarParia: '/src/assets/images/avatar_paria_1796578350044.jpg',
  avatarJavad: '/src/assets/images/avatar_javad_1796578350258.jpg',
  coupleCenterCity: '/src/assets/images/couple_center_city_1796578351171.jpg',
  giftBox: '/src/assets/images/gift_diamond_rose_1796578350563.jpg',
};

export const DEFAULT_CHARACTER_CONFIG: CharacterConfig = {
  hair: 'موج‌دار شبانه',
  outfit: 'کت مخمل نئونی',
  outfitColor: '#ec4899',
  shoes: 'کتانی درخشان',
  accessory: 'تاج طلایی',
  skinTone: '#f5c6a5',
};

export interface CityVenue {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  targetPage?: 'chat' | 'games' | 'store' | 'shared_home' | 'museum' | 'groups';
}

export const CITY_VENUES: CityVenue[] = [
  { id: 'plaza', name: 'میدان اصلی', subtitle: 'قلب تپنده شهر جواد و پریا با فواره نورانی', x: 1020, y: 680, w: 360, h: 240, color: '#ec4899' },
  { id: 'park', name: 'پارک عاشقانه', subtitle: 'نیمکت‌های نورانی زیر درختان شکوفه', x: 340, y: 360, w: 320, h: 220, color: '#f472b6' },
  { id: 'cafe', name: 'کافه ستاره', subtitle: 'نوشیدنی گرم و گپ‌وگفت با دوستان', x: 720, y: 260, w: 280, h: 200, color: '#fbbf24', targetPage: 'chat' },
  { id: 'restaurant', name: 'رستوران آمتیست', subtitle: 'شام رمانتیک زیر نور شمع', x: 1440, y: 240, w: 300, h: 200, color: '#c084fc' },
  { id: 'mall', name: 'مرکز خرید', subtitle: 'فروشگاه لباس، الماس و دکور خانه', x: 1840, y: 360, w: 320, h: 230, color: '#f43f5e', targetPage: 'store' },
  { id: 'cinema', name: 'سینما شبانه', subtitle: 'نمایش فیلم و خاطرات مشترک', x: 260, y: 740, w: 300, h: 220, color: '#818cf8', targetPage: 'museum' },
  { id: 'garden', name: 'باغ گل', subtitle: 'باغ گل‌های نئونی و رزهای بنفش', x: 640, y: 1080, w: 320, h: 220, color: '#34d399' },
  { id: 'beach', name: 'ساحل مهتاب', subtitle: 'اسکله آرام کنار امواج نقره‌ای', x: 1080, y: 1220, w: 380, h: 240, color: '#38bdf8' },
  { id: 'arcade', name: 'سالن بازی', subtitle: 'مسابقات دونفره و چالش‌های هیجان‌انگیز', x: 1620, y: 1100, w: 320, h: 220, color: '#fb923c', targetPage: 'games' },
  { id: 'homes', name: 'خانه‌های کاربران', subtitle: 'ورود به خانه مشترک جواد و پریا', x: 1920, y: 740, w: 320, h: 220, color: '#e879f9', targetPage: 'shared_home' },
  { id: 'lounge', name: 'سالن گفت‌وگو', subtitle: 'اتاق‌های گروهی و گفتگوی زنده', x: 1060, y: 240, w: 300, h: 190, color: '#a855f7', targetPage: 'groups' },
];

export const HOME_ROOMS = [
  { id: 'living', name: 'پذیرایی بزرگ', defaultColor: '#3b125e' },
  { id: 'kitchen', name: 'آشپزخانه', defaultColor: '#2c184c' },
  { id: 'bedroom', name: 'اتاق خواب', defaultColor: '#4c114b' },
  { id: 'yard', name: 'حیاط', defaultColor: '#172554' },
  { id: 'pool', name: 'استخر', defaultColor: '#0f294a' },
  { id: 'garden', name: 'باغ گل', defaultColor: '#261347' },
  { id: 'memories', name: 'اتاق خاطرات', defaultColor: '#3f0e40' },
  { id: 'gallery', name: 'سالن عکس', defaultColor: '#240f3d' },
];

export const HOME_FURNITURE_CATALOG = [
  { key: 'sofa_velvet', label: 'مبل مخمل صورتی', costCoins: 150 },
  { key: 'tv_neon', label: 'تلویزیون بزرگ دیوارکوب', costCoins: 220 },
  { key: 'chandelier', label: 'لوستر طلایی شبانه', costCoins: 300 },
  { key: 'piano', label: 'پیانو کلاسیک', costCoins: 350 },
  { key: 'flower_vase', label: 'گلدان رز بنفش', costCoins: 90 },
  { key: 'heart_lamp', label: 'آباژور قلب نئونی', costCoins: 120 },
  { key: 'pool_lounger', label: 'تخت کنار استخر', costCoins: 180 },
  { key: 'memory_frame', label: 'قاب عکس یادگاری', costCoins: 100 },
  { key: 'garden_bonfire', label: 'آتش‌دان رمانتیک حیاط', costCoins: 140 },
  { key: 'emerald_blossom_tree', label: 'درخت سرسبز و شکوفه', costCoins: 110 },
];

export const DEFAULT_STORE_ITEMS = [
  {
    id: 'item_crown_royal',
    title: 'تاج الماس پریا',
    description: 'اکسسوری طلایی درخشان مخصوص شخصیت در شهر',
    category: 'outfit' as const,
    priceDiamonds: 25,
    priceCoins: 0,
    iconKey: 'crown',
    isActive: true,
  },
  {
    id: 'item_jacket_neon',
    title: 'کت اسپرت بنفش جواد',
    description: 'لباس ویژه شبانه با حاشیه نئونی',
    category: 'outfit' as const,
    priceDiamonds: 0,
    priceCoins: 280,
    iconKey: 'shirt',
    isActive: true,
  },
  {
    id: 'item_sofa_luxury',
    title: 'ست مبل سلطنتی خانه مشترک',
    description: 'مبلمان مخمل برای پذیرایی بزرگ خانه',
    category: 'furniture' as const,
    priceDiamonds: 0,
    priceCoins: 350,
    iconKey: 'sofa',
    isActive: true,
  },
  {
    id: 'item_frame_gold',
    title: 'قاب عکس طلایی موزه',
    description: 'قاب اختصاصی برای نمایش خاطرات در خانه',
    category: 'frame' as const,
    priceDiamonds: 10,
    priceCoins: 150,
    iconKey: 'frame',
    isActive: true,
  },
  {
    id: 'item_rose_gift',
    title: 'باکس الماس و رز صورتی',
    description: 'هدیه رمانتیک قابل ارسال به دوستان و گروه',
    category: 'gift' as const,
    priceDiamonds: 15,
    priceCoins: 0,
    iconKey: 'gift',
    isActive: true,
  },
  {
    id: 'item_vip_badge',
    title: 'نشان طلایی عشق واقعی',
    description: 'نشان ویژه کنار نام کاربری در چت و شهر',
    category: 'vip' as const,
    priceDiamonds: 40,
    priceCoins: 0,
    iconKey: 'sparkles',
    isActive: true,
  },
];

export const DEFAULT_MISSIONS = [
  {
    id: 'mission_daily_login',
    title: 'ورود روزانه به شهر',
    description: 'امروز وارد شهر جواد و پریا شوید و جایزه بگیرید',
    cadence: 'daily' as const,
    actionKey: 'login' as const,
    targetCount: 1,
    rewardCoins: 100,
    rewardXp: 40,
    isActive: true,
  },
  {
    id: 'mission_daily_chat',
    title: 'سلام در چت عمومی',
    description: 'حداقل ۳ پیام در گفت‌وگوی زنده شهر ارسال کنید',
    cadence: 'daily' as const,
    actionKey: 'chat' as const,
    targetCount: 3,
    rewardCoins: 150,
    rewardXp: 60,
    isActive: true,
  },
  {
    id: 'mission_daily_game',
    title: 'چالش سالن بازی',
    description: 'در یک بازی سرگرمی شرکت کنید و امتیاز بگیرید',
    cadence: 'daily' as const,
    actionKey: 'game' as const,
    targetCount: 1,
    rewardCoins: 200,
    rewardXp: 80,
    isActive: true,
  },
  {
    id: 'mission_weekly_friend',
    title: 'پیدا کردن دوست جدید',
    description: 'یک درخواست دوستی ارسال کنید یا بپذیرید',
    cadence: 'weekly' as const,
    actionKey: 'friend' as const,
    targetCount: 1,
    rewardCoins: 350,
    rewardXp: 150,
    isActive: true,
  },
  {
    id: 'mission_weekly_group',
    title: 'عضویت در گروه اجتماعی',
    description: 'عضو یک گروه شوید یا گروه تازه بسازید',
    cadence: 'weekly' as const,
    actionKey: 'group' as const,
    targetCount: 1,
    rewardCoins: 300,
    rewardXp: 120,
    isActive: true,
  },
];

export const PERSIAN_WORDS = [
  { word: 'عشق', hint: 'شعار اصلی شهر جواد و پریا' },
  { word: 'الماس', hint: 'واحد پول ارزشمند و درخشان بازی' },
  { word: 'خاطره', hint: 'چیزی که در موزه عکس ثبت می‌شود' },
  { word: 'ستاره', hint: 'در آسمان شب شهر می‌درخشد' },
  { word: 'دوستی', hint: 'پیوند صمیمی بین شهروندان' },
  { word: 'مهتاب', hint: 'نور نقره‌ای روی ساحل شهر' },
  { word: 'پریا', hint: 'سازنده و ملکه این شهر' },
];

export const TRIVIA_QUESTIONS = [
  {
    q: 'شعار اصلی بازی Javad & Paria چیست؟',
    options: ['دوستی، خاطره و عشق واقعی', 'سرعت و مسابقه', 'شهر تاریک', 'رقابت بی‌پایان'],
    answer: 0,
  },
  {
    q: 'نام سازنده و مالک اصلی این بازی کیست؟',
    options: ['سارا', 'پریا چشم‌رنگی', 'مریم', 'نیلوفر'],
    answer: 1,
  },
  {
    q: 'برای نگهداری عکس‌های یادگاری در خانه به کدام بخش می‌رویم؟',
    options: ['موزه خاطرات', 'سالن بازی', 'مرکز خرید', 'استخر'],
    answer: 0,
  },
  {
    q: 'کدام مکان در کنار اسکله و آب‌های نقره‌ای شهر قرار دارد؟',
    options: ['کافه ستاره', 'ساحل مهتاب', 'سینما', 'رستوران'],
    answer: 1,
  },
];
