import React, { useState, useRef, useEffect } from 'react';
import { Pencil } from 'lucide-react';
import { Player, PlayerPosition, Suit } from '../../types/game';
import { MARRIAGE_POINTS, SUIT_NAMES_RU } from '../../utils/deck';
import { MAX_PLAYER_NAME_LENGTH } from '../../state/gameReducer';

interface PlayerSeatProps {
  pos: PlayerPosition;
  player: Player;
  roundPts: number;
  isWinningTrick: boolean;
  isTurn: boolean;
  activeTrump: Suit | null;
  trumpAnnouncer: PlayerPosition | null;
  isContractor: boolean;
  currentContract: number;
  handCount?: number;
  onRenamePlayer?: (pos: PlayerPosition, name: string) => void;
}

export const PlayerSeat: React.FC<PlayerSeatProps> = ({
  pos,
  player,
  roundPts,
  isWinningTrick,
  isTurn,
  activeTrump,
  trumpAnnouncer,
  isContractor,
  currentContract,
  handCount = 0,
  onRenamePlayer,
}) => {
  const isRight = pos === 'right';
  const isBottom = pos === 'bottom';
  const isOnBarrel = player.score === 880 || player.barrelCount > 0;
  const rawName = player.name.replace(/ \(.*\)/, '');

  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(rawName);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    if (!isEditingName) {
      setDraftName(rawName);
    }
  }, [rawName, isEditingName]);

  useEffect(() => {
    if (isEditingName && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditingName]);

  const startEditing = () => {
    if (!onRenamePlayer) return;
    cancelledRef.current = false;
    setDraftName(rawName);
    setIsEditingName(true);
  };

  const commitName = () => {
    if (cancelledRef.current) {
      cancelledRef.current = false;
      return;
    }
    const trimmed = draftName.trim().slice(0, MAX_PLAYER_NAME_LENGTH);
    setIsEditingName(false);
    if (trimmed && trimmed !== rawName) {
      onRenamePlayer?.(pos, trimmed);
    } else {
      setDraftName(rawName);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      commitName();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelledRef.current = true;
      setDraftName(rawName);
      setIsEditingName(false);
    }
  };

  const avatarFrameClass = isBottom
    ? 'bg-gradient-to-b from-[#f59e0b] via-[#d97706] to-[#92400e] border-amber-300/80'
    : 'bg-gradient-to-b from-[#84ad66] to-[#2c421b] border-emerald-400/50';

  const containerPositionClass = isBottom
    ? 'bottom-4 sm:bottom-5 left-3 sm:left-4 md:left-8 items-start text-left'
    : isRight
    ? 'top-3 right-3 sm:right-4 md:right-6 items-end text-right'
    : 'top-3 left-3 sm:left-4 md:left-6 items-start text-left';

  const renderTrumpTile = () => {
    if (!activeTrump || trumpAnnouncer !== pos) return null;
    const isRed = activeTrump === '♥' || activeTrump === '♦';
    const pts = MARRIAGE_POINTS[activeTrump] || 40;

    return (
      <div
        className={`w-16 h-16 md:w-20 md:h-20 rounded-2xl p-1 flex flex-col items-center justify-center border-2 border-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.65)] ring-2 ring-amber-400/40 animate-zoom-in select-none ${
          isRed
            ? 'bg-gradient-to-br from-[#3b0d0d] via-[#220707] to-[#120303]'
            : 'bg-gradient-to-br from-[#1c2430] via-[#101620] to-[#070b10]'
        }`}
        title={`Козырь: ${SUIT_NAMES_RU[activeTrump]} (+${pts} очков)`}
      >
        <span
          className={`text-2xl md:text-4xl font-black leading-none drop-shadow-lg ${
            isRed
              ? 'text-rose-500 drop-shadow-[0_0_12px_rgba(244,63,94,0.95)]'
              : 'text-amber-100 drop-shadow-[0_0_12px_rgba(255,255,255,0.85)]'
          }`}
        >
          {activeTrump}
        </span>
        <div className="mt-1 px-1.5 py-0.5 rounded-full bg-black/60 border border-amber-400/50 shadow-inner">
          <span className="text-[10px] md:text-xs font-mono font-black text-amber-300 tracking-tight leading-none">
            +{pts}
          </span>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className={`absolute ${containerPositionClass} z-20 flex flex-col gap-1.5`}>
        {/* Аватар и тайл марьяжа */}
        <div className={`flex items-center gap-2 ${isRight ? 'flex-row-reverse' : ''}`}>
          <div className="relative">
            <div
              className={`w-16 h-16 md:w-20 md:h-20 rounded-2xl p-1 border-2 shadow-2xl overflow-hidden transition-all duration-300 ${avatarFrameClass} ${
                isWinningTrick
                  ? 'scale-110 ring-4 ring-amber-400 shadow-[0_0_35px_rgba(251,191,36,0.95)] animate-pulse'
                  : isTurn
                  ? 'scale-105 ring-2 ring-amber-400'
                  : ''
              }`}
            >
              <img
                src={player.avatar}
                alt={rawName}
                className="w-full h-full object-cover rounded-xl"
              />
            </div>
          </div>
          {renderTrumpTile()}
        </div>

        {/* Бейдж счёта и бочки */}
        <div className={`flex items-center gap-2 mt-0.5 ${isRight ? 'flex-row-reverse' : ''}`}>
          <div className="flex items-stretch rounded-xl md:rounded-2xl overflow-hidden shadow-[0_10px_25px_rgba(0,0,0,0.85)] border-2 border-black/80 h-11 sm:h-12 md:h-14">
            <div
              className="bg-black/95 text-white font-mono font-black text-xl sm:text-2xl md:text-4xl tracking-tight leading-none px-2.5 sm:px-3 md:px-4 min-w-[48px] sm:min-w-[58px] md:min-w-[72px] text-center flex items-center justify-center border-r-2 border-black/50 select-none"
              title="Очки во взятках текущей раздачи"
            >
              {roundPts}
            </div>
            <div
              className="bg-white text-neutral-950 font-mono font-black text-xl sm:text-2xl md:text-4xl tracking-tight leading-none px-3 sm:px-3.5 md:px-5 min-w-[72px] sm:min-w-[88px] md:min-w-[110px] text-center flex items-center justify-center shadow-inner select-none"
              title="Общий счёт игрока в партии"
            >
              {player.score}
            </div>
          </div>

          {isOnBarrel && (
            <div
              title={`На бочке: попытка ${player.barrelCount || 1} из 3 (нужно сыграть заказ ≥ 120 для победы)`}
              className="flex items-center gap-1 bg-gradient-to-r from-amber-950/90 to-amber-900/90 border border-amber-500/70 rounded-xl px-2 py-1 shadow-lg select-none"
            >
              <span className="text-xl md:text-3xl animate-bounce drop-shadow-[0_4px_8px_rgba(0,0,0,0.9)]">
                🪵
              </span>
              <span className="text-xs md:text-sm font-mono font-black text-amber-300 drop-shadow">
                {player.barrelCount || 1}/3
              </span>
            </div>
          )}
        </div>

        {/* Имя и заказ */}
        <div
          className={`flex items-center gap-1.5 text-xs md:text-sm font-sans font-bold tracking-wide text-white/95 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] ${
            isRight ? 'justify-end self-end pr-1 flex-row-reverse' : 'justify-start self-start pl-1'
          }`}
        >
          {isEditingName ? (
            <input
              ref={inputRef}
              type="text"
              value={draftName}
              maxLength={MAX_PLAYER_NAME_LENGTH}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={commitName}
              onKeyDown={handleKeyDown}
              onClick={(e) => e.stopPropagation()}
              aria-label="Новое имя игрока"
              className={`w-28 sm:w-32 md:w-36 px-1.5 py-0.5 rounded-md bg-black/85 border border-amber-400/80 text-amber-100 text-xs md:text-sm font-sans font-bold outline-none ring-2 ring-amber-400/30 shadow-lg ${
                isRight ? 'text-right' : 'text-left'
              }`}
            />
          ) : (
            <button
              type="button"
              onClick={startEditing}
              title={onRenamePlayer ? 'Нажмите, чтобы переименовать' : undefined}
              className={`group inline-flex items-center gap-1 max-w-[140px] sm:max-w-[170px] rounded px-1 -mx-1 py-0.5 transition-colors select-none ${
                isRight ? 'flex-row-reverse' : ''
              } ${
                onRenamePlayer
                  ? 'cursor-pointer hover:bg-black/45 hover:text-amber-200 focus:outline-none focus:ring-1 focus:ring-amber-400/60'
                  : 'cursor-default'
              }`}
            >
              <span className="truncate border-b border-transparent group-hover:border-amber-300/60">
                {rawName}
              </span>
              {onRenamePlayer && (
                <Pencil className="w-3 h-3 text-amber-300/80 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
              )}
            </button>
          )}
          {!isEditingName && isContractor && currentContract > 0 && (
            <span className="text-amber-300 font-mono font-black drop-shadow-[0_0_8px_rgba(251,191,36,0.6)] whitespace-nowrap select-none">
              - {currentContract}
            </span>
          )}
        </div>
      </div>

      {/* Карты оппонента */}
      {!isBottom && handCount > 0 && (
        <div
          className={`hidden sm:flex absolute top-3 z-10 pointer-events-none items-center ${
            isRight
              ? 'right-48 md:right-64 lg:right-72 flex-row-reverse'
              : 'left-48 md:left-64 lg:left-72'
          }`}
        >
          {Array.from({ length: handCount }).map((_, i) => (
            <img
              key={i}
              src="/cards/card_back.webp"
              alt="Рубашка"
              className={`w-10 h-14 md:w-12 md:h-[72px] rounded-md border border-black/70 object-cover shadow-md ${
                isRight
                  ? '-mr-6 md:-mr-7 first:mr-0'
                  : '-ml-6 md:-ml-7 first:ml-0'
              }`}
              style={{
                filter: 'drop-shadow(2px 4px 6px rgba(0,0,0,0.65))',
              }}
            />
          ))}
        </div>
      )}
    </>
  );
};
