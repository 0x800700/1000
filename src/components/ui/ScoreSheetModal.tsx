import React from 'react';
import { X, Award, AlertCircle } from 'lucide-react';
import { ScoreRound, Player } from '../../types/game';

interface ScoreSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  rounds: ScoreRound[];
  players: {
    bottom: Player;
    left: Player;
    right: Player;
  };
}

function formatDelta(delta: number): string {
  if (delta > 0) return `+${delta}`;
  return String(delta);
}

export const ScoreSheetModal: React.FC<ScoreSheetModalProps> = ({
  isOpen,
  onClose,
  rounds,
  players,
}) => {
  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl bg-[#1c1815] border-2 border-amber-600/60 rounded-2xl shadow-2xl overflow-hidden text-amber-100 font-serif"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-900/60 bg-[#241d18]">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold tracking-wider text-amber-200 uppercase">
              Роспись очков игры «Тысяча» (Пуля)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-amber-950/60 text-amber-400 hover:text-white transition-colors"
            title="Закрыть"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-4 sm:p-6 max-h-[75vh] overflow-y-auto custom-scrollbar">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="border-b-2 border-amber-700/60 text-amber-300 font-bold text-sm bg-black/20">
                <th className="py-3 px-2 text-left w-14">Раунд</th>
                <th className="py-3 px-2 text-left">Заказ</th>
                <th className="py-3 px-3">
                  <div className="font-bold text-base text-amber-400 max-w-[140px] mx-auto truncate">{players.bottom.name}</div>
                </th>
                <th className="py-3 px-3">
                  <div className="font-bold text-base text-gray-200 max-w-[140px] mx-auto truncate">{players.left.name}</div>
                  <div className="text-xs font-normal text-gray-400">(Слева)</div>
                </th>
                <th className="py-3 px-3">
                  <div className="font-bold text-base text-gray-200 max-w-[140px] mx-auto truncate">{players.right.name}</div>
                  <div className="text-xs font-normal text-gray-400">(Справа)</div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-900/40 text-sm">
              {rounds.map((r, idx) => {
                const prevScores = idx > 0 ? rounds[idx - 1].scores : { bottom: 0, left: 0, right: 0 };
                const deltas = r.deltas || {
                  bottom: r.scores.bottom - prevScores.bottom,
                  left: r.scores.left - prevScores.left,
                  right: r.scores.right - prevScores.right,
                };

                return (
                  <tr key={r.round} className="hover:bg-amber-950/30 transition-colors">
                    <td className="py-2.5 px-2 text-left text-amber-500/80 font-mono">#{r.round}</td>
                    <td className="py-2.5 px-2 text-left text-xs">
                      {r.contracts ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-mono ${
                            r.contracts.fulfilled
                              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                              : 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                          }`}
                        >
                          <span>{r.contracts.player}</span>
                          <span>{r.contracts.value}</span>
                          <span>{r.contracts.fulfilled ? '✓' : '✕'}</span>
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    {(['bottom', 'left', 'right'] as const).map((pos) => (
                      <td key={pos} className="py-2.5 px-3 font-mono">
                        <div
                          className={`font-bold ${
                            deltas[pos] > 0
                              ? 'text-emerald-400'
                              : deltas[pos] < 0
                              ? 'text-rose-400'
                              : 'text-gray-400'
                          }`}
                        >
                          {formatDelta(deltas[pos])}
                        </div>
                        <div className="text-[11px] text-amber-200/70">→ {r.scores[pos]}</div>
                      </td>
                    ))}
                  </tr>
                );
              })}

              <tr className="border-t-2 border-amber-600 bg-amber-950/40 text-base font-bold">
                <td colSpan={2} className="py-4 px-2 text-left text-amber-400">
                  ИТОГО
                </td>
                <td className="py-4 px-3 text-amber-300 text-lg font-mono">
                  {players.bottom.score}
                </td>
                <td className="py-4 px-3 text-gray-200 text-lg font-mono">
                  {players.left.score}
                </td>
                <td className="py-4 px-3 text-gray-200 text-lg font-mono">
                  {players.right.score}
                </td>
              </tr>

              <tr className="text-xs bg-black/30 border-b border-amber-900/30">
                <td colSpan={2} className="py-2 px-2 text-left text-amber-400/80">
                  Болты (max 3)
                </td>
                <td className="py-2 px-3 text-amber-400 font-mono">
                  {players.bottom.bolts > 0 ? '✕ '.repeat(players.bottom.bolts) : '—'}
                </td>
                <td className="py-2 px-3 text-gray-400 font-mono">
                  {players.left.bolts > 0 ? '✕ '.repeat(players.left.bolts) : '—'}
                </td>
                <td className="py-2 px-3 text-gray-400 font-mono">
                  {players.right.bolts > 0 ? '✕ '.repeat(players.right.bolts) : '—'}
                </td>
              </tr>

              <tr className="text-xs bg-black/20 border-b border-amber-900/30">
                <td colSpan={2} className="py-2 px-2 text-left text-amber-400/80">
                  Попытки на бочке (max 3)
                </td>
                <td className="py-2 px-3 text-amber-400 font-mono">
                  {players.bottom.barrelCount > 0 ? `${players.bottom.barrelCount}/3` : '—'}
                </td>
                <td className="py-2 px-3 text-gray-400 font-mono">
                  {players.left.barrelCount > 0 ? `${players.left.barrelCount}/3` : '—'}
                </td>
                <td className="py-2 px-3 text-gray-400 font-mono">
                  {players.right.barrelCount > 0 ? `${players.right.barrelCount}/3` : '—'}
                </td>
              </tr>

              <tr className="text-xs bg-black/30">
                <td colSpan={2} className="py-2 px-2 text-left text-amber-400/80">
                  Росписи
                </td>
                <td className="py-2 px-3 text-amber-400 font-mono">
                  {players.bottom.penalties > 0 ? players.bottom.penalties : '—'}
                </td>
                <td className="py-2 px-3 text-gray-400 font-mono">
                  {players.left.penalties > 0 ? players.left.penalties : '—'}
                </td>
                <td className="py-2 px-3 text-gray-400 font-mono">
                  {players.right.penalties > 0 ? players.right.penalties : '—'}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="mt-6 p-4 rounded-xl bg-amber-950/30 border border-amber-800/40 flex items-start gap-3 text-xs text-amber-200/80 leading-relaxed">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-300 mb-1">Классические правила пули и конвенции:</p>
              <p className="mb-1">
                • <b>Механика «Бочки» (880 очков):</b> при достижении ≥880 очков счёт фиксируется на 880, даётся 3 попытки взять заказ от 120 очков для победы в партии (1000). Если за 3 раунда заказ не сыгран — слёт с бочки со штрафом -120 очков (760). Если другой игрок заходит на бочку — он сталкивает предыдущего со штрафом -120 очков.
              </p>
              <p className="mb-1">
                • <b>Правило «Самосвала» (555 очков):</b> если счёт игрока становится ровно 555 (или -555), он сгорает до 0.
              </p>
              <p>• <b>Болты:</b> за 3 накопленных «болта» (0 взяток за кон) списывается штраф -120 очков.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
