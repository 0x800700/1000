import { useRef, useCallback, useEffect } from 'react';

/**
 * Управляет всеми отложенными таймерами с поддержкой ключей (перезапуск с тем же ключом
 * отменяет предыдущий таймер) и автоматической очисткой при размонтировании или сбросе.
 */
export function useGameTimers() {
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const clearTimer = useCallback((key: string) => {
    const existing = timersRef.current.get(key);
    if (existing !== undefined) {
      clearTimeout(existing);
      timersRef.current.delete(key);
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((timerId) => clearTimeout(timerId));
    timersRef.current.clear();
  }, []);

  const scheduleTimer = useCallback(
    (key: string, fn: () => void, delayMs: number) => {
      clearTimer(key);
      const timerId = setTimeout(() => {
        timersRef.current.delete(key);
        fn();
      }, delayMs);
      timersRef.current.set(key, timerId);
    },
    [clearTimer]
  );

  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers]);

  return { scheduleTimer, clearTimer, clearAllTimers };
}
