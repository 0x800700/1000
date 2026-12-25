import React from 'react';
import { RotateCcw, Play, AlertCircle, ShieldCheck } from 'lucide-react';
import { Player, PlayerPosition, RedealPromptState } from '../../types/game';

interface RedealModalProps {
  prompt: RedealPromptState | null;
  players?: Record<PlayerPosition, Player>;
  onRedeal: () => void;
  onContinue: () => void;
}

export const RedealModal: React.FC<RedealModalProps> = ({
  prompt,
  players,
  onRedeal,
  onContinue,
}) => {
  if (!prompt || !prompt.active || prompt.reason === 'weak_talon') return null;

  const isFourNines = prompt.reason === 'four_nines';
  const isWeakHand = prompt.reason === 'weak_hand';
  const isBot = prompt.player !== 'bottom';
  const playerName =
    players?.[prompt.player]?.name ||
    prompt.playerName ||
    (prompt.player === 'left' ? 'Васька' : prompt.player === 'right' ? 'Духовитый' : 'Вы');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-xl p-6 bg-gradient-to-b from-[#24150b] via-[#1a0f08] to-[#120a05] border-2 border-amber-500/80 rounded-3xl shadow-2xl shadow-black/95 text-center">
        {/* Верхняя иконка */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 border border-amber-300 flex items-center justify-center text-3xl shadow-lg shadow-amber-900/50 mb-4 animate-bounce">
          {isFourNines ? '🂠' : isWeakHand ? '🤏' : '🃏'}
        </div>

        {/* Заголовок */}
        <h3 className="text-xl md:text-2xl font-serif font-bold text-amber-100 mb-2">
          {isFourNines
            ? isBot
              ? `${playerName} открывает карты: 4 девятки!`
              : 'Четыре девятки на руках!'
            : isWeakHand
            ? `На руках меньше 9 очков (${prompt.points || 0} очков)`
            : `Слабый прикуп (${prompt.points || 0} очков)`}
        </h3>

        {/* Описание правила */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/30 text-xs md:text-sm text-amber-200/90 font-serif leading-relaxed mb-5 text-left">
          {isFourNines ? (
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          )}
          <div>
            {isFourNines ? (
              isBot ? (
                <span>
                  По официальным правилам «Тысячи», {prompt.source === 'discard' ? 'после сноса прикупа' : 'при раздаче'} у игрока <b>{playerName}</b> собрались <b>все 4 девятки колоды</b> (♠9, ♣9, ♦9, ♥9).
                  Карты открыты для подтверждения честности. Подтвердите пересдачу карт.
                </span>
              ) : (
                <span>
                  У вас на руках {prompt.source === 'discard' ? 'после сноса прикупа' : 'при раздаче'} оказались <b>все 4 девятки колоды</b> (♠9, ♣9, ♦9, ♥9).
                  Ваши карты открыты для подтверждения. Вы имеете законное право потребовать <b>пересдачу карт без штрафа</b>.
                </span>
              )
            ) : isWeakHand ? (
              <span>
                Сумма очков карт у вас на руках составляет всего <b>{prompt.points} очков</b> (меньше 9).
                Согласно правилам игры «Тысяча», вы имеете право <b>объявить пересдачу карт</b> без штрафа или продолжить игру на этой сдаче.
              </span>
            ) : (
              <span>
                Сумма очков в открытом прикупе составляет всего <b>{prompt.points} очков</b> (меньше 9).
                Как победитель торговли, вы имеете законное право <b>пересдать раздачу</b> либо продолжить партию со сносом карт.
              </span>
            )}
          </div>
        </div>

        {/* Открытые карты руки при 4 девятках (доказательство отсутствия жульничества) */}
        {isFourNines && prompt.handCards && prompt.handCards.length > 0 && (
          <div className="mb-6">
            <div className="text-xs font-serif font-bold uppercase tracking-wider text-amber-300/80 mb-2.5 flex items-center justify-center gap-1.5">
              <span>🃏 Открытые карты игрока ({playerName}):</span>
            </div>
            <div className="flex flex-wrap justify-center items-center gap-2 max-w-lg mx-auto p-3 rounded-2xl bg-black/40 border border-amber-500/20">
              {prompt.handCards.map((card) => {
                const isNine = card.rank === '9';
                return (
                  <div
                    key={card.id}
                    className={`relative rounded-xl overflow-hidden transition-all duration-300 ${
                      isNine
                        ? 'w-14 h-20 md:w-16 md:h-24 ring-4 ring-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.9)] z-10 scale-105'
                        : 'w-12 h-[72px] md:w-14 md:h-20 opacity-75 border border-white/20'
                    }`}
                  >
                    <img
                      src={card.image}
                      alt={card.rankName}
                      className="w-full h-full object-cover"
                    />
                    {isNine && (
                      <div className="absolute -top-1 right-0 px-1 py-0.5 bg-amber-500 text-amber-950 font-black text-[10px] rounded-bl-md shadow">
                        9
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Карты прикупа, если причина — слабый прикуп */}
        {!isFourNines && !isWeakHand && prompt.talonCards && prompt.talonCards.length > 0 && (
          <div className="flex justify-center gap-3 mb-6">
            {prompt.talonCards.map((card) => (
              <div
                key={card.id}
                className="w-16 h-24 rounded-lg overflow-hidden border border-amber-400/60 shadow-lg bg-black/40"
              >
                <img
                  src={card.image}
                  alt={card.rankName}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        )}

        {/* Карты руки, если причина — меньше 9 очков на руках */}
        {isWeakHand && prompt.handCards && prompt.handCards.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1.5 mb-6 max-w-sm mx-auto">
            {prompt.handCards.map((card) => (
              <div
                key={card.id}
                className="w-11 h-16 rounded-md overflow-hidden border border-amber-400/50 shadow-md bg-black/40"
              >
                <img
                  src={card.image}
                  alt={card.rankName}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        )}

        {/* Кнопки выбора */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={onRedeal}
            className={`w-full ${isBot && isFourNines ? 'sm:w-3/4' : 'sm:w-1/2'} py-3 px-5 rounded-xl bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 hover:from-amber-500 hover:to-amber-500 text-amber-950 font-serif font-bold text-sm shadow-xl flex items-center justify-center gap-2 border border-amber-300 transition-all active:scale-95 cursor-pointer`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isBot && isFourNines ? 'Подтвердить пересдачу' : 'Пересдать карты'}</span>
          </button>

          {(!isBot || !isFourNines) && (
            <button
              onClick={onContinue}
              className="w-full sm:w-1/2 py-3 px-5 rounded-xl bg-[#2e1d13] hover:bg-[#3d2719] text-amber-200 border border-amber-700/60 font-serif font-semibold text-sm transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer shadow-lg"
            >
              <Play className="w-4 h-4" />
              <span>Продолжить игру</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
