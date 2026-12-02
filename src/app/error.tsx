'use client';

import { useEffect } from 'react';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const startOver = () => {
    // A full reload clears any broken client state and the ?team= code that may have caused the error.
    window.location.replace(new URL('/', window.location.origin).toString());
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-950 p-6 text-center text-white">
      <h1 className="text-2xl font-black">Bir şeyler ters gitti</h1>
      <p className="max-w-sm text-sm text-white/60">
        Sayfa yüklenirken bir hata oluştu. Tekrar deneyebilir ya da baştan başlayabilirsin.
      </p>
      <div className="flex gap-3">
        <button onClick={reset} className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-zinc-950">
          Tekrar dene
        </button>
        <button onClick={startOver} className="rounded-lg border border-white/20 px-4 py-2 text-sm font-bold">
          Baştan başla
        </button>
      </div>
    </main>
  );
}
