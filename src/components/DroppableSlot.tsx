'use client';

import { Player } from '@/types';
import { useTeamStore } from '@/store/useTeamStore';
import { FORMATIONS, PositionConfig } from '@/lib/formations';
import { Crown } from 'lucide-react';
import ShirtBadge from './ShirtBadge';
import { kitForPlayer } from '@/lib/clubColors';

interface DroppableSlotProps {
  index: number;
  player: Player | null;
  allowedPosition: string;
}

export default function DroppableSlot({ index, player, allowedPosition }: DroppableSlotProps) {
  const placePlayer = useTeamStore((state) => state.placePlayer);
  const activePlayerToPlace = useTeamStore((state) => state.activePlayerToPlace);
  const sourceSlotIndex = useTeamStore((state) => state.sourceSlotIndex);
  const setActivePlayerToPlace = useTeamStore((state) => state.setActivePlayerToPlace);
  const selectedPlayers = useTeamStore((state) => state.selectedPlayers);
  const formationId = useTeamStore((state) => state.formation);
  const captainId = useTeamStore((state) => state.captainId);
  
  const blindMode = useTeamStore(state => state.blindMode);
  const isTeamFull = selectedPlayers.filter(p => p !== null).length === 11;

  const showRating = !blindMode || isTeamFull;
  const isSlotFull = player !== null;
  const isCaptain = player?.id === captainId;

  const handleSlotClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (activePlayerToPlace) {
      const canActivePlayHere = activePlayerToPlace.position === allowedPosition || 
                                activePlayerToPlace.secondary_position === allowedPosition;
      if (!canActivePlayHere) return;
      if (sourceSlotIndex === null && isSlotFull) return;
      if (sourceSlotIndex !== null && isSlotFull) {
        const currentFormation = FORMATIONS.find(f => f.id === formationId);
        const sourceAllowedPos = currentFormation?.positions.find((p: PositionConfig) => p.index === sourceSlotIndex)?.allowedPosition;
        const canTargetPlayAtSource = player.position === sourceAllowedPos || 
                                      player.secondary_position === sourceAllowedPos;
        if (!canTargetPlayAtSource) return;
      }
      placePlayer(activePlayerToPlace, index);
    } else if (isSlotFull) {
      setActivePlayerToPlace(player, index);
    }
  };

  const currentPlayerInHand = activePlayerToPlace;
  let isValidTarget = false;
  if (currentPlayerInHand) {
    const canActivePlayHere = currentPlayerInHand.position === allowedPosition || 
                              currentPlayerInHand.secondary_position === allowedPosition;
    if (canActivePlayHere) {
      if (sourceSlotIndex === null) {
        isValidTarget = !isSlotFull;
      } else {
        if (!isSlotFull) {
           isValidTarget = true;
        } else {
           const currentFormation = FORMATIONS.find(f => f.id === formationId);
           const sourceAllowedPos = currentFormation?.positions.find((p: PositionConfig) => p.index === sourceSlotIndex)?.allowedPosition;
           isValidTarget = player.position === sourceAllowedPos || player.secondary_position === sourceAllowedPos;
        }
      }
    }
  }

  return (
    <div
      onClick={handleSlotClick}
      className={`relative w-16 h-16 sm:w-18 sm:h-18 transition-all flex items-center justify-center
        ${sourceSlotIndex === index ? 'z-30' : 'z-10'}
        ${isSlotFull ? '' : 'border-2 border-dashed border-white/20'}
      `}
    >
      {player ? (
        <div key={player.id} className={`player-card player-card-pop ${isCaptain ? 'is-captain' : ''} w-full h-full border-2 border-black flex flex-col items-center justify-center shadow-[2px_2px_0px_0px_#000] relative
          ${sourceSlotIndex === index ? 'border-yellow-400 shadow-[4px_4px_0px_0px_#eab308] translate-y-[-2px]' : ''}
          ${isValidTarget ? 'border-yellow-400 bg-yellow-400/20 cursor-pointer scale-110' : ''}
        `}>
          <div className="card-scan-line" />
          {isCaptain && (
            <div className="captain-crown-pulse absolute top-0.5 left-0.5 grid h-5 w-5 place-items-center border border-black bg-yellow-500 text-black">
              <Crown size={11} fill="currentColor" />
            </div>
          )}
          <ShirtBadge number={player.jersey_number} kit={kitForPlayer(player.id)} size={36} className="-mt-3 drop-shadow-[1px_1px_0_#000]" />
          <div className="absolute inset-x-0 bottom-0 truncate border-t border-black bg-black px-1 py-0.5 text-center text-[8px] font-black uppercase leading-tight text-white">
            {player.name}
          </div>
          <div className="card-rating-badge absolute top-0.5 right-0.5 flex h-5 w-5 items-center justify-center border border-black text-[10px] font-black">
            {showRating ? player.overall_rating : '?'}
          </div>
        </div>
      ) : (
        <div className={`w-full h-full flex flex-col items-center justify-center transition-all
          ${isValidTarget ? 'bg-yellow-400/30 border-2 border-yellow-400 scale-110 cursor-pointer shadow-[0_0_15px_#eab308]' : 'hover:bg-white/5'}
          ${currentPlayerInHand && !isValidTarget ? 'opacity-20' : ''}
        `}>
          <span className="text-[10px] font-black text-white/40">{allowedPosition}</span>
        </div>
      )}
    </div>
  );
}
