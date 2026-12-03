import { NextResponse } from 'next/server';
import { readStandings, submitDailyRun, type ServiceReply } from '@/lib/leaderboard/service';
import { scoreStorage } from '@/lib/leaderboard/storage';

/** Shared Günün Draft'ı table: GET reads a day, POST sends the day's first finished run (replayed here, never trusted). */

export const dynamic = 'force-dynamic';

const PLAYER_HEADER = 'x-efsane-player';
const MAX_BODY_BYTES = 16_384;

const reply = ({ status, body }: ServiceReply) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

const notOpen = () => reply({ status: 503, body: { error: 'Skor tablosu henüz açık değil.' } });

const handle = async (work: () => Promise<ServiceReply>) => {
  try {
    return reply(await work());
  } catch (error) {
    console.error('leaderboard', error);
    return reply({ status: 502, body: { error: 'Skor tablosuna şu an ulaşılamıyor.' } });
  }
};

export async function GET(request: Request) {
  const storage = scoreStorage();
  if (!storage) return notOpen();
  const day = new URL(request.url).searchParams.get('day');
  return handle(() => readStandings(storage, { day, token: request.headers.get(PLAYER_HEADER) }));
}

export async function POST(request: Request) {
  const storage = scoreStorage();
  if (!storage) return notOpen();
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return reply({ status: 413, body: { error: 'Gönderilen sonuç çok büyük.' } });
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(text);
    body = typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
  } catch {
    return reply({ status: 400, body: { error: 'Sonuç okunamadı.' } });
  }
  const address = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
  const salt = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN ?? 'local';
  return handle(() => submitDailyRun(storage, { token: body.token, name: body.name, run: body.run, claimed: body.claimed, address, salt }));
}
