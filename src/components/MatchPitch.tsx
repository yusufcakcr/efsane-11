'use client';

import { useEffect, useRef } from 'react';
import type { PitchSim, SimPlayer } from '@/lib/match/pitchSim';
import type { ClubKit } from '@/lib/clubColors';
import { numberInk, pitchKit } from '@/lib/clubColors';

interface MatchPitchProps {
  sim: PitchSim | null;
  /** Live match clock; null when no match is being played (the pitch only walks into shape). */
  minute: number | null;
  /** Real milliseconds one match minute lasts, so the pitch can move smoothly inside a minute. */
  msPerMinute: number;
  /** How much faster than real time the players run at this playback speed. */
  speed: number;
  /** Which side (0 = team1, 1 = team2) is the user's team, for the colours. */
  userSide: 0 | 1;
  /** Opponent's club colours; falls back to a plain blue kit. */
  rivalKit?: ClubKit | null;
  /** Gold ring around this user player (the captain during his move) until the given match minute. */
  highlight?: { name: string; until: number } | null;
}

const WIDTH = 600;
const HEIGHT = 384;
interface Palette {
  fill: string;
  ring: string;
  keeper: string;
  ink: string;
  keeperInk: string;
}

const USER_PALETTE: Palette = { fill: '#EF9F27', ring: '#412402', keeper: '#FAC775', ink: '#412402', keeperInk: '#412402' };
const DEFAULT_RIVAL: Palette = { fill: '#378ADD', ring: '#042C53', keeper: '#85B7EB', ink: '#042C53', keeperInk: '#042C53' };

/** Opponent kit on the pitch; the keeper swaps to the second colour so he stands out from his defenders. */
const rivalPalette = (kit: ClubKit | null | undefined): Palette => {
  if (!kit) return DEFAULT_RIVAL;
  const worn = pitchKit(kit, USER_PALETTE.fill);
  return { fill: worn.primary, ring: worn.secondary, keeper: worn.secondary, ink: numberInk(worn), keeperInk: numberInk({ primary: worn.secondary, secondary: worn.primary }) };
};

const sx = (x: number) => (x / 100) * WIDTH;
const sy = (y: number) => (y / 64) * HEIGHT;

const drawPitch = (c: CanvasRenderingContext2D) => {
  for (let i = 0; i < 10; i += 1) {
    c.fillStyle = i % 2 ? '#27500A' : '#2d5c0c';
    c.fillRect((i * WIDTH) / 10, 0, WIDTH / 10, HEIGHT);
  }
  c.strokeStyle = 'rgba(255,255,255,.45)';
  c.lineWidth = 1.5;
  c.strokeRect(6, 6, WIDTH - 12, HEIGHT - 12);
  c.beginPath();
  c.moveTo(WIDTH / 2, 6);
  c.lineTo(WIDTH / 2, HEIGHT - 6);
  c.stroke();
  c.beginPath();
  c.arc(WIDTH / 2, HEIGHT / 2, 46, 0, Math.PI * 2);
  c.stroke();
  c.strokeRect(6, sy(14), sx(16) - 6, sy(36));
  c.strokeRect(WIDTH - sx(16), sy(14), sx(16) - 6, sy(36));
  c.fillStyle = 'rgba(255,255,255,.5)';
  c.fillRect(1, sy(28), 5, sy(8));
  c.fillRect(WIDTH - 6, sy(28), 5, sy(8));
};

const drawPlayer = (c: CanvasRenderingContext2D, player: SimPlayer, palette: Palette) => {
  c.beginPath();
  c.arc(sx(player.x), sy(player.y), 9, 0, Math.PI * 2);
  c.fillStyle = player.line === 'goalkeeper' ? palette.keeper : palette.fill;
  c.fill();
  c.strokeStyle = palette.ring;
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = player.line === 'goalkeeper' ? palette.keeperInk : palette.ink;
  c.font = '700 10px ui-monospace, monospace';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(String(player.number), sx(player.x), sy(player.y) + 0.5);
};

const drawScene = (c: CanvasRenderingContext2D, sim: PitchSim, userSide: 0 | 1, rival: Palette, ring: string | null, now: number) => {
  drawPitch(c);
  const ball = sim.ball;
  ball.trail.forEach((point, i) => {
    c.beginPath();
    c.arc(sx(point.x), sy(point.y), 1.5 + i * 0.25, 0, Math.PI * 2);
    c.fillStyle = `rgba(241,239,232,${i / 16})`;
    c.fill();
  });
  sim.players.forEach((team, side) => team.forEach((player) => drawPlayer(c, player, side === userSide ? USER_PALETTE : rival)));
  const ringed = ring ? sim.players[userSide].find((player) => player.name === ring) : undefined;
  if (ringed) {
    c.beginPath();
    c.arc(sx(ringed.x), sy(ringed.y), 13 + Math.sin(now / 160) * 2, 0, Math.PI * 2);
    c.strokeStyle = '#FACC15';
    c.lineWidth = 2.5;
    c.stroke();
  }

  const holder = sim.holderPlayer;
  if (holder) {
    c.font = '700 11px ui-monospace, monospace';
    const width = c.measureText(holder.name).width + 10;
    c.fillStyle = 'rgba(20,20,20,.85)';
    c.fillRect(sx(holder.x) - width / 2, sy(holder.y) - 27, width, 15);
    c.fillStyle = '#F1EFE8';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(holder.name, sx(holder.x), sy(holder.y) - 19);
  }

  c.beginPath();
  c.arc(sx(ball.x), sy(ball.y), 4, 0, Math.PI * 2);
  c.fillStyle = '#F1EFE8';
  c.fill();
  c.strokeStyle = '#2C2C2A';
  c.lineWidth = 1;
  c.stroke();
};

/** Top-down 2D view of the current match; the PitchSim it draws is created and owned by the tournament screen. */
export default function MatchPitch({ sim, minute, msPerMinute, speed, userSide, rivalKit, highlight }: MatchPitchProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const clock = useRef({ minute: 0, changedAt: 0 });
  const live = useRef({ minute, msPerMinute, speed, userSide, rival: rivalPalette(rivalKit), highlight });

  useEffect(() => {
    live.current = { minute, msPerMinute, speed, userSide, rival: rivalPalette(rivalKit), highlight };
  }, [minute, msPerMinute, speed, userSide, rivalKit, highlight]);

  useEffect(() => {
    if (minute !== null) clock.current = { minute, changedAt: performance.now() };
  }, [minute]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !sim) return;

    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const { minute: liveMinute, msPerMinute: perMinute, speed: playback, userSide: side, rival, highlight: glow } = live.current;
      const dt = Math.min(0.05, (now - last) / 1000) * playback;
      last = now;
      if (liveMinute === null) sim.idle(dt);
      else {
        // Interpolate inside the current minute, but never run ahead of the next one.
        const within = Math.min(0.999, (now - clock.current.changedAt) / Math.max(1, perMinute));
        sim.step(dt, clock.current.minute + within);
      }
      const ring = glow && liveMinute !== null && liveMinute <= glow.until ? glow.name : null;
      drawScene(context, sim, side, rival, ring, now);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [sim]);

  return (
    <canvas
      ref={canvasRef}
      width={WIDTH}
      height={HEIGHT}
      role="img"
      aria-label="Maçın yukarıdan 2D görünümü"
      className="block w-full border-2 border-black bg-[#27500A]"
    />
  );
}
