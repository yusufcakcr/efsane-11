'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Send, Trophy } from 'lucide-react';
import { dailyNumber, type DailyResult } from '@/lib/daily';
import { fetchStandings, readPlayer, submitDailyResult, type StandingsLoad } from '@/lib/leaderboard/client';
import { NICKNAME_MAX, NICKNAME_MIN } from '@/lib/leaderboard/nickname';
import type { RankedRow } from '@/lib/leaderboard/standings';

interface DailyBoardProps {
  day: string;
  /** The player's official result for `day`; when it can be sent and is not on the table yet, the send form shows. */
  result: DailyResult | null;
  /** Day picker under the title (today / yesterday). */
  dayOptions?: { key: string; label: string }[];
  onDayChange?: (day: string) => void;
}

const FORM_COLOR: Record<string, string> = { G: 'bg-green-500', B: 'bg-yellow-400', M: 'bg-red-500' };

const FormDots = ({ form }: { form: string }) => (
  <span className="flex gap-0.5" aria-label={`Form ${form}`}>
    {[...form].map((outcome, index) => (
      <span key={index} className={`h-2.5 w-2.5 border border-black ${FORM_COLOR[outcome] ?? 'bg-zinc-300'}`} />
    ))}
  </span>
);

const Row = ({ row, mine }: { row: RankedRow; mine: boolean }) => {
  const difference = row.goalsFor - row.goalsAgainst;
  return (
    <li className={`grid grid-cols-[2rem_1fr_auto_auto] items-center gap-2 px-2 py-1.5 text-xs ${mine ? 'bg-yellow-400 font-black' : 'odd:bg-zinc-100'}`}>
      <span className="font-black">{row.rank}.</span>
      <span className="min-w-0 truncate font-bold" title={`${row.formation} · Kaptan: ${row.captain} · R${row.rating}`}>
        {row.champion && <Trophy size={11} className="mr-1 inline text-yellow-600" />}
        {row.name}
      </span>
      <FormDots form={row.form} />
      <span className="w-14 text-right font-black tabular-nums">
        {row.points}p <span className="font-bold opacity-50">{difference >= 0 ? '+' : ''}{difference}</span>
      </span>
    </li>
  );
};

/** Shared Günün Draft'ı table: top ten, the player's own line, and the form to send the day's official result. */
export default function DailyBoard({ day, result, dayOptions, onDayChange }: DailyBoardProps) {
  const [load, setLoad] = useState<StandingsLoad | null>(null);
  const [version, setVersion] = useState(0);
  const [name, setName] = useState(() => (typeof window === 'undefined' ? '' : readPlayer().name));
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    fetchStandings(day).then((next) => {
      if (current) setLoad(next);
    });
    return () => {
      current = false;
    };
  }, [day, version]);

  // Nothing to show until the table is set up on the server.
  if (load?.state === 'closed') return null;

  const standings = load?.state === 'ready' ? load.standings : null;
  const me = standings?.me ?? null;
  const canSend = Boolean(result?.run && result.key === day && standings && !me);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!result || sending) return;
    setSending(true);
    setMessage(null);
    const outcome = await submitDailyResult(result, name.trim());
    setSending(false);
    if (!outcome.ok) {
      setMessage(outcome.message);
      return;
    }
    setMessage(`Tablodasın: ${outcome.me.rank}. sıra, ${outcome.total} oyuncu.`);
    setVersion((value) => value + 1);
  };

  return (
    <section aria-label="Günün tablosu" className="w-full border-4 border-black bg-white p-4 text-left text-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xs font-black uppercase tracking-[0.18em]">Günün Tablosu #{dailyNumber(day)}</h3>
        {standings && <span className="text-[10px] font-black uppercase opacity-50">{standings.total} oyuncu</span>}
      </div>

      {dayOptions && onDayChange && (
        <div className="mb-3 flex gap-1" role="group" aria-label="Gün">
          {dayOptions.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => onDayChange(option.key)}
              aria-pressed={option.key === day}
              className={`border-2 border-black px-2 py-1 text-[10px] font-black uppercase ${option.key === day ? 'bg-black text-white' : 'bg-white'}`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      {canSend && (
        <form onSubmit={send} className="mb-3 border-2 border-black bg-zinc-100 p-3">
          <label htmlFor={`nickname-${day}`} className="mb-1 block text-[10px] font-black uppercase tracking-[0.16em]">
            Bugünkü sonucun: {result!.points}/15. Tabloya bir takma adla gönder
          </label>
          <div className="flex gap-2">
            <input
              id={`nickname-${day}`}
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={NICKNAME_MIN}
              maxLength={NICKNAME_MAX}
              required
              autoComplete="nickname"
              placeholder="Takma ad"
              className="min-w-0 flex-1 border-2 border-black bg-white px-2 py-2 text-sm font-bold outline-none"
            />
            <button type="submit" disabled={sending} className="game-button flex items-center gap-1 border-2 border-black bg-yellow-500 px-3 py-2 text-xs font-black uppercase shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] disabled:opacity-50">
              <Send size={13} /> {sending ? 'Gönderiliyor' : 'Gönder'}
            </button>
          </div>
          <p className="mt-1 text-[10px] font-bold opacity-60">Sonuç sunucuda yeniden oynanıp doğrulanır. Gerçek adını yazma.</p>
        </form>
      )}
      {message && <p role="status" className="mb-3 text-xs font-black">{message}</p>}

      {!load && <p className="text-xs font-bold opacity-50">Tablo yükleniyor…</p>}
      {load?.state === 'error' && <p className="text-xs font-bold text-red-600">{load.message}</p>}
      {standings && standings.rows.length === 0 && <p className="text-xs font-bold opacity-60">Bu gün için henüz sonuç yok. İlk sen ol.</p>}
      {standings && standings.rows.length > 0 && (
        <ol className="border-2 border-black">
          {standings.rows.map((row) => (
            <Row key={row.rank} row={row} mine={me?.rank === row.rank} />
          ))}
          {me && me.rank > standings.rows.length && (
            <>
              <li className="px-2 text-center text-xs font-black opacity-40" aria-hidden>…</li>
              <Row row={me} mine />
            </>
          )}
        </ol>
      )}
    </section>
  );
}
