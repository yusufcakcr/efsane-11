'use client';

import { useMemo, useRef, useState } from 'react';
import { Trophy, BellRing, Share2, Activity, X, Crown, FileText, Play } from 'lucide-react';
import { useTeamStore, MentalityType } from '@/store/useTeamStore';
import { toPng } from 'html-to-image';
import Pitch from './Pitch';
import MatchPitch from './MatchPitch';
import { ClubBand } from './ShirtBadge';
import { chancesFromEvents, PitchSim } from '@/lib/match/pitchSim';
import { CAPTAIN_LINE_LABEL, getCaptainRole } from '@/lib/captain';
import { saveTeamSnapshot } from '@/lib/localStats';
import type { CaptainRole } from '@/lib/captain';
import type { Player } from '@/types';
import { emptyLiveStats } from '@/lib/match/engine';
import { callCaptainMove as callCaptainMoveOn, LiveMatch } from '@/lib/match/live';
import { dailyLadderRng, dailyMatchSeed, readDailyResult, saveDailyResult } from '@/lib/daily';
import DailyShare from './DailyShare';
import DailyBoard from './DailyBoard';
import { buildSeries, buildUserTeam, getSeriesRecord, seriesFormBonus, SERIES_LENGTH, TROPHY_TARGET_POINTS } from '@/lib/match/series';
import { clamp, rounded } from '@/lib/match/team';
import type { FullMatchResult, LiveStats, Match, MatchEvent, Team } from '@/lib/match/types';

interface MatchReport {
  id: string;
  result: 'Galibiyet' | 'Beraberlik' | 'Mağlubiyet';
  opponent: string;
  score: string;
  points: number;
  motm: string;
  captainImpact: string;
  notes: string[];
}

type SimSpeed = 'normal' | 'fast' | 'hyper';

const SIM_SPEED_CONFIG: Record<SimSpeed, { minuteDelay: number; goalPause: number; postMatchPause: number }> = {
  normal: { minuteDelay: 450, goalPause: 900, postMatchPause: 900 },
  fast: { minuteDelay: 150, goalPause: 400, postMatchPause: 400 },
  hyper: { minuteDelay: 2, goalPause: 24, postMatchPause: 80 },
};

/** Player run speed on the 2D pitch per playback speed; hyper skips the pitch and only shows the result. */
const PITCH_SPEED: Record<SimSpeed, number> = { normal: 1, fast: 2.4, hyper: 0 };
/** Longest the clock waits at a goal minute for the pitch to show the goal. */
const GOAL_SHOW_TIMEOUT_MS = 12000;
/** How many minutes the engine runs ahead of the screen, so the 2D pitch can build up to each chance. */
const LOOKAHEAD_MINUTES = 4;

const newPitch = (match: Match, chances: ReturnType<typeof chancesFromEvents> = []) => new PitchSim([match.team1.lineup, match.team2.lineup], chances);

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const buildUserMatchReport = ({
  match,
  result,
  userPlayers,
  captain,
  captainRole,
  userMentality,
  moveMinute,
}: {
  match: Match;
  result: FullMatchResult;
  userPlayers: (Player | null)[];
  captain: Player | null;
  captainRole: CaptainRole | null;
  userMentality: MentalityType | null;
  moveMinute: number | null;
}): MatchReport => {
  const userSide = match.team1.isUser ? 1 : 2;
  const opponent = match.team1.isUser ? match.team2 : match.team1;
  const userScore = userSide === 1 ? result.s1 : result.s2;
  const opponentScore = userSide === 1 ? result.s2 : result.s1;
  const userGoals = result.events.filter((event) => event.type === 'goal' && event.team === userSide);
  const topRatedPlayer = userPlayers
    .filter((player): player is Player => player !== null)
    .sort((a, b) => b.overall_rating - a.overall_rating)[0];
  const firstScorer = userGoals.find((event) => event.scorer)?.scorer;
  const points = userScore > opponentScore ? 3 : userScore === opponentScore ? 1 : 0;
  const resultText = points === 3 ? 'Galibiyet' : points === 1 ? 'Beraberlik' : 'Mağlubiyet';
  const motm = points === 3
    ? (captain?.name ?? firstScorer ?? topRatedPlayer?.name ?? 'Efsane')
    : points === 1
      ? (topRatedPlayer?.name ?? captain?.name ?? 'Direnç')
      : (firstScorer ?? topRatedPlayer?.name ?? captain?.name ?? 'Mücadele');
  const captainImpact = captain && captainRole
    ? `${captain.name} (${captainRole.title}) ${CAPTAIN_LINE_LABEL[captainRole.line]} hattını +${captainRole.lineBonus} güçlendirdi.${moveMinute !== null ? ` Kaptan hamlesi ${moveMinute}. dakikada: ${captainRole.move.name}.` : ''}`
    : 'Kaptan seçilmedi; hiçbir hat liderlik desteği almadı.';
  const userStats = userSide === 1
    ? { shots: result.finalStats.shots1, onTarget: result.finalStats.onTarget1, xg: result.finalStats.xg1, possession: result.finalStats.possession }
    : { shots: result.finalStats.shots2, onTarget: result.finalStats.onTarget2, xg: result.finalStats.xg2, possession: 100 - result.finalStats.possession };
  const cardNote = (userSide === 1 ? result.finalStats.red1 : result.finalStats.red2) > 0
    ? 'Kırmızı kart maç planını bozdu ve son bölümde risk yarattı.'
    : (userSide === 1 ? result.finalStats.yellow1 : result.finalStats.yellow2) >= 3
      ? 'Sarı kart yükü yüzünden ikinci yarıda ikili mücadele gücü düştü.'
      : 'Disiplin maç boyunca kontrol altında kaldı.';
  const mentalityNote = userMentality === 'Gegenpress'
    ? 'Gegenpress daha çok şut üretti ama arkada boşluk bıraktı.'
    : userMentality === 'ParkTheBus'
      ? 'Derin blok rakibin pozisyon kalitesini düşürdü, kontrada fırsat kolladı.'
      : 'Dengeli plan topu ve mesafeyi birlikte kontrol etmeye çalıştı.';

  return {
    id: `${match.id}-${result.s1}-${result.s2}-${result.events.length}`,
    result: resultText,
    opponent: opponent.name,
    score: `${userScore}-${opponentScore}`,
    points,
    motm,
    captainImpact,
    notes: [
      `${userStats.shots} şut, ${userStats.onTarget} isabet, ${userStats.xg.toFixed(2)} xG ve %${userStats.possession} topa sahip olma.`,
      mentalityNote,
      cardNote,
    ],
  };
};

