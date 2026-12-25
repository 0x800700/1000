import React from 'react';
import { Trophy, ArrowRight, AlertTriangle, ShieldCheck, Layers } from 'lucide-react';
import { Player, PlayerPosition, RoundEndResult } from '../../types/game';

interface RoundEndModalProps {
  isOpen: boolean;
  result: RoundEndResult | null;
  players: Record<PlayerPosition, Player>;
  onNextRound: () => void;
  onOpenTrickHistory?: () => void;
  trickCount?: number;
}

export const RoundEndModal: React.FC<RoundEndModalProps> = ({
  isOpen,
  result,
  players,
  onNextRound,
  onOpenTrickHistory,
  trickCount,
}) => {
  if (!isOpen || !result) return null;

  const contractorName = players[result.contractor].name;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg mx-4 rounded-3xl bg-gradient-to-b from-[#2a1d15] via-[#1a120c] to-[#100b07] border-2 border-[#b48a52]/80 shadow-[0_25px_60px_rgba(0,0,0,0.95)] p-6 md:p-8 text-[#f4ecd8]">
        {/* Декоративное свечение */}
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-48 h-24 bg-amber-500/20 blur-3xl pointer-events-none" />

        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-950/80 border border-amber-500/60 shadow-xl mb-3">
            {result.contractFulfilled ? (
              <Trophy className="w-8 h-8 text-amber-400" />
            ) : (
              <AlertTriangle className="w-8 h-8 text-rose-400" />
            )}
          </div>
          <h2 className="text-2xl md:text-3xl font-serif font-bold text-amber-100 drop-shadow-md">
            Итоги раздачи
          </h2>
          <div className="text-sm mt-1 text-amber-300/80 font-serif flex items-center justify-center gap-1.5">
            <span>Заказчик:</span>
            <span className="font-bold text-amber-200">{contractorName}</span>
            <span>({result.contractValue})</span>
            {result.contractFulfilled ? (
              <span className="ml-1 text-emerald-400 flex items-center gap-0.5">
                <ShieldCheck className="w-4 h-4" /> Выполнен!
              </span>
            ) : (
              <span className="ml-1 text-rose-400 flex items-center gap-0.5">
                <AlertTriangle className="w-4 h-4" /> Не набрал!
              </span>
            )}
          </div>
        </div>

        {/* Уведомления о Бочке и Самосвале */}
        {((result.barrelEvents && result.barrelEvents.length > 0) ||
          (result.dumpTrucks && Object.values(result.dumpTrucks).some(Boolean))) && (
          <div className="mb-5 space-y-2">
            {result.barrelEvents?.map((ev, idx) => {
              const bgBorder =
                ev.type === 'barrel_win'
                  ? 'bg-emerald-950/70 border-emerald-500/70 text-emerald-200'
                  : ev.type === 'barrel_fall'
                  ? 'bg-rose-950/70 border-rose-500/70 text-rose-200'
                  : ev.type === 'barrel_bump'
                  ? 'bg-amber-950/80 border-amber-500/80 text-amber-200'
                  : 'bg-amber-950/60 border-amber-600/60 text-amber-200';
              return (
                <div
                  key={idx}
                  className={`p-2.5 px-3.5 rounded-xl border text-xs font-serif flex items-center gap-2 shadow-md ${bgBorder}`}
                >
                  <span className="text-base">
                    {ev.type === 'barrel_win' ? '🏆' : ev.type === 'barrel_bump' ? '💥' : '🪵'}
                  </span>
                  <span>{ev.text}</span>
                </div>
              );
            })}

            {result.dumpTrucks &&
              (['bottom', 'left', 'right'] as PlayerPosition[]).map((pos) => {
                if (!result.dumpTrucks?.[pos]) return null;
                return (
                  <div
                    key={`dump-${pos}`}
                    className="p-2.5 px-3.5 rounded-xl border bg-rose-950/80 border-rose-500/80 text-rose-200 text-xs font-serif flex items-center gap-2 shadow-md animate-pulse"
                  >
                    <span className="text-base">🚚</span>
                    <span>
                      <b>САМОСВАЛ (555 очков)!</b> У игрока {players[pos].name} счёт сгорел до 0!
                    </span>
                  </div>
                );
              })}
          </div>
        )}

        {/* Таблица очков */}
        <div className="space-y-3 mb-6">
          {(['bottom', 'left', 'right'] as PlayerPosition[]).map((pos) => {
            const player = players[pos];
            const earned = result.pointsEarned[pos];
            const isContractor = pos === result.contractor;
            const gotBolt = result.boltsGained[pos];
            const isDumpTruck = result.dumpTrucks?.[pos];
            const isOnBarrel = player.barrelCount > 0;

            return (
              <div
                key={pos}
                className={`flex items-center justify-between p-3.5 rounded-2xl border ${
                  isContractor
                    ? result.contractFulfilled
                      ? 'bg-emerald-950/40 border-emerald-500/50'
                      : 'bg-rose-950/40 border-rose-500/50'
                    : 'bg-black/50 border-[#8b6f4e]/30'
                }`}
              >
                <div className="flex items-center gap-3">
                  <img
                    src={player.avatar}
                    alt={player.name}
                    className="w-10 h-10 rounded-lg object-cover border border-amber-500/40"
                  />
                  <div>
                    <div className="font-serif font-bold text-sm text-amber-100 flex items-center gap-2 flex-wrap">
                      <span className="max-w-[160px] truncate">{player.name}</span>
                      {isContractor && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase">
                          Заказ
                        </span>
                      )}
                      {isOnBarrel && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-950/80 text-amber-300 border border-amber-500/60 font-mono font-bold flex items-center gap-1" title="На бочке">
                          🪵 {player.barrelCount}/3
                        </span>
                      )}
                      {isDumpTruck && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-rose-950/80 text-rose-300 border border-rose-500/60 font-bold flex items-center gap-1">
                          🚚 Самосвал ➔ 0
                        </span>
                      )}
                      {gotBolt && (
                        <span className="text-[11px] text-amber-400 flex items-center" title="Болт за 0 очков">
                          🔩 +1 болт
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-400">
                      Набрано во взятках: <b className="text-amber-200">{earned}</b>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-mono font-bold text-lg text-emerald-400">
                    {result.newScores[pos]}
                  </div>
                  <div className="text-[11px] text-gray-400">Всего в пуле</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Кнопки действий: просмотр всех взяток завершенного раунда и следующая раздача */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {onOpenTrickHistory && (
            <button
              onClick={onOpenTrickHistory}
              className="w-full sm:w-auto flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-black/60 hover:bg-black/85 border border-amber-500/50 text-amber-200 font-serif font-bold text-sm tracking-wide transition-all active:scale-95 shadow-lg cursor-pointer"
            >
              <Layers className="w-4 h-4 text-amber-400" />
              <span>Все взятки ({trickCount || 8})</span>
            </button>
          )}

          <button
            onClick={onNextRound}
            className="w-full sm:w-auto flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 hover:from-amber-500 hover:to-amber-400 text-amber-950 font-serif font-bold text-base tracking-wide uppercase transition-all active:scale-95 shadow-xl shadow-amber-950/60 cursor-pointer"
          >
            <span>Следующая раздача</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
