import { auth } from '../firebase';

export async function uploadImageFile(file: File): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
    throw new Error('فقط فرمت‌های تصویری PNG، JPG و WEBP پشتیبانی می‌شوند.');
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('حجم تصویر نباید بیشتر از ۲ مگابایت باشد.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('خواندن فایل تصویر ناموفق بود'));
    reader.readAsDataURL(file);
  });

  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('لطفاً ابتدا وارد حساب کاربری شوید.');

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ dataUrl }),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || 'آپلود تصویر ناموفق بود');
  }
  return json.url as string;
}
