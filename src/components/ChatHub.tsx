import React, { useEffect, useRef, useState } from 'react';
import {
  Ban,
  Flag,
  ImagePlus,
  MessageCircle,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { ASSETS } from '../constants/gameData';
import { ChatMessage, GroupItem, OnlinePlayer, UserPublic } from '../types';
import { uploadImageFile } from '../utils/upload';

interface ChatHubProps {
  profile: UserPublic;
  activeTab: 'public' | 'dm' | 'group';
  activeRoomId: string;
  activeRoomTitle: string;
  dmTarget: UserPublic | OnlinePlayer | null;
  messages: ChatMessage[];
  groups: GroupItem[];
  allUsers: UserPublic[];
  blockedUsers: string[];
  onSwitchRoom: (tab: 'public' | 'dm' | 'group', roomId: string, title: string, target?: UserPublic | OnlinePlayer) => void;
  onSendMessage: (roomType: 'public' | 'group' | 'dm', roomId: string, text: string, imageUrl?: string, recipientId?: string) => Promise<void>;
  onDeleteMessage: (id: string, roomId: string) => Promise<void>;
  onReportMessage: (msg: ChatMessage, reason: string) => Promise<void>;
  onBlockUser: (targetUid: string) => Promise<void>;
  onBack: () => void;
}

export const ChatHub: React.FC<ChatHubProps> = ({
  profile,
  activeTab,
  activeRoomId,
  activeRoomTitle,
  dmTarget,
  messages,
  groups,
  allUsers,
  blockedUsers,
  onSwitchRoom,
  onSendMessage,
  onDeleteMessage,
  onReportMessage,
  onBlockUser,
  onBack,
}) => {
  const [text, setText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [reportTarget, setReportTarget] = useState<ChatMessage | null>(null);
  const [reportReason, setReportReason] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const visibleMessages = messages.filter((m) => !blockedUsers.includes(m.senderId));

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [visibleMessages.length, activeRoomId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    setError('');
    try {
      await onSendMessage(activeTab, activeRoomId, text.trim(), undefined, dmTarget?.uid);
      setText('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در ارسال پیام');
    } finally {
      setSending(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const url = await uploadImageFile(file);
      await onSendMessage(activeTab, activeRoomId, '', url, dmTarget?.uid);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در آپلود تصویر');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div className="min-h-screen bg-[#0d051a] p-3 sm:p-6 pb-24" dir="rtl">
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <MessageCircle className="w-6 h-6 text-pink-400" />
            <span>گفت‌وگوی زنده جواد و پریا</span>
          </h2>
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold min-h-[44px]"
          >
            بازگشت
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[74vh] min-h-[520px]">
          {/* Rooms & Conversations Sidebar */}
          <aside className="lg:col-span-4 city-glass rounded-3xl p-4 flex flex-col gap-3 overflow-y-auto">
            <button
              type="button"
              onClick={() => onSwitchRoom('public', 'public', 'چت عمومی شهر')}
              className={`p-3 rounded-2xl text-right font-bold text-sm border transition min-h-[48px] ${
                activeTab === 'public' ? 'bg-pink-600/40 border-pink-400 text-white' : 'bg-white/5 border-white/10 text-purple-200'
              }`}
            >
              🏙️ چت عمومی شهر
            </button>

            <div>
              <h3 className="text-xs font-bold text-pink-300 mb-2 flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                <span>اتاق‌های گروهی</span>
              </h3>
              <div className="space-y-1.5">
                {groups.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onSwitchRoom('group', `group:${g.id}`, `گروه: ${g.name}`)}
                    className={`w-full p-2.5 rounded-xl text-right text-xs font-bold border transition min-h-[44px] ${
                      activeRoomId === `group:${g.id}` ? 'bg-purple-600/45 border-pink-400 text-white' : 'bg-black/25 border-white/10 text-purple-100'
                    }`}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-pink-300 mb-2">چت خصوصی با شهروندان</h3>
              <div className="space-y-1.5">
                {allUsers
                  .filter((u) => u.uid !== profile.uid)
                  .slice(0, 12)
                  .map((u) => {
                    const pairId = [profile.uid, u.uid].sort().join('_');
                    const dmRoom = `dm:${pairId}`;
                    return (
                      <button
                        key={u.uid}
                        type="button"
                        onClick={() => onSwitchRoom('dm', dmRoom, `گفت‌وگو با ${u.displayName}`, u)}
                        className={`w-full p-2 rounded-xl flex items-center justify-between gap-2 text-right border transition min-h-[46px] ${
                          activeRoomId === dmRoom ? 'bg-pink-600/40 border-pink-400' : 'bg-black/25 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={u.avatarUrl || ASSETS.avatarParia}
                            alt={u.displayName}
                            className="w-8 h-8 rounded-full object-cover shrink-0"
                            referrerPolicy="no-referrer"
                          />
                          <span className="text-xs font-bold text-white truncate">{u.displayName}</span>
                        </div>
                        <span className={`w-2 h-2 rounded-full shrink-0 ${u.isOnline ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                      </button>
                    );
                  })}
              </div>
            </div>
          </aside>

          {/* Active Chat Stream */}
          <section className="lg:col-span-8 city-glass rounded-3xl p-4 flex flex-col overflow-hidden">
            <div className="pb-3 border-b border-pink-500/25 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-white">{activeRoomTitle}</h3>
                {activeTab === 'dm' && dmTarget && (
                  <p className="text-xs text-emerald-300">{dmTarget.isOnline ? 'آنلاین' : 'آفلاین'}</p>
                )}
              </div>
              {activeTab === 'dm' && dmTarget && (
                <button
                  type="button"
                  onClick={() => onBlockUser(dmTarget.uid)}
                  className="px-3 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-400/35 text-xs text-rose-200 flex items-center gap-1 min-h-[38px]"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>{blockedUsers.includes(dmTarget.uid) ? 'رفع مسدودیت' : 'مسدود کردن کاربر'}</span>
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-3 pl-1">
              {visibleMessages.length === 0 ? (
                <p className="text-center text-sm text-purple-200/60 py-10">هنوز پیامی در این گفتگو ثبت نشده است.</p>
              ) : (
                visibleMessages.map((msg) => {
                  const isMine = msg.senderId === profile.uid;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-start' : 'items-end'}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl p-3 space-y-1.5 border ${
                          isMine
                            ? 'bg-pink-600/35 border-pink-400/50 text-white'
                            : 'bg-black/45 border-purple-400/30 text-purple-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 text-[11px]">
                          <span className="font-extrabold text-pink-300">{msg.senderName}</span>
                          <span className="text-purple-200/60 tabular-nums">{formatTime(msg.createdAt)}</span>
                        </div>
                        {msg.text && <p className="text-sm leading-relaxed break-words">{msg.text}</p>}
                        {msg.imageUrl && (
                          <img
                            src={msg.imageUrl}
                            alt="تصویر ارسالی"
                            className="rounded-xl max-h-56 w-auto object-cover border border-white/15"
                            referrerPolicy="no-referrer"
                          />
                        )}
                        <div className="flex items-center gap-2 pt-1">
                          {isMine ? (
                            <button
                              type="button"
                              onClick={() => onDeleteMessage(msg.id, msg.roomId)}
                              className="text-[11px] text-rose-300 hover:text-rose-200 flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>حذف</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setReportTarget(msg)}
                              className="text-[11px] text-amber-300 hover:text-amber-200 flex items-center gap-1"
                            >
                              <Flag className="w-3 h-3" />
                              <span>گزارش</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            {error && <p className="text-xs text-rose-300 mb-2">{error}</p>}

            <form onSubmit={handleSend} className="pt-2 border-t border-pink-500/25 flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-pink-200 min-h-[44px] min-w-[44px] flex items-center justify-center"
                title="ارسال عکس"
              >
                <ImagePlus className="w-5 h-5" />
              </button>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={uploading ? 'در حال آپلود تصویر...' : 'پیام خود را بنویسید...'}
                maxLength={1000}
                className="flex-1 bg-black/45 border border-pink-400/35 focus:border-pink-400 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none min-h-[44px]"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="neon-cta-pink px-5 py-2.5 rounded-xl font-bold text-sm min-h-[44px] flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">ارسال</span>
              </button>
            </form>
          </section>
        </div>
      </div>

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" dir="rtl">
          <div className="city-glass max-w-md w-full rounded-3xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-amber-300">گزارش پیام به مدیریت پریا</h3>
            <p className="text-xs text-purple-200 bg-black/35 p-3 rounded-xl">«{reportTarget.text || 'تصویر'}»</p>
            <input
              type="text"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="علت گزارش را بنویسید (مثلاً مزاحمت یا توهین)..."
              maxLength={180}
              className="w-full bg-black/45 border border-pink-400/35 rounded-xl px-3 py-2.5 text-sm text-white outline-none min-h-[44px]"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (!reportReason.trim()) return;
                  await onReportMessage(reportTarget, reportReason.trim());
                  setReportReason('');
                  setReportTarget(null);
                }}
                className="neon-cta-pink flex-1 py-2.5 rounded-xl font-bold text-sm min-h-[44px]"
              >
                ثبت گزارش
              </button>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="px-4 py-2.5 rounded-xl bg-white/10 text-sm font-bold min-h-[44px]"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
