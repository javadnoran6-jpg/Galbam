import React, { useEffect, useState } from 'react';
import {
  Brain,
  Car,
  Dices,
  Flag,
  Gamepad2,
  HelpCircle,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { PERSIAN_WORDS, TRIVIA_QUESTIONS } from '../constants/gameData';
import { GameRoomState, UserPublic } from '../types';

interface GamesArenaProps {
  profile: UserPublic;
  gameRooms: GameRoomState[];
  activeRoom: GameRoomState | null;
  onCreateRoom: (gameType: GameRoomState['gameType']) => void;
  onJoinRoom: (roomId: string) => void;
  onRoomAction: (roomId: string, action: string, value?: number | string) => void;
  onLeaveRoom: (roomId: string) => void;
  onRecordWin: (gameType: 'racing' | 'speed' | 'dice' | 'word' | 'trivia' | 'memory' | 'coop' | 'xo', rewardCoins: number, opponentName: string, won: boolean) => Promise<void>;
  onBack: () => void;
}

type MiniGameId = 'xo' | 'dice' | 'racing' | 'speed' | 'word' | 'trivia' | 'memory' | 'coop';

const GAME_CARDS: { id: MiniGameId; title: string; desc: string; icon: React.ReactNode; multiplayer: boolean }[] = [
  { id: 'racing', title: '۱. ماشین‌سواری دونفره', desc: 'رقابت با ماشین بنفش در بلوار شبانه', icon: <Car className="w-6 h-6 text-pink-300" />, multiplayer: true },
  { id: 'speed', title: '۲. مسابقه سرعت', desc: 'سرعت عمل و واکنش سریع در ثانیه‌ها', icon: <Zap className="w-6 h-6 text-amber-300" />, multiplayer: true },
  { id: 'dice', title: '۳. تاس دونفره', desc: 'نبرد تاس شانس روی میز سلطنتی', icon: <Dices className="w-6 h-6 text-purple-300" />, multiplayer: true },
  { id: 'word', title: '۴. بازی حدس کلمه', desc: 'کشف کلمات فارسی شهر با راهنما', icon: <HelpCircle className="w-6 h-6 text-sky-300" />, multiplayer: true },
  { id: 'trivia', title: '۵. مسابقه اطلاعات عمومی', desc: 'چالش پرسش و پاسخ ۴ گزینه‌ای', icon: <Trophy className="w-6 h-6 text-yellow-300" />, multiplayer: true },
  { id: 'memory', title: '۶. بازی حافظه', desc: 'پیدا کردن جفت کارت‌های هم‌شکل', icon: <Brain className="w-6 h-6 text-emerald-300" />, multiplayer: false },
  { id: 'coop', title: '۷. مأموریت‌های گروهی', desc: 'چالش هماهنگی تیمی برای سکه ویژه', icon: <Users className="w-6 h-6 text-fuchsia-300" />, multiplayer: false },
  { id: 'xo', title: '۸. مسابقات دوستانه (دوز)', desc: 'دوز ۳×۳ دونفره آنلاین یا با رقیب شهر', icon: <Gamepad2 className="w-6 h-6 text-rose-300" />, multiplayer: true },
];

export const GamesArena: React.FC<GamesArenaProps> = ({
  profile,
  gameRooms,
  activeRoom,
  onCreateRoom,
  onJoinRoom,
  onRoomAction,
  onLeaveRoom,
  onRecordWin,
  onBack,
}) => {
  const [selectedGame, setSelectedGame] = useState<MiniGameId | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  // Local Solo/Bot fallback states so every game works both solo and online 2P
  const [xoBoard, setXoBoard] = useState<(string | null)[]>(Array(9).fill(null));
  const [xoFinished, setXoFinished] = useState<string | null>(null);

  const [diceRoll, setDiceRoll] = useState<{ me: number; opp: number } | null>(null);

  const [raceDist, setRaceDist] = useState(0);
  const [oppDist, setOppDist] = useState(0);
  const [raceActive, setRaceActive] = useState(false);

  const [speedClicks, setSpeedClicks] = useState(0);
  const [speedTime, setSpeedTime] = useState(10);
  const [speedRunning, setSpeedRunning] = useState(false);

  const [wordIdx, setWordIdx] = useState(0);
  const [wordGuess, setWordGuess] = useState('');

  const [triviaIdx, setTriviaIdx] = useState(0);
  const [triviaScore, setTriviaScore] = useState(0);

  const [memCards, setMemCards] = useState<{ id: number; sym: string; open: boolean; matched: boolean }[]>([]);
  const [memPick, setMemPick] = useState<number[]>([]);

  const [coopSteps, setCoopSteps] = useState<boolean[]>([false, false, false, false]);

  // Speed timer loop
  useEffect(() => {
    if (!speedRunning) return;
    if (speedTime <= 0) {
      setSpeedRunning(false);
      const won = speedClicks >= 20;
      setStatusMsg(won ? `عالی! ${speedClicks} ضربه در ۱۰ ثانیه (+80 سکه)` : `${speedClicks} ضربه ثبت شد (+25 سکه)`);
      onRecordWin('speed', won ? 80 : 25, 'چالش سرعت', won);
      return;
    }
    const t = setTimeout(() => setSpeedTime((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [speedRunning, speedTime, speedClicks, onRecordWin]);

  // Racing opponent loop
  useEffect(() => {
    if (!raceActive) return;
    const t = setInterval(() => {
      setOppDist((d) => {
        const next = d + 4 + Math.random() * 5;
        if (next >= 100) {
          setRaceActive(false);
          setStatusMsg('مسابقه تمام شد! رقیب زودتر رسید (+20 سکه مشارکت)');
          onRecordWin('racing', 20, 'راننده شهر', false);
          return 100;
        }
        return next;
      });
    }, 350);
    return () => clearInterval(t);
  }, [raceActive, onRecordWin]);

  const initMemory = () => {
    const syms = ['💖', '👑', '💎', '🌹', '🚗', '⭐'];
    const deck = [...syms, ...syms]
      .sort(() => Math.random() - 0.5)
      .map((sym, idx) => ({ id: idx, sym, open: false, matched: false }));
    setMemCards(deck);
    setMemPick([]);
    setStatusMsg('');
  };

  const handleXoMove = (i: number) => {
    if (xoBoard[i] || xoFinished) return;
    const next = [...xoBoard];
    next[i] = 'X';
    const check = (b: (string | null)[]) => {
      const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      for (const [a,b1,c] of wins) if (b[a] && b[a] === b[b1] && b[a] === b[c]) return b[a];
      return b.every(Boolean) ? 'draw' : null;
    };
    let w = check(next);
    if (!w) {
      const empties = next.map((v, idx) => (v === null ? idx : -1)).filter((v) => v >= 0);
      if (empties.length > 0) {
        const botIdx = empties[Math.floor(Math.random() * empties.length)];
        next[botIdx] = 'O';
        w = check(next);
      }
    }
    setXoBoard(next);
    if (w) {
      setXoFinished(w);
      const won = w === 'X';
      setStatusMsg(won ? 'تبریک! شما برنده دوز شدید (+90 سکه)' : w === 'draw' ? 'مساوی! (+30 سکه)' : 'این بار حریف برد (+15 سکه)');
      onRecordWin('xo', won ? 90 : w === 'draw' ? 30 : 15, 'حریف شهر', won);
    }
  };

  // Multiplayer room view
  if (activeRoom) {
    const isMyTurn = activeRoom.turn === profile.uid;
    return (
      <div className="min-h-screen bg-[#0d051a] p-4 sm:p-6 pb-24" dir="rtl">
        <div className="max-w-2xl mx-auto city-glass rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-pink-300">اتاق دونفره زنده #{activeRoom.id}</h2>
            <button
              type="button"
              onClick={() => onLeaveRoom(activeRoom.id)}
              className="px-3.5 py-2 rounded-xl bg-white/10 text-xs font-bold min-h-[40px]"
            >
              خروج از اتاق
            </button>
          </div>

          <div className="p-3 rounded-2xl bg-black/35 flex items-center justify-between text-xs font-bold">
            <span>میزبان: {activeRoom.hostName} ({activeRoom.scores[activeRoom.hostId] || 0})</span>
            <span className="text-amber-300">{activeRoom.status === 'waiting' ? 'در انتظار بازیکن دوم...' : activeRoom.status === 'playing' ? 'در حال بازی' : 'پایان مسابقه'}</span>
            <span>مهمان: {activeRoom.guestName || '---'} ({activeRoom.guestId ? activeRoom.scores[activeRoom.guestId] || 0 : 0})</span>
          </div>

          {activeRoom.status === 'playing' && activeRoom.gameType === 'xo' && activeRoom.board && (
            <div className="space-y-3 text-center">
              <p className="text-sm font-bold text-pink-200">{isMyTurn ? 'نوبت شماست!' : 'نوبت حریف...'}</p>
              <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto">
                {activeRoom.board.map((cell, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={!isMyTurn || cell !== null}
                    onClick={() => onRoomAction(activeRoom.id, 'move', idx)}
                    className="h-20 rounded-2xl bg-black/45 border border-pink-400/40 text-2xl font-extrabold text-white hover:bg-pink-500/20"
                  >
                    {cell === 'X' ? '💖' : cell === 'O' ? '👑' : ''}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeRoom.status === 'playing' && activeRoom.gameType === 'dice' && (
            <div className="text-center space-y-4">
              <button
                type="button"
                onClick={() => onRoomAction(activeRoom.id, 'roll')}
                className="neon-cta-pink px-8 py-4 rounded-2xl font-extrabold text-base"
              >
                🎲 انداختن تاس دونفره
              </button>
            </div>
          )}

          {activeRoom.status === 'playing' && (activeRoom.gameType === 'racing' || activeRoom.gameType === 'speed') && (
            <div className="space-y-4 text-center">
              <div className="space-y-2 text-right text-xs">
                <div>{activeRoom.hostName}: {activeRoom.scores[activeRoom.hostId] || 0}%</div>
                <div className="h-3 bg-black/50 rounded-full overflow-hidden">
                  <div className="h-full bg-pink-500" style={{ width: `${activeRoom.scores[activeRoom.hostId] || 0}%` }} />
                </div>
                {activeRoom.guestId && (
                  <>
                    <div>{activeRoom.guestName}: {activeRoom.scores[activeRoom.guestId] || 0}%</div>
                    <div className="h-3 bg-black/50 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-400" style={{ width: `${activeRoom.scores[activeRoom.guestId] || 0}%` }} />
                    </div>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => onRoomAction(activeRoom.id, 'progress', 8)}
                className="neon-cta-pink px-8 py-4 rounded-2xl font-extrabold text-base active:scale-95"
              >
                ⚡ شتاب و حرکت!
              </button>
            </div>
          )}

          {activeRoom.status === 'finished' && (
            <div className="text-center space-y-3 p-4 rounded-2xl bg-emerald-950/40 border border-emerald-400/40">
              <h3 className="text-lg font-extrabold text-amber-300">
                {activeRoom.winnerId === 'draw'
                  ? 'بازی مساوی شد!'
                  : activeRoom.winnerId === profile.uid
                  ? 'تبریک! شما برنده مسابقه دونفره شدید!'
                  : 'رقیب شما برنده این دست شد!'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  const won = activeRoom.winnerId === profile.uid;
                  onRecordWin(activeRoom.gameType, won ? 120 : 30, activeRoom.guestName || activeRoom.hostName, won);
                  onLeaveRoom(activeRoom.id);
                }}
                className="neon-cta-pink px-6 py-2.5 rounded-xl font-bold text-sm"
              >
                ثبت جایزه و بازگشت
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d051a] p-4 sm:p-6 pb-24" dir="rtl">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Gamepad2 className="w-6 h-6 text-amber-300" />
            <span>سالن بازی‌های سرگرمی و دونفره</span>
          </h2>
          <button type="button" onClick={onBack} className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-bold min-h-[44px]">
            بازگشت
          </button>
        </div>

        {/* Live Open Multiplayer Rooms */}
        {gameRooms.length > 0 && (
          <div className="city-glass rounded-3xl p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-emerald-300">اتاق‌های دونفره آماده پیوستن</h3>
            <div className="flex flex-wrap gap-2">
              {gameRooms.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  disabled={r.hostId === profile.uid || r.status !== 'waiting'}
                  onClick={() => onJoinRoom(r.id)}
                  className="px-3.5 py-2 rounded-xl bg-purple-700/70 hover:bg-purple-600 border border-pink-400/40 text-xs font-bold min-h-[40px] disabled:opacity-50"
                >
                  اتاق #{r.id} · {r.hostName} ({r.gameType})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 8 Games Grid */}
        {!selectedGame ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {GAME_CARDS.map((g) => (
              <div key={g.id} className="city-glass rounded-3xl p-4 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-black/40 border border-pink-400/30 flex items-center justify-center">
                    {g.icon}
                  </div>
                  <h3 className="text-sm font-extrabold text-white">{g.title}</h3>
                  <p className="text-xs text-purple-200/80">{g.desc}</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGame(g.id);
                      setStatusMsg('');
                      if (g.id === 'memory') initMemory();
                    }}
                    className="neon-cta-pink w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 min-h-[42px]"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>شروع بازی</span>
                  </button>
                  {g.multiplayer && (
                    <button
                      type="button"
                      onClick={() => onCreateRoom(g.id as GameRoomState['gameType'])}
                      className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-bold min-h-[38px]"
                    >
                      ساخت اتاق دونفره آنلاین
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="city-glass rounded-3xl p-6 space-y-5 max-w-2xl mx-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-pink-300">
                {GAME_CARDS.find((c) => c.id === selectedGame)?.title}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setSelectedGame(null);
                  setSpeedRunning(false);
                  setRaceActive(false);
                }}
                className="px-3.5 py-2 rounded-xl bg-white/10 text-xs font-bold min-h-[40px]"
              >
                لیست بازی‌ها
              </button>
            </div>

            {statusMsg && (
              <div className="p-3 rounded-2xl bg-emerald-950/50 border border-emerald-400/40 text-sm font-bold text-emerald-200 text-center">
                {statusMsg}
              </div>
            )}

            {/* 1. Racing */}
            {selectedGame === 'racing' && (
              <div className="space-y-4">
                <div className="space-y-2 text-xs font-bold">
                  <div>شما 🏎️ ({Math.round(raceDist)}%)</div>
                  <div className="h-4 bg-black/50 rounded-full overflow-hidden border border-pink-400/30">
                    <div className="h-full bg-gradient-to-r from-pink-500 to-purple-500" style={{ width: `${raceDist}%` }} />
                  </div>
                  <div>رقیب شهر 🚘 ({Math.round(oppDist)}%)</div>
                  <div className="h-4 bg-black/50 rounded-full overflow-hidden border border-amber-400/30">
                    <div className="h-full bg-amber-400" style={{ width: `${oppDist}%` }} />
                  </div>
                </div>
                {!raceActive ? (
                  <button
                    type="button"
                    onClick={() => {
                      setRaceDist(0);
                      setOppDist(0);
                      setStatusMsg('');
                      setRaceActive(true);
                    }}
                    className="neon-cta-pink w-full py-3.5 rounded-2xl font-bold text-sm"
                  >
                    شروع مسابقه ماشین‌سواری
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const next = Math.min(100, raceDist + 8);
                      setRaceDist(next);
                      if (next >= 100) {
                        setRaceActive(false);
                        setStatusMsg('برنده مسابقه شدید! (+100 سکه)');
                        onRecordWin('racing', 100, 'راننده شهر', true);
                      }
                    }}
                    className="neon-cta-pink w-full py-4 rounded-2xl font-extrabold text-base active:scale-95"
                  >
                    🚀 گاز و نیترو!
                  </button>
                )}
              </div>
            )}

            {/* 2. Speed */}
            {selectedGame === 'speed' && (
              <div className="text-center space-y-4">
                <div className="text-3xl font-extrabold tabular-nums text-amber-300">
                  {speedRunning ? `زمان: ${speedTime} ثانیه · امتیاز: ${speedClicks}` : '۱۰ ثانیه زمان دارید تا ۲۰ بار بزنید!'}
                </div>
                {!speedRunning ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSpeedClicks(0);
                      setSpeedTime(10);
                      setStatusMsg('');
                      setSpeedRunning(true);
                    }}
                    className="neon-cta-pink px-8 py-3.5 rounded-2xl font-bold text-sm"
                  >
                    شروع چالش سرعت
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSpeedClicks((c) => c + 1)}
                    className="neon-cta-pink w-full py-6 rounded-3xl font-extrabold text-xl active:scale-95"
                  >
                    ⚡ ضربه بزنید!
                  </button>
                )}
              </div>
            )}

            {/* 3. Dice */}
            {selectedGame === 'dice' && (
              <div className="text-center space-y-4">
                {diceRoll && (
                  <div className="flex items-center justify-around bg-black/40 p-5 rounded-2xl border border-pink-400/30">
                    <div>
                      <div className="text-xs text-pink-300">تاس شما</div>
                      <div className="text-4xl font-extrabold tabular-nums">{diceRoll.me}</div>
                    </div>
                    <div>
                      <div className="text-xs text-amber-300">تاس حریف</div>
                      <div className="text-4xl font-extrabold tabular-nums">{diceRoll.opp}</div>
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const me = Math.floor(Math.random() * 6) + 1 + Math.floor(Math.random() * 6) + 1;
                    const opp = Math.floor(Math.random() * 6) + 1 + Math.floor(Math.random() * 6) + 1;
                    setDiceRoll({ me, opp });
                    const won = me > opp;
                    setStatusMsg(won ? 'برنده تاس شدید! (+75 سکه)' : me === opp ? 'مساوی! (+25 سکه)' : 'این دست را باختید (+15 سکه)');
                    onRecordWin('dice', won ? 75 : me === opp ? 25 : 15, 'حریف تاس', won);
                  }}
                  className="neon-cta-pink px-8 py-3.5 rounded-2xl font-bold text-sm"
                >
                  🎲 انداختن تاس
                </button>
              </div>
            )}

            {/* 4. Word Guess */}
            {selectedGame === 'word' && (
              <div className="space-y-4 text-center">
                <p className="text-sm text-amber-200 bg-black/35 p-3 rounded-2xl">
                  راهنما: {PERSIAN_WORDS[wordIdx].hint} ({PERSIAN_WORDS[wordIdx].word.length} حرف)
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (wordGuess.trim() === PERSIAN_WORDS[wordIdx].word) {
                      setStatusMsg('آفرین! کلمه را درست حدس زدید (+80 سکه)');
                      onRecordWin('word', 80, 'چالش واژه', true);
                      setWordIdx((i) => (i + 1) % PERSIAN_WORDS.length);
                      setWordGuess('');
                    } else {
                      setStatusMsg('کلمه درست نیست، دوباره امتحان کنید!');
                    }
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={wordGuess}
                    onChange={(e) => setWordGuess(e.target.value)}
                    placeholder="حدس خود را بنویسید..."
                    className="flex-1 bg-black/45 border border-pink-400/35 rounded-xl px-4 py-3 text-sm text-white outline-none"
                  />
                  <button type="submit" className="neon-cta-pink px-5 py-3 rounded-xl font-bold text-sm">بررسی</button>
                </form>
              </div>
            )}

            {/* 5. Trivia */}
            {selectedGame === 'trivia' && (
              <div className="space-y-4">
                <div className="text-xs text-pink-300 font-bold tabular-nums">سوال {triviaIdx + 1} از {TRIVIA_QUESTIONS.length} · امتیاز: {triviaScore}</div>
                <h4 className="text-base font-bold text-white">{TRIVIA_QUESTIONS[triviaIdx].q}</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {TRIVIA_QUESTIONS[triviaIdx].options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        const correct = idx === TRIVIA_QUESTIONS[triviaIdx].answer;
                        const nextScore = triviaScore + (correct ? 1 : 0);
                        setTriviaScore(nextScore);
                        if (triviaIdx + 1 >= TRIVIA_QUESTIONS.length) {
                          setStatusMsg(`مسابقه تمام شد! ${nextScore} پاسخ درست (+${nextScore * 30 + 20} سکه)`);
                          onRecordWin('trivia', nextScore * 30 + 20, 'آزمون دانش', nextScore >= 2);
                          setTriviaIdx(0);
                          setTriviaScore(0);
                        } else {
                          setTriviaIdx(triviaIdx + 1);
                        }
                      }}
                      className="p-3 rounded-2xl bg-black/40 hover:bg-pink-600/35 border border-pink-400/30 text-sm font-bold text-right min-h-[48px]"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 6. Memory Match */}
            {selectedGame === 'memory' && (
              <div className="space-y-4">
                <div className="grid grid-cols-4 gap-2.5 max-w-sm mx-auto">
                  {memCards.map((card, idx) => (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => {
                        if (card.open || card.matched || memPick.length >= 2) return;
                        const nextCards = memCards.map((c, i) => (i === idx ? { ...c, open: true } : c));
                        const nextPick = [...memPick, idx];
                        setMemCards(nextCards);
                        setMemPick(nextPick);
                        if (nextPick.length === 2) {
                          const [a, b] = nextPick;
                          if (nextCards[a].sym === nextCards[b].sym) {
                            const matched = nextCards.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c));
                            setMemCards(matched);
                            setMemPick([]);
                            if (matched.every((c) => c.matched)) {
                              setStatusMsg('عالی! تمام کارت‌ها را پیدا کردید (+95 سکه)');
                              onRecordWin('memory', 95, 'چالش حافظه', true);
                            }
                          } else {
                            setTimeout(() => {
                              setMemCards((prev) => prev.map((c, i) => (i === a || i === b ? { ...c, open: false } : c)));
                              setMemPick([]);
                            }, 650);
                          }
                        }
                      }}
                      className="h-16 rounded-2xl bg-black/45 border border-pink-400/40 text-2xl flex items-center justify-center"
                    >
                      {card.open || card.matched ? card.sym : '❔'}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={initMemory} className="w-full py-2.5 rounded-xl bg-white/10 text-xs font-bold flex items-center justify-center gap-1.5">
                  <RotateCcw className="w-4 h-4" />
                  <span>چیدمان مجدد</span>
                </button>
              </div>
            )}

            {/* 7. Co-op Group Mission */}
            {selectedGame === 'coop' && (
              <div className="space-y-4 text-center">
                <p className="text-sm text-purple-100">چهار کلید نورانی شهر را برای تکمیل مأموریت گروهی فعال کنید!</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {coopSteps.map((active, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        const next = [...coopSteps];
                        next[i] = true;
                        setCoopSteps(next);
                        if (next.every(Boolean)) {
                          setStatusMsg('مأموریت گروهی با موفقیت کامل شد! (+110 سکه)');
                          onRecordWin('coop', 110, 'تیم شهر', true);
                          setCoopSteps([false, false, false, false]);
                        }
                      }}
                      className={`py-5 rounded-2xl border font-bold text-xs flex flex-col items-center gap-1.5 ${
                        active ? 'bg-pink-600 border-white text-white' : 'bg-black/40 border-pink-400/35 text-pink-200'
                      }`}
                    >
                      <Flag className="w-5 h-5" />
                      <span>کلید {i + 1}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 8. Friendly X-O */}
            {selectedGame === 'xo' && (
              <div className="space-y-4 text-center">
                <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto">
                  {xoBoard.map((cell, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleXoMove(i)}
                      className="h-20 rounded-2xl bg-black/45 border border-pink-400/40 text-2xl font-extrabold hover:bg-pink-500/20"
                    >
                      {cell === 'X' ? '💖' : cell === 'O' ? '👑' : ''}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setXoBoard(Array(9).fill(null));
                    setXoFinished(null);
                    setStatusMsg('');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-white/10 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>شروع دست جدید</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
