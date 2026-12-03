'use client';

import { useState, useSyncExternalStore } from 'react';
import { CalendarDays, Dices } from 'lucide-react';
import { useTeamStore } from '@/store/useTeamStore';
import { dailyKey, dailyNumber, previousDayKey, readDailyResult } from '@/lib/daily';
import DailyBoard from './DailyBoard';

const noSubscribe = () => () => {};

/** Today's key only on the client: the page is prerendered, and the day must come from the player's clock. */
const useToday = () => useSyncExternalStore(noSubscribe, () => dailyKey(), () => null);

export default function DailyModePicker() {
  const mode = useTeamStore((state) => state.mode);
  const setMode = useTeamStore((state) => state.setMode);
  const theme = useTeamStore((state) => state.theme);
  const today = useToday();
  const official = useSyncExternalStore(noSubscribe, () => (today ? JSON.stringify(readDailyResult(today)) : 'null'), () => 'null');
  const result = JSON.parse(official) as ReturnType<typeof readDailyResult>;
  const isDark = theme === 'dark';
  // Which day's shared table is open; null follows today.
  const [boardDay, setBoardDay] = useState<string | null>(null);

  const option = (value: 'classic' | 'daily', label: string, hint: string, Icon: typeof Dices) => (
    <button
      type="button"
      onClick={() => setMode(value)}
      aria-pressed={mode === value}
      className={`game-button flex items-center gap-3 border-2 border-black px-3 py-3 text-left shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] ${
        mode === value ? 'game-button-selected bg-yellow-500 text-black' : isDark ? 'bg-zinc-950 text-white' : 'bg-white text-black'
      }`}
    >
      <Icon size={18} className="shrink-0" />
      <span className="min-w-0">
        <span className="block text-xs font-black uppercase">{label}</span>
        <span className="block text-[10px] font-bold opacity-60">{hint}</span>
      </span>
    </button>
  );

  return (
    <div>
      <div className="mb-4 flex items-center gap-2 opacity-60">
        <CalendarDays size={18} />
        <h3 className="text-sm font-black uppercase italic tracking-[0.2em] text-yellow-500">MOD</h3>
      </div>
      <div className="grid gap-2">
        {option('classic', 'Klasik', 'Her oyunda yeni zarlar', Dices)}
        {option('daily', today ? `Günün Draft'ı #${dailyNumber(today)}` : "Günün Draft'ı", 'Bugün herkese aynı zarlar ve rakipler', CalendarDays)}
      </div>
      {mode === 'daily' && result && (
        <p className="mt-3 border-2 border-black bg-black px-3 py-2 text-[11px] font-black leading-snug text-white">
          Bugünkü resmi sonucun: {result.champion ? '🏆' : '❌'} {result.points}/15. Yeniden oynarsan sayılmaz, seri sonunda sonucunu paylaşabilirsin.
        </p>
      )}
      {mode === 'daily' && today && (
        <div className="mt-3">
          <DailyBoard
            day={boardDay ?? today}
            result={readDailyResult(boardDay ?? today)}
            dayOptions={[{ key: today, label: 'Bugün' }, { key: previousDayKey(today), label: 'Dün' }]}
            onDayChange={setBoardDay}
          />
        </div>
      )}
    </div>
  );
}
