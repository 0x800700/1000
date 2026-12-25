import React from 'react';
import { Scroll, AlertTriangle, X } from 'lucide-react';

interface ConcedeModalProps {
  isOpen: boolean;
  contractValue: number;
  opponentNames: [string, string];
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConcedeModal: React.FC<ConcedeModalProps> = ({
  isOpen,
  contractValue,
  opponentNames,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md p-6 bg-gradient-to-b from-[#25150c] via-[#1a0f08] to-[#120a05] border-2 border-amber-500/70 rounded-3xl shadow-2xl shadow-black/95 text-center">
        {/* Иконка */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-600 via-rose-700 to-amber-800 border border-amber-300/60 flex items-center justify-center text-3xl shadow-lg shadow-black/70 mb-4 animate-bounce">
          📜
        </div>

        {/* Заголовок */}
        <h3 className="text-xl md:text-2xl font-serif font-bold text-amber-100 mb-2">
          Расписать игру?
        </h3>

        {/* Пояснение правил */}
        <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-600/30 text-xs md:text-sm text-amber-200/90 font-serif leading-relaxed mb-6 text-left space-y-2">
          <div className="flex items-center gap-2 text-rose-300 font-bold">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>Отказ от розыгрыша на заказе {contractValue}</span>
          </div>
          <p className="text-gray-300 text-xs">
            Если вы видите, что набрать заказанные очки невозможно, вы можете добровольно расписать игру:
          </p>
          <ul className="list-disc list-inside text-xs space-y-1 text-amber-100/90 pl-1">
            <li>С вас списывается сумма заказа: <b className="text-rose-400 font-mono">-{contractValue}</b> очков</li>
            <li>{opponentNames[0]} и {opponentNames[1]} получают по <b className="text-emerald-400 font-mono">+60</b> очков</li>
            <li>Прикуп никому не отдается, начнется новая раздача</li>
          </ul>
        </div>

        {/* Кнопки действий */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={onConfirm}
            className="w-full sm:w-1/2 py-3 px-4 rounded-xl bg-gradient-to-r from-rose-700 via-rose-600 to-amber-700 hover:from-rose-600 hover:to-amber-600 text-white font-serif font-bold text-xs uppercase tracking-wider shadow-xl flex items-center justify-center gap-2 border border-rose-400 transition-all active:scale-95 cursor-pointer"
          >
            <Scroll className="w-4 h-4" />
            <span>Расписать (-{contractValue})</span>
          </button>

          <button
            onClick={onCancel}
            className="w-full sm:w-1/2 py-3 px-4 rounded-xl bg-[#2e1d13] hover:bg-[#3d2719] text-amber-200 border border-amber-700/60 font-serif font-semibold text-xs uppercase tracking-wider transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer shadow-lg"
          >
            <X className="w-4 h-4" />
            <span>Играть дальше</span>
          </button>
        </div>
      </div>
    </div>
  );
};
