'use client';

import { useState } from 'react';
import { Copy, Share2 } from 'lucide-react';
import { dailyNumber, dailyShareText, readDailyResult } from '@/lib/daily';

interface DailyShareProps {
  dayKey: string;
  /** true: this run was the day's official result; false: the day was already played, this run was practice. */
  counted: boolean | null;
}

/** Wordle-style share box for the day's official result, shown with the series headline. */
export default function DailyShare({ dayKey, counted }: DailyShareProps) {
  const [status, setStatus] = useState<string | null>(null);
  const result = readDailyResult(dayKey);
  if (!result) return null;
  const text = dailyShareText(result);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Kopyalandı');
    } catch {
      setStatus('Kopyalanamadı, metni elle seçebilirsin');
    }
  };

  const share = async () => {
    try {
      await navigator.share({ text });
    } catch {
      // Closing the share sheet is not an error worth showing.
    }
  };

  return (
    <div className="mb-8 w-full max-w-md border-4 border-black bg-white p-5 text-left text-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
      <p className="mb-1 text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Günün Draft&apos;ı #{dailyNumber(dayKey)}</p>
      {counted === false && <p className="mb-2 text-xs font-bold">Bu tur antrenmandı. Bugünkü resmi sonucun:</p>}
      <pre className="whitespace-pre-wrap border-2 border-black bg-zinc-100 p-3 font-mono text-sm leading-relaxed">{text}</pre>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button onClick={copy} className="game-button flex items-center gap-2 border-2 border-black bg-yellow-500 px-4 py-2 text-xs font-black uppercase shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
          <Copy size={14} /> Sonucu kopyala
        </button>
        {canShare && (
          <button onClick={share} className="game-button flex items-center gap-2 border-2 border-black bg-black px-4 py-2 text-xs font-black uppercase text-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
            <Share2 size={14} /> Paylaş
          </button>
        )}
        {status && <span className="text-xs font-bold">{status}</span>}
      </div>
    </div>
  );
}
