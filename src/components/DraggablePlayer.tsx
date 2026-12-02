'use client';

import { Player } from '@/types';
import { useTeamStore } from '@/store/useTeamStore';
import ShirtBadge from './ShirtBadge';
import { kitForPlayer } from '@/lib/clubColors';

interface DraggablePlayerProps {
  player: Player;
}

export default function DraggablePlayer({ player }: DraggablePlayerProps) {
  const activePlayerToPlace = useTeamStore(state => state.activePlayerToPlace);
  const setActivePlayerToPlace = useTeamStore(state => state.setActivePlayerToPlace);
  const blindMode = useTeamStore(state => state.blindMode);
  const isTeamFull = useTeamStore(state => state.selectedPlayers.filter(p => p !== null).length === 11);
  const theme = useTeamStore(state => state.theme);

  const isDark = theme === 'dark';
  const isSelectedForClickPlace = activePlayerToPlace?.id === player.id;
  const showRating = !blindMode || isTeamFull;

  const handleClick = () => {
    if (isSelectedForClickPlace) {
      setActivePlayerToPlace(null);
    } else {
      setActivePlayerToPlace(player);
    }
  };

  const positionTone =
    player.position === 'KL' ? 'text-yellow-500' :
    ['STP', 'SLB', 'SĞB', 'DOS'].includes(player.position) ? 'text-blue-400' :
    ['MO', 'OOS'].includes(player.position) ? 'text-green-400' :
    'text-red-400';

  return (
    <div
      onClick={handleClick}
      className={`player-card relative grid min-h-11 grid-cols-[3rem_1fr_auto_2.4rem] items-center gap-2 border-b border-black/25 px-3 py-2 transition-all cursor-pointer select-none
        ${isSelectedForClickPlace
          ? 'player-card-selected text-yellow-100 outline outline-2 outline-yellow-500 -outline-offset-2'
          : (isDark ? 'hover:brightness-110' : 'hover:brightness-105')
        }
      `}
    >
      <div className="card-scan-line" />
      <ShirtBadge number={player.jersey_number} kit={kitForPlayer(player.id)} size={30} className="relative" />
      <h3 className="min-w-0 truncate text-sm font-black leading-tight tracking-tight text-white">
        {player.name}
      </h3>
      <div className={`text-[10px] font-black uppercase tracking-tight whitespace-nowrap ${positionTone}`}>
        {player.position}{player.secondary_position ? `/${player.secondary_position}` : ''}
      </div>
      <div className="text-right text-2xl font-black leading-none text-yellow-500 tabular-nums">
        {showRating ? player.overall_rating : '??'}
      </div>
    </div>
  );
}
