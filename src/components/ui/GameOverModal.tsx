import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { RotateCcw, Award } from 'lucide-react';
import { GameOverResult, Player } from '../../types/game';

interface GameOverModalProps {
  result: GameOverResult | null;
  players: Record<string, Player>;
  onRestartGame: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  result,
  players,
  onRestartGame,
}) => {
  useEffect(() => {
    if (result) {
      // Праздничный фейерверк победителя
      const duration = 3.5 * 1000;
      const end = Date.now() + duration;

      const frame = () => {
        confetti({
          particleCount: 4,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ['#f59e0b', '#fbbf24', '#10b981', '#3b82f6'],
        });
        confetti({
          particleCount: 4,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ['#f59e0b', '#fbbf24', '#10b981', '#3b82f6'],
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      };
      frame();
    }
  }, [result]);

  if (!result) return null;

  const isPlayerWinner = result.winner === 'bottom';
  const winnerDisplayName = players[result.winner]?.name || result.winnerName;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-lg animate-zoom-in">
      <div className="relative w-full max-w-xl p-8 bg-gradient-to-b from-[#24150b] via-[#1a0f08] to-[#120a05] border-2 border-amber-400 rounded-3xl shadow-[0_0_60px_rgba(245,158,11,0.4)] text-center">
        {/* Кубок */}
        <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-tr from-amber-600 via-amber-400 to-amber-600 border-2 border-amber-200 flex items-center justify-center text-4xl shadow-2xl shadow-amber-500/60 mb-4 animate-bounce">
          🏆
        </div>

        {/* Заголовок */}
        <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 font-serif text-xs uppercase tracking-widest mb-2">
          <Award className="w-3.5 h-3.5" />
          <span>Партия завершена • 1000 очков</span>
          <Award className="w-3.5 h-3.5" />
        </div>

        <h2 className="text-3xl md:text-4xl font-serif font-black text-[#fdf8ee] drop-shadow-md mb-2">
          {isPlayerWinner ? 'Поздравляем с победой!' : `Победитель — ${winnerDisplayName}!`}
        </h2>

        <p className="text-amber-200/80 text-sm font-serif mb-6">
          {isPlayerWinner
            ? `Вы первым покорили рубеж в 1000 очков за ${result.roundsCount} раздач!`
            : `${winnerDisplayName} первым преодолел рубеж в 1000 очков за ${result.roundsCount} раздач!`}
        </p>

        {/* Победитель крупно */}
        <div className="flex items-center justify-center gap-4 p-4 rounded-2xl bg-amber-950/60 border border-amber-400/50 shadow-inner mb-6">
          <img
            src={result.winnerAvatar}
            alt={winnerDisplayName}
            className="w-16 h-16 rounded-xl object-cover border-2 border-amber-300 shadow-lg ring-4 ring-amber-500/40"
          />
          <div className="text-left">
            <div className="text-xs uppercase font-serif tracking-wider text-amber-300 font-bold">
              Чемпион стола
            </div>
            <div className="text-xl font-serif font-bold text-white">
              {winnerDisplayName}
            </div>
            <div className="text-sm font-mono font-bold text-emerald-400">
              {result.finalScores[result.winner]} очков
            </div>
          </div>
        </div>

        {/* Финальное табло */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {(['left', 'bottom', 'right'] as const).map((pos) => {
            const p = players[pos];
            const score = result.finalScores[pos] ?? p.score;
            const isWin = pos === result.winner;

            return (
              <div
                key={pos}
                className={`p-3 rounded-xl border transition-all ${
                  isWin
                    ? 'bg-amber-500/20 border-amber-400/80 shadow-lg shadow-amber-950'
                    : 'bg-black/40 border-white/10'
                }`}
              >
                <img
                  src={p.avatar}
                  alt={p.name}
                  className={`w-10 h-10 mx-auto rounded-lg object-cover mb-2 border ${
                    isWin ? 'border-amber-300 ring-2 ring-amber-400' : 'border-white/20'
                  }`}
                />
                <div className="text-xs font-serif font-bold text-amber-100 truncate mb-1">
                  {p.name.replace(/ \(.*\)/, '')}
                </div>
                <div
                  className={`text-lg font-mono font-bold ${
                    isWin ? 'text-emerald-400' : 'text-amber-200/90'
                  }`}
                >
                  {score}
                </div>
              </div>
            );
          })}
        </div>

        {/* Кнопка рестарта всей игры */}
        <button
          onClick={onRestartGame}
          className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 hover:from-amber-500 hover:to-amber-500 text-amber-950 font-serif font-bold text-base shadow-2xl shadow-amber-600/50 flex items-center justify-center gap-2.5 border border-amber-200 transition-all active:scale-95 cursor-pointer"
        >
          <RotateCcw className="w-5 h-5" />
          <span>Сыграть новую партию</span>
        </button>
      </div>
    </div>
  );
};
