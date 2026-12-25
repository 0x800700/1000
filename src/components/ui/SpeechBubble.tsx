import React from 'react';
import { SpeechEntry, SpeechTone } from '../../types/game';

interface SpeechBubbleProps {
  entry?: SpeechEntry | string;
  text?: string;
  position: 'left' | 'right' | 'bottom';
  isReaction?: boolean;
}

const TONE_STYLES: Record<SpeechTone, { box: string; tailTop: string; tailBottom: string }> = {
  pass: {
    box: 'bg-rose-950/95 border-rose-500 text-rose-100 shadow-[0_4px_25px_rgba(225,29,72,0.45)]',
    tailTop: 'border-b-rose-500',
    tailBottom: 'border-t-rose-500',
  },
  loss: {
    box: 'bg-amber-950/95 border-amber-600 text-amber-100 shadow-[0_4px_25px_rgba(217,119,6,0.45)]',
    tailTop: 'border-b-amber-600',
    tailBottom: 'border-t-amber-600',
  },
  win: {
    box: 'bg-gradient-to-r from-emerald-950/95 via-[#1b3322]/95 to-emerald-950/95 border-emerald-400 text-emerald-100 shadow-[0_4px_25px_rgba(16,185,129,0.45)]',
    tailTop: 'border-b-emerald-400',
    tailBottom: 'border-t-emerald-400',
  },
  barrel: {
    box: 'bg-gradient-to-r from-amber-950/95 via-[#3d2508]/95 to-amber-950/95 border-amber-400 text-amber-100 shadow-[0_4px_25px_rgba(251,191,36,0.5)]',
    tailTop: 'border-b-amber-400',
    tailBottom: 'border-t-amber-400',
  },
  bid: {
    box: 'bg-gradient-to-r from-[#2a381d]/95 via-[#1e2c14]/95 to-[#2a381d]/95 border-[#84ad66] text-[#eef6db]',
    tailTop: 'border-b-[#84ad66]',
    tailBottom: 'border-t-amber-300',
  },
  neutral: {
    box: 'bg-gradient-to-r from-[#212b33]/95 via-[#151c22]/95 to-[#212b33]/95 border-[#7ca1b4] text-[#e3edf2]',
    tailTop: 'border-b-[#7ca1b4]',
    tailBottom: 'border-t-[#7ca1b4]',
  },
};

export const SpeechBubble: React.FC<SpeechBubbleProps> = ({ entry, text, position }) => {
  const resolvedText = typeof entry === 'string' ? entry : entry?.text ?? text;
  if (!resolvedText) return null;

  const defaultTone: SpeechTone =
    position === 'left' ? 'bid' : position === 'right' ? 'neutral' : 'barrel';
  const tone: SpeechTone =
    typeof entry === 'object' && entry !== null ? entry.tone : defaultTone;

  const style =
    position === 'bottom' && tone === 'bid'
      ? {
          box: 'bg-gradient-to-r from-amber-600 via-amber-500 to-amber-700 border-amber-200 text-amber-950',
          tailTop: 'border-b-amber-200',
          tailBottom: 'border-t-amber-400',
        }
      : TONE_STYLES[tone];

  const positionClasses = {
    left: 'top-[155px] sm:top-[180px] md:top-[190px] left-3 sm:left-4 md:left-6',
    right: 'top-[155px] sm:top-[180px] md:top-[190px] right-3 sm:right-4 md:right-6',
    bottom: 'bottom-[180px] sm:bottom-[195px] md:bottom-[210px] left-3 sm:left-4 md:left-8',
  }[position];

  return (
    <div
      className={`absolute ${positionClasses} z-50 animate-zoom-in pointer-events-none max-w-[220px] sm:max-w-xs md:max-w-sm`}
    >
      <div
        className={`relative px-3.5 py-1.5 rounded-2xl shadow-2xl border-2 font-serif font-bold text-xs md:text-sm tracking-wide ${style.box} backdrop-blur-md`}
        style={{
          filter: 'drop-shadow(0 10px 25px rgba(0,0,0,0.9))',
        }}
      >
        <span>{resolvedText}</span>
        {position === 'left' && (
          <div
            className={`absolute -top-2 left-6 w-0 h-0 border-x-[6px] border-x-transparent border-b-[8px] ${style.tailTop}`}
          />
        )}
        {position === 'right' && (
          <div
            className={`absolute -top-2 right-6 w-0 h-0 border-x-[6px] border-x-transparent border-b-[8px] ${style.tailTop}`}
          />
        )}
        {position === 'bottom' && (
          <div
            className={`absolute -bottom-2 left-6 w-0 h-0 border-x-[6px] border-x-transparent border-t-[8px] ${style.tailBottom}`}
          />
        )}
      </div>
    </div>
  );
};
