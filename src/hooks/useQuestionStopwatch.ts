import { useState, useEffect, useRef } from 'react';

export function useQuestionStopwatch(questionId: string | number) {
  const [elapsed, setElapsed] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const startTimeRef = useRef<number | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    startTimer();

    return () => {
      stopTimer();
    };
  }, [questionId]);

  const startTimer = () => {
    startTimeRef.current = Date.now();
    setElapsed(0);
    setIsRunning(true);

    intervalRef.current = setInterval(() => {
      if (startTimeRef.current) {
        const newElapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setElapsed(newElapsed);
      }
    }, 100);
  };

  const pauseTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsRunning(false);
  };

  const stopTimer = () => {
    pauseTimer();
    const finalElapsed = startTimeRef.current
      ? Math.floor((Date.now() - startTimeRef.current) / 1000)
      : elapsed;
    setElapsed(finalElapsed);
    return finalElapsed;
  };

  const getElapsedTime = () => {
    if (startTimeRef.current && isRunning) {
      return Math.floor((Date.now() - startTimeRef.current) / 1000);
    }
    return elapsed;
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return {
    elapsed,
    isRunning,
    startTimer,
    pauseTimer,
    stopTimer,
    getElapsedTime,
    formatTime,
  };
}
