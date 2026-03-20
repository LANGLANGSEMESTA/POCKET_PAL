import { useState, useEffect, useRef } from 'react';

interface QuestionTimeTracking {
  [questionId: string]: number;
}

export function useQuestionTimer(currentQuestionId: string) {
  const [questionElapsed, setQuestionElapsed] = useState(0);
  const [timePerQuestion, setTimePerQuestion] = useState<QuestionTimeTracking>({});
  const startTimeRef = useRef<number>(Date.now());
  const timerRef = useRef<NodeJS.Timeout>();

  // Reset timer when question changes
  useEffect(() => {
    // Save time spent on previous question
    if (currentQuestionId && timePerQuestion[currentQuestionId] !== undefined) {
      const previousTime = timePerQuestion[currentQuestionId];
      setTimePerQuestion(prev => ({
        ...prev,
        [currentQuestionId]: previousTime + questionElapsed
      }));
    }

    // Reset for new question
    setQuestionElapsed(0);
    startTimeRef.current = Date.now();

    // Start count-up timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    timerRef.current = setInterval(() => {
      setQuestionElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [currentQuestionId]);

  const formatQuestionTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getTotalTimePerQuestion = () => {
    return {
      ...timePerQuestion,
      [currentQuestionId]: (timePerQuestion[currentQuestionId] || 0) + questionElapsed
    };
  };

  return {
    questionElapsed,
    formatQuestionTime,
    timePerQuestion: getTotalTimePerQuestion(),
  };
}