const buildReplaySnapshot = (events: MatchEvent[], minute: number, finalStats: LiveStats) => {
  const stats = emptyLiveStats();
  let score1 = 0;
  let score2 = 0;

  events.forEach((event) => {
    if (event.minute > minute) return;

    if (event.type === 'goal') {
      if (event.team === 1) {
        score1 += 1;
        stats.shots1 += 1;
        stats.onTarget1 += 1;
        stats.xg1 = rounded(stats.xg1 + (event.xg ?? 0));
      } else {
        score2 += 1;
        stats.shots2 += 1;
        stats.onTarget2 += 1;
        stats.xg2 = rounded(stats.xg2 + (event.xg ?? 0));
      }
    }

    if (event.type === 'save' || event.type === 'shot') {
      if (event.team === 1) {
        stats.shots1 += 1;
        stats.xg1 = rounded(stats.xg1 + (event.xg ?? 0));
        if (event.type === 'save') stats.onTarget1 += 1;
      } else {
        stats.shots2 += 1;
        stats.xg2 = rounded(stats.xg2 + (event.xg ?? 0));
        if (event.type === 'save') stats.onTarget2 += 1;
      }
    }

    if (event.type === 'corner') {
      if (event.team === 1) stats.corners1 += 1;
      else stats.corners2 += 1;
    }

    if (event.type === 'card') {
      if (event.team === 1) {
        if (event.card === 'red') stats.red1 += 1;
        else stats.yellow1 += 1;
      } else if (event.card === 'red') {
        stats.red2 += 1;
      } else {
        stats.yellow2 += 1;
      }
    }
  });

  return {
    score: { s1: score1, s2: score2 },
    stats: {
      ...stats,
      possession: Math.round(clamp(finalStats.possession + Math.sin(minute / 5) * 2.8, 24, 76)),
      momentum: Math.round(clamp(finalStats.momentum + Math.sin(minute / 6) * 8, 0, 100)),
    },
  };
};

interface TournamentProps {
  userRating: number;
  /** Replays the 5-match series with the same squad. */
  onPlayAgain: () => void;
  /** Leaves the tournament for a fresh draft with the same setup. */
  onNewDraft: () => void;
}

export default function Tournament({ userRating, onPlayAgain, onNewDraft }: TournamentProps) {
  const theme = useTeamStore((state) => state.theme);
  const userMentality = useTeamStore((state) => state.mentality);
  const userPlayers = useTeamStore((state) => state.selectedPlayers);
  const formationId = useTeamStore((state) => state.formation);
  const captainId = useTeamStore((state) => state.captainId);
  const squadName = useTeamStore((state) => state.squadName);
  const dailyKey = useTeamStore((state) => (state.mode === 'daily' ? state.dailyKey : null));
  const [dailySaved, setDailySaved] = useState<boolean | null>(null);
  const isDark = theme === 'dark';
  const captain = userPlayers.find((player) => player?.id === captainId) ?? null;
  const captainRole = getCaptainRole(captain);

  const [matches, setMatches] = useState<Match[]>(() => {
    const userTeam = buildUserTeam({ rating: userRating, mentality: userMentality, players: userPlayers, formationId, captainId, name: squadName || 'Efsane 11' });
    return buildSeries(userTeam, dailyKey ? dailyLadderRng(dailyKey) : Math.random);
  });
  const [isSimulating, setIsSimulating] = useState(false);
  const [simSpeed, setSimSpeed] = useState<SimSpeed>('normal');
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [currentMatchMinute, setCurrentMatchMinute] = useState<number | null>(null);
  const [liveScore, setLiveScore] = useState<{ s1: number; s2: number }>({ s1: 0, s2: 0 });
  const [matchLogs, setMatchLog] = useState<MatchEvent[]>([]);
  const [liveStats, setLiveStats] = useState<LiveStats>(emptyLiveStats);
  const [champion, setChampion] = useState<Team | null>(null);
  const [headline, setHeadline] = useState<{ title: string; sub: string } | null>(null);
  const [showHeadlineOverlay, setShowHeadlineOverlay] = useState(false);
  const [showPitchPreview, setShowPitchPreview] = useState(false);
  const [isEliminated, setIsEliminated] = useState(false);
  const [matchReports, setMatchReports] = useState<MatchReport[]>([]);
  const [livePitch, setLivePitch] = useState<PitchSim | null>(null);
  const [moveUsedAt, setMoveUsedAt] = useState<number | null>(null);
  const liveRef = useRef<{ live: LiveMatch; pitch: PitchSim | null; userSide: 1 | 2; minute: number } | null>(null);
  const moveUsedRef = useRef<number | null>(null);
  /** Captain's move minute per match, for replaying the daily run on the leaderboard. */
  const movesRef = useRef<(number | null)[]>(Array(SERIES_LENGTH).fill(null));

  const headlineRef = useRef<HTMLDivElement>(null);
  const pitchRef = useRef<HTMLDivElement>(null);

  const completedMatches = matches.filter((match) => match.score1 !== null && match.score2 !== null);
  const nextMatch = matches.find((match) => match.score1 === null || match.score2 === null) ?? null;
  const seriesRecord = getSeriesRecord(matches);
  const latestPlayedMatch = completedMatches[completedMatches.length - 1] ?? null;
  const focusedMatch = matches.find((match) => match.id === activeMatchId) ?? latestPlayedMatch ?? nextMatch;
  const seriesFinished = seriesRecord.played === SERIES_LENGTH;
  const pitchMatch = (isSimulating ? matches.find((match) => match.id === activeMatchId) : null) ?? nextMatch ?? latestPlayedMatch;
  // Between matches the pitch shows the next lineups walking into shape.
  const idlePitch = useMemo(() => (pitchMatch ? newPitch(pitchMatch) : null), [pitchMatch?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const pitchUserSide: 0 | 1 = pitchMatch?.team2.isUser ? 1 : 0;

  const saveTournamentOutcome = (outcome: 'champion' | 'eliminated', headlineText: string) => {
    if (!formationId) return;

    saveTeamSnapshot({
      formation: formationId,
      rating: userRating,
      captainId,
      playerIds: userPlayers.map((player) => player?.id ?? null),
      outcome,
      headline: headlineText,
    });
  };

  const finishSeriesIfNeeded = (nextMatches: Match[]) => {
    const finalRecord = getSeriesRecord(nextMatches);
    if (finalRecord.played < SERIES_LENGTH) return;

    const finalOpponent = nextMatches[nextMatches.length - 1]?.team1.isUser
      ? nextMatches[nextMatches.length - 1]?.team2.name
      : nextMatches[nextMatches.length - 1]?.team1.name;
    const pointLine = `${finalRecord.points}/15 puan, ${finalRecord.goalsFor}-${finalRecord.goalsAgainst} skor, ${finalRecord.goalDifference >= 0 ? '+' : ''}${finalRecord.goalDifference} averaj`;
    const userTeam = nextMatches.find((match) => match.team1.isUser)?.team1 ?? nextMatches.find((match) => match.team2.isUser)?.team2 ?? null;
    if (dailyKey && formationId && userMentality) {
      // Only the first finished run of the day counts; replays are practice.
      setDailySaved(saveDailyResult({
        key: dailyKey,
        points: finalRecord.points,
        form: finalRecord.form,
        champion: finalRecord.points >= TROPHY_TARGET_POINTS,
        formation: formationId,
        captain: captain?.name ?? null,
        captainRole: captainRole?.title ?? null,
        rating: userRating,
        run: { key: dailyKey, formation: formationId, mentality: userMentality, captainId, steps: useTeamStore.getState().draftLog, moves: movesRef.current },
      }));
    }

    if (finalRecord.points >= TROPHY_TARGET_POINTS) {
      const headlineText = `${squadName || 'Efsane 11'}, 5 maçlık seriyi ${pointLine} ile tamamladı ve kupaya uzandı. Son rakip: ${finalOpponent}.`;
      setHeadline({ title: 'TARİH YAZILDI!', sub: headlineText });
      setChampion(userTeam);
      saveTournamentOutcome('champion', headlineText);
    } else {
      const missing = TROPHY_TARGET_POINTS - finalRecord.points;
      const headlineText = `${squadName || 'Efsane 11'}, 5 maçlık seriyi ${pointLine} ile bitirdi. Kupa için ${missing} puan daha gerekiyordu.`;
      setHeadline({ title: 'SERİ YETMEDİ', sub: headlineText });
      setIsEliminated(true);
      saveTournamentOutcome('eliminated', headlineText);
    }

    setShowHeadlineOverlay(true);
  };

  const playNextMatch = async () => {
    if (isSimulating || !nextMatch) return;

    setIsSimulating(true);
    setActiveMatchId(nextMatch.id);
    setMatchLog([]);
    setLiveScore({ s1: 0, s2: 0 });
    setLiveStats(emptyLiveStats());

    const recordBefore = getSeriesRecord(matches);
    const userFormBonus = seriesFormBonus(recordBefore);
    const matchSeed = dailyKey ? dailyMatchSeed(dailyKey, nextMatch.matchday) : Math.floor(Math.random() * 1e9);
    const live = new LiveMatch(nextMatch.team1, nextMatch.team2, userFormBonus, matchSeed);
    live.advanceTo(1 + LOOKAHEAD_MINUTES);
    const speedConfig = SIM_SPEED_CONFIG[simSpeed];
    const pitch = PITCH_SPEED[simSpeed] > 0 ? newPitch(nextMatch, chancesFromEvents(live.events)) : null;
    setLivePitch(pitch);
    liveRef.current = { live, pitch, userSide: nextMatch.team1.isUser ? 1 : 2, minute: 1 };
    moveUsedRef.current = null;
    setMoveUsedAt(null);

    for (let minute = 1; minute <= 90; minute += 1) {
      liveRef.current.minute = minute;
      live.advanceTo(minute + LOOKAHEAD_MINUTES);
      pitch?.updateChances(chancesFromEvents(live.events));
      setCurrentMatchMinute(minute);
      const replay = buildReplaySnapshot(live.events, minute, live.stats);
      setLiveScore(replay.score);
      setLiveStats(replay.stats);
      const currentEvents = live.events.filter((event) => event.minute === minute);
      if (currentEvents.length > 0) {
        setMatchLog((previous) => [...previous, ...currentEvents].slice(-70));
      }

      if (currentEvents.some((event) => event.type === 'goal')) {
        // Hold the clock until the pitch has played the goal out, so the scoreboard and the pitch agree.
        const heldSince = Date.now();
        while (pitch && pitch.goals[0] + pitch.goals[1] < pitch.goalsDueBy(minute) && Date.now() - heldSince < GOAL_SHOW_TIMEOUT_MS) {
          await wait(100);
        }
        await wait(speedConfig.goalPause);
      }

      await wait(speedConfig.minuteDelay);
    }

    const result = live.result();
    liveRef.current = null;
    setLiveStats({ ...result.finalStats });
    setLiveScore({ s1: result.s1, s2: result.s2 });
    await wait(speedConfig.postMatchPause);
    setLivePitch(null);

    const playedMatch: Match = {
      ...nextMatch,
      score1: result.s1,
      score2: result.s2,
      winnerId: result.winnerId,
      finalStats: result.finalStats,
    };
    const nextMatches = matches.map((match) => (match.id === nextMatch.id ? playedMatch : match));
    movesRef.current[nextMatch.matchday - 1] = moveUsedRef.current;
    const report = buildUserMatchReport({
      match: nextMatch,
      result,
      userPlayers,
      captain,
      captainRole,
      userMentality,
      moveMinute: moveUsedRef.current,
    });

    setMatches(nextMatches);
    setMatchReports((previous) => [report, ...previous].slice(0, SERIES_LENGTH));
    setCurrentMatchMinute(null);
    setIsSimulating(false);
    finishSeriesIfNeeded(nextMatches);
  };

  /** Captain's move: once per match, the captain's line plays above itself for a few minutes from the next minute on. */
  const callCaptainMove = () => {
    const context = liveRef.current;
    if (!context || moveUsedRef.current !== null || !captain || !captainRole) return;
    const event = callCaptainMoveOn(context.live, captain, captainRole, context.userSide, context.minute);
    context.live.advanceTo(context.minute + LOOKAHEAD_MINUTES);
    context.pitch?.updateChances(chancesFromEvents(context.live.events));
    moveUsedRef.current = context.minute;
    setMoveUsedAt(context.minute);
    setMatchLog((previous) => [...previous, event].slice(-70));
  };

  const downloadHeadline = async () => {
    if (!headlineRef.current) return;

    const dataUrl = await toPng(headlineRef.current, { quality: 1, pixelRatio: 2 });
    const link = document.createElement('a');
    link.download = 'manset.png';
    link.href = dataUrl;
    link.click();
  };

  const downloadTeamPitch = async () => {
    if (!pitchRef.current) return;

    const dataUrl = await toPng(pitchRef.current, { quality: 1, pixelRatio: 2 });
    const link = document.createElement('a');
    link.download = 'kadrom.png';
    link.href = dataUrl;
    link.click();
  };

  const getMatchResultLabel = (match: Match) => {
    if (match.score1 === null || match.score2 === null) return 'SIRADA';
    const userSide = match.team1.isUser ? 1 : 2;
    const userScore = userSide === 1 ? match.score1 : match.score2;
    const opponentScore = userSide === 1 ? match.score2 : match.score1;

    if (userScore > opponentScore) return '+3 PUAN';
    if (userScore === opponentScore) return '+1 PUAN';
    return '0 PUAN';
  };

  const getFocusedScore = (side: 1 | 2) => {
    if (currentMatchMinute) return side === 1 ? liveScore.s1 : liveScore.s2;
    if (!focusedMatch) return '-';
    return side === 1 ? focusedMatch.score1 ?? '-' : focusedMatch.score2 ?? '-';
  };

  return (
    <div className={`w-full max-w-7xl mx-auto rounded-none p-4 sm:p-10 transition-colors duration-300 ${isDark ? 'bg-zinc-950 text-white' : 'bg-white text-black'} border-2 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative overflow-hidden flex flex-col xl:flex-row gap-8`}>
      {showHeadlineOverlay && headline && (
        <div role="dialog" aria-modal="true" aria-label="Seri sonucu" className="fixed inset-0 bg-black/90 z-[60] overflow-y-auto">
          <button onClick={() => setShowHeadlineOverlay(false)} aria-label="Kapat" className="game-button fixed top-4 right-4 sm:top-8 sm:right-8 z-10 p-3 sm:p-4 bg-red-600 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-white hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all">
            <X size={32} />
          </button>
          <div className="flex min-h-full flex-col items-center justify-center p-6 pt-20 text-center">
          <div ref={headlineRef} className="bg-white text-black p-10 border-4 border-black shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] max-w-3xl mb-10 font-serif">
            <p className="text-right text-xs font-black border-b-2 border-black pb-2 mb-6 uppercase tracking-widest">EFSANE 11 GAZETESİ - 5 MAÇ ÖZEL</p>
            <h1 className="text-5xl sm:text-6xl font-black mb-6 leading-none tracking-tighter uppercase italic">{headline.title}</h1>
            <div className="h-1.5 bg-black w-full mb-6" />
            <p className="text-xl sm:text-2xl font-bold leading-tight">{headline.sub}</p>
          </div>
          {dailyKey && <DailyShare dayKey={dailyKey} counted={dailySaved} />}
          {dailyKey && (
            <div className="mb-8 w-full max-w-md">
              <DailyBoard day={dailyKey} result={readDailyResult(dailyKey)} />
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
            <button onClick={downloadHeadline} className="game-button px-8 sm:px-10 py-4 bg-red-600 text-white font-black text-lg sm:text-xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-1 active:translate-y-1 transition-all">
              <Share2 size={24} className="inline mr-2" /> MANŞETİ İNDİR
            </button>
            <button onClick={() => setShowHeadlineOverlay(false)} className="game-button px-8 sm:px-10 py-4 bg-zinc-700 text-white font-black text-lg sm:text-xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-1 active:translate-y-1 transition-all">İNCELE</button>
          </div>
          </div>
        </div>
      )}

      {showPitchPreview && (
        <div className="fixed inset-0 bg-black/95 z-[70] flex flex-col items-center justify-center p-4 pt-20 sm:pt-4">
          <button onClick={() => setShowPitchPreview(false)} className="game-button absolute top-6 right-6 p-3 bg-red-600 border-2 border-black text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <X size={32} />
          </button>
          {/* Width is capped by both viewport sides so the pitch keeps its aspect ratio on phones and short screens. */}
          <div className="w-full" style={{ maxWidth: 'min(92vw, 62vh)' }}>
            <div ref={pitchRef} className="p-4 sm:p-8 bg-[#2d4d3a] border-4 border-black shadow-[10px_10px_0px_0px_rgba(0,0,0,1)]">
              <Pitch />
            </div>
          </div>
          <button onClick={downloadTeamPitch} className="game-button game-button-major mt-6 px-10 sm:px-14 py-4 sm:py-5 bg-green-600 text-white font-black text-xl sm:text-3xl border-4 border-black shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all">RESMİ İNDİR</button>
        </div>
      )}

      <div className="flex-1 flex flex-col gap-8">
        <div className="flex flex-col sm:flex-row justify-between items-center border-b-2 border-black pb-8 gap-6">
          <div className="flex items-center gap-4">
            <Trophy className="text-yellow-500" size={40} />
            <div>
              <span className="block text-3xl sm:text-4xl font-black italic tracking-tighter uppercase">5 Maç Serisi</span>
              <span className="mt-1 block text-[10px] font-black uppercase tracking-[0.22em] opacity-55">{seriesRecord.points}/15 puan - hedef {TROPHY_TARGET_POINTS}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-black/20 p-2 rounded-none border-2 border-black">
            <button onClick={() => setSimSpeed('normal')} disabled={isSimulating} className={`game-button px-4 sm:px-5 py-3 text-xs font-black transition-all ${simSpeed === 'normal' ? 'game-button-selected bg-black text-white' : 'text-gray-500 hover:text-white'}`}>NORMAL</button>
            <button onClick={() => setSimSpeed('fast')} disabled={isSimulating} className={`game-button px-4 sm:px-5 py-3 text-xs font-black transition-all ${simSpeed === 'fast' ? 'game-button-selected bg-black text-white' : 'text-gray-500 hover:text-white'}`}>HIZLI</button>
            <button onClick={() => setSimSpeed('hyper')} disabled={isSimulating} className={`game-button px-4 sm:px-5 py-3 text-xs font-black transition-all ${simSpeed === 'hyper' ? 'game-button-selected bg-black text-white' : 'text-gray-500 hover:text-white'}`}>HIPER</button>
          </div>

          {currentMatchMinute && <div className="bg-red-600 px-8 py-3 border-2 border-black shadow-[5px_5px_0px_0px_#000] font-mono font-black text-3xl">{currentMatchMinute}&apos;</div>}
        </div>

        {pitchMatch && (
          <div className="border-2 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
            <div className="flex items-center justify-between gap-3 bg-black px-3 py-2 font-mono text-[10px] font-black uppercase tracking-[0.16em] text-white">
              <span className="flex min-w-0 items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/40" style={{ background: pitchUserSide === 0 ? '#EF9F27' : pitchMatch.team1.kit?.primary ?? '#378ADD' }} /><span className="truncate">{pitchMatch.team1.name}</span></span>
              <span className="shrink-0 opacity-60">{livePitch ? `${currentMatchMinute ?? 0}'` : simSpeed === 'hyper' && isSimulating ? 'Hiper: saha atlanıyor' : 'Maç öncesi'}</span>
              <span className="flex min-w-0 items-center justify-end gap-2"><span className="truncate">{pitchMatch.team2.name}</span><span className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/40" style={{ background: pitchUserSide === 1 ? '#EF9F27' : pitchMatch.team2.kit?.primary ?? '#378ADD' }} /></span>
            </div>
            <MatchPitch
              sim={livePitch ?? idlePitch}
              minute={livePitch ? currentMatchMinute : null}
              msPerMinute={SIM_SPEED_CONFIG[simSpeed].minuteDelay}
              speed={Math.max(1, PITCH_SPEED[simSpeed])}
              userSide={pitchUserSide}
              rivalKit={(pitchUserSide === 0 ? pitchMatch.team2 : pitchMatch.team1).kit}
              highlight={livePitch && captain && captainRole && moveUsedAt !== null ? { name: captain.name, until: moveUsedAt + captainRole.move.minutes } : null}
            />
            {captain && captainRole && isSimulating && livePitch && (
              <div className="flex flex-col gap-3 border-t-2 border-black bg-zinc-900 px-3 py-3 text-white sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-yellow-500">Kaptan hamlesi · maçta bir kez</p>
                  <p className="truncate text-sm font-black uppercase">
                    {captain.name}: {captainRole.move.name}
                    <span className="ml-2 text-xs opacity-60">{captainRole.move.minutes} dk {CAPTAIN_LINE_LABEL[captainRole.line]} +{captainRole.move.amount}</span>
                  </p>
                </div>
                <button
                  onClick={callCaptainMove}
                  disabled={moveUsedAt !== null}
                  className="game-button shrink-0 border-2 border-black bg-yellow-500 px-5 py-3 text-sm font-black uppercase text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none disabled:bg-zinc-700 disabled:text-white/60 disabled:shadow-none"
                >
                  <Crown size={16} className="mr-2 inline" fill="currentColor" />
                  {moveUsedAt !== null ? `Kullanıldı (${moveUsedAt}')` : 'Hamleyi yap'}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            ['O', seriesRecord.played],
            ['G', seriesRecord.wins],
            ['B', seriesRecord.draws],
            ['M', seriesRecord.losses],
          ].map(([label, value]) => (
            <div key={label} className="border-2 border-black bg-black/5 p-4 text-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-50">{label}</p>
              <p className="mt-1 text-3xl font-black font-mono">{value}</p>
            </div>
          ))}
        </div>

        <div className="space-y-4">
          {matches.map((match) => {
            const isActive = activeMatchId === match.id && currentMatchMinute !== null;
            const played = match.score1 !== null && match.score2 !== null;

            return (
              <div key={match.id} className={`relative p-5 lg:p-6 border-4 border-black shadow-[7px_7px_0px_0px_rgba(0,0,0,1)] ${isActive ? 'bg-yellow-500 text-black' : played ? 'bg-black/10' : 'bg-black/5'}`}>
                <div className="mb-4 flex items-center justify-between gap-3 border-b-2 border-black/10 pb-3">
                  <span className="text-[10px] font-black uppercase tracking-[0.22em] opacity-65">{match.matchday}. mac / {SERIES_LENGTH}</span>
                  <span className="border-2 border-black px-3 py-1 text-[10px] font-black uppercase">{isActive ? `${currentMatchMinute}'` : getMatchResultLabel(match)}</span>
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 lg:gap-7">
                  <div className="min-w-0 text-left">
                    {match.team1.kit && <ClubBand kit={match.team1.kit} className="mb-2 h-2 w-14 border border-black" />}
                    <span className="block text-lg lg:text-2xl font-black uppercase tracking-tighter italic leading-tight break-words">{match.team1.name}</span>
                    <span className="mt-2 block text-[10px] font-black uppercase tracking-[0.16em] opacity-45">R{match.team1.rating} / {match.team1.mentality}</span>
                  </div>
                  <div className="min-w-[7.5rem] lg:min-w-[9rem] text-center">
                    <span className="block whitespace-nowrap font-mono text-5xl lg:text-6xl font-black leading-none tracking-tighter">
                      {played ? match.score1 : isActive ? liveScore.s1 : '-'}
                      <span className="mx-2 text-red-600">:</span>
                      {played ? match.score2 : isActive ? liveScore.s2 : '-'}
                    </span>
                  </div>
                  <div className="min-w-0 text-right">
                    {match.team2.kit && <ClubBand kit={match.team2.kit} className="mb-2 ml-auto h-2 w-14 border border-black" />}
                    <span className="block text-lg lg:text-2xl font-black uppercase tracking-tighter italic leading-tight break-words">{match.team2.name}</span>
                    <span className="mt-2 block text-[10px] font-black uppercase tracking-[0.16em] opacity-45">R{match.team2.rating} / {match.team2.mentality}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {!champion && !isEliminated && (
          <button
            onClick={playNextMatch}
            disabled={isSimulating || !nextMatch}
            className="game-button game-button-major w-full border-4 border-black bg-yellow-500 px-6 py-6 text-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] transition-all hover:translate-x-1 hover:translate-y-1 hover:shadow-none active:bg-yellow-400 disabled:opacity-60 disabled:grayscale"
          >
            <span className="flex items-center justify-center gap-3 text-2xl sm:text-4xl font-black italic tracking-tighter">
              <Play size={32} fill="currentColor" />
              {isSimulating ? 'SİMÜLASYON...' : nextMatch ? `${nextMatch.matchday}. MAÇI BAŞLAT` : 'SERİ BİTTİ'}
            </span>
            <span className="mt-2 block text-[10px] font-black uppercase tracking-[0.25em] opacity-55">
              {simSpeed === 'hyper' ? 'Hiper akis' : simSpeed === 'fast' ? 'Hizli akis' : 'Normal akis'} / xG, kart, momentum ve puan hesabi
            </span>
          </button>
        )}

        {(champion || isEliminated || seriesFinished) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-2">
            <button onClick={() => setShowHeadlineOverlay(true)} className="game-button game-button-major py-6 bg-red-600 text-white font-black text-2xl border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all">MANŞETLERİ AÇ</button>
            <button onClick={() => setShowPitchPreview(true)} className="game-button game-button-major py-6 bg-blue-600 text-white font-black text-2xl border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all uppercase">Kadroyu Gör</button>
            <button onClick={onPlayAgain} className="game-button py-4 bg-yellow-500 text-black font-black text-lg border-4 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all uppercase">Aynı kadroyla tekrar</button>
            <button onClick={onNewDraft} className="game-button py-4 bg-zinc-700 text-white font-black text-lg border-4 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all uppercase">Yeni kadro kur</button>
          </div>
        )}
      </div>

      <div className="w-full xl:w-96 flex flex-col gap-8">
        <div className="p-6 lg:p-8 border-4 border-black bg-black/10 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
          <h3 className="font-black uppercase text-xs tracking-[0.2em] opacity-60 mb-6 flex items-center gap-3"><Activity size={20} /> MAÇ MOTORU</h3>

          <div className="mb-8 border-b-2 border-black/10 pb-5">
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
              <p className="truncate text-left text-xs font-black uppercase opacity-60">{focusedMatch?.team1.name ?? '-'}</p>
              <p className="text-xs font-black uppercase tracking-widest opacity-45">SKOR</p>
              <p className="truncate text-right text-xs font-black uppercase opacity-60">{focusedMatch?.team2.name ?? '-'}</p>
            </div>
            <div className="mt-2 flex justify-between items-center">
              <div className="text-4xl font-black font-mono">{getFocusedScore(1)}</div>
              <div className="text-[10px] font-black uppercase tracking-[0.2em] opacity-45">{currentMatchMinute ? 'canli' : 'son mac'}</div>
              <div className="text-4xl font-black font-mono">{getFocusedScore(2)}</div>
            </div>
          </div>

          <div className="space-y-7">
            <div>
              <div className="flex justify-between text-xs font-black uppercase mb-2"><span>{liveStats.possession}%</span><span>TOPLA OYNAMA</span><span>{100 - liveStats.possession}%</span></div>
              <div className="w-full h-3 bg-black/20 border-2 border-black flex">
                <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${liveStats.possession}%` }} />
                <div className="h-full bg-red-500 transition-all duration-500" style={{ width: `${100 - liveStats.possession}%` }} />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="border-2 border-black/10 p-2"><div className="text-2xl font-black">{liveStats.shots1}</div><div className="text-[9px] font-black opacity-50">ŞUT</div></div>
              <div className="border-2 border-black/10 p-2"><div className="text-2xl font-black text-blue-500">{liveStats.onTarget1}</div><div className="text-[9px] font-black opacity-50">ISABET</div></div>
              <div className="border-2 border-black/10 p-2"><div className="text-2xl font-black text-red-500">{liveStats.onTarget2}</div><div className="text-[9px] font-black opacity-50">ISABET</div></div>
              <div className="border-2 border-black/10 p-2"><div className="text-2xl font-black">{liveStats.shots2}</div><div className="text-[9px] font-black opacity-50">ŞUT</div></div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="border-2 border-black/10 p-3"><div className="text-xl font-black">{liveStats.xg1.toFixed(2)} / {liveStats.xg2.toFixed(2)}</div><div className="text-[9px] font-black opacity-50">xG</div></div>
              <div className="border-2 border-black/10 p-3"><div className="text-xl font-black">{liveStats.corners1} / {liveStats.corners2}</div><div className="text-[9px] font-black opacity-50">KORNER</div></div>
              <div className="border-2 border-black/10 p-3"><div className="text-xl font-black">{liveStats.yellow1 + liveStats.red1} / {liveStats.yellow2 + liveStats.red2}</div><div className="text-[9px] font-black opacity-50">KART</div></div>
            </div>

            <div>
              <div className="mb-2 flex justify-between text-xs font-black uppercase"><span>Momentum</span><span>{liveStats.momentum}</span></div>
              <div className="h-3 border-2 border-black bg-black/20">
                <div className="h-full bg-yellow-500 transition-all duration-500" style={{ width: `${liveStats.momentum}%` }} />
              </div>
            </div>
          </div>
        </div>

        {matchReports[0] && (
          <div className="p-6 border-4 border-black bg-yellow-500 text-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
            <h3 className="font-black uppercase text-xs tracking-[0.2em] opacity-70 mb-5 flex items-center gap-3">
              <FileText size={18} /> MAÇ RAPORU
            </h3>
            <div className="flex items-end justify-between gap-3 border-b-2 border-black/20 pb-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.18em] opacity-60">{matchReports[0].result} / +{matchReports[0].points}</p>
                <p className="text-2xl font-black italic leading-none mt-1">{matchReports[0].score}</p>
                <p className="text-xs font-black opacity-70 mt-2">vs {matchReports[0].opponent}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] opacity-60">Maçın Adamı</p>
                <p className="text-lg font-black">{matchReports[0].motm}</p>
              </div>
            </div>
            <div className="mt-4 flex items-start gap-3 border-b-2 border-black/20 pb-4">
              <Crown size={18} className="mt-0.5 shrink-0" />
              <p className="text-xs font-black leading-relaxed">{matchReports[0].captainImpact}</p>
            </div>
            <div className="mt-4 space-y-2">
              {matchReports[0].notes.map((note) => (
                <p key={note} className="text-[11px] font-black leading-relaxed opacity-75">- {note}</p>
              ))}
            </div>
          </div>
        )}

        <div className="flex-1 min-h-[450px] border-4 border-black bg-black/5 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] p-6 lg:p-8 flex flex-col">
          <h3 className="font-black uppercase text-xs tracking-[0.2em] opacity-60 mb-6 border-b-2 border-black/10 pb-4 flex items-center gap-3">
            <BellRing size={20} className="text-blue-500" /> CANLI ANLATIM
          </h3>
          <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-hide">
            {matchLogs.length === 0 ? <p className="text-center text-xs font-black opacity-20 mt-20 italic uppercase tracking-widest">Başlama vuruşu bekleniyor...</p> :
              matchLogs.map((log, i) => (
                <div key={`${log.minute}-${log.type}-${i}`} className={`p-4 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] animate-in slide-in-from-right duration-300 ${log.type === 'goal' ? 'bg-yellow-400 text-black' : log.type === 'card' ? 'bg-red-600 text-white' : 'bg-white text-black'}`}>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-black bg-black text-white px-3 py-1">{log.minute}&apos;</span>
                    {log.score && <span className="text-xs font-black border-2 border-black px-3 py-0.5">{log.score}</span>}
                  </div>
                  <p className="text-xs font-black leading-tight uppercase italic">{log.text}</p>
                </div>
              )).reverse()}
          </div>
        </div>
      </div>
    </div>
  );
}
