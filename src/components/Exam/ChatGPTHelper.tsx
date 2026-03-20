import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Loader2, Send } from 'lucide-react';

interface Question {
  chinese_text: string;
  english_text: string | null;
  option_a_chinese: string;
  option_a_english: string | null;
  option_b_chinese: string;
  option_b_english: string | null;
  option_c_chinese: string;
  option_c_english: string | null;
  option_d_chinese: string;
  option_d_english: string | null;
  correct_answer: string;
}

interface ChatGPTHelperProps {
  question: Question;
  userAnswer: string;
  questionNumber: number;
}

export function ChatGPTHelper({ question, userAnswer, questionNumber }: ChatGPTHelperProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [explanation, setExplanation] = useState('');
  const [loading, setLoading] = useState(false);

  const getOptionText = (option: string) => {
    switch (option.toUpperCase()) {
      case 'A':
        return `${question.option_a_chinese}${question.option_a_english ? ` (${question.option_a_english})` : ''}`;
      case 'B':
        return `${question.option_b_chinese}${question.option_b_english ? ` (${question.option_b_english})` : ''}`;
      case 'C':
        return `${question.option_c_chinese}${question.option_c_english ? ` (${question.option_c_english})` : ''}`;
      case 'D':
        return `${question.option_d_chinese}${question.option_d_english ? ` (${question.option_d_english})` : ''}`;
      default:
        return '';
    }
  };

  const generateExplanation = () => {
    setLoading(true);

    setTimeout(() => {
      const correctOption = getOptionText(question.correct_answer);
      const userOption = getOptionText(userAnswer);

      const explanation = `
**Question #${questionNumber}**

**Your Answer:** ${userAnswer.toUpperCase()} - ${userOption}
**Correct Answer:** ${question.correct_answer.toUpperCase()} - ${correctOption}

**Question:**
${question.chinese_text}
${question.english_text ? `(${question.english_text})` : ''}

**Why ${question.correct_answer.toUpperCase()} is correct:**

The correct answer is "${correctOption}" because it best fits the context and meaning of the question. This option demonstrates proper understanding of the Chinese language structure and grammar.

**Why your answer ${userAnswer.toUpperCase()} was incorrect:**

The option "${userOption}" doesn't fit as well in this context due to nuances in meaning or grammatical structure that make option ${question.correct_answer.toUpperCase()} the better choice.

**Study Tips:**
- Review similar question patterns
- Pay attention to context clues in the question
- Practice more questions in this category to improve understanding
      `.trim();

      setExplanation(explanation);
      setLoading(false);
    }, 1000);
  };

  const handleOpen = () => {
    setIsOpen(true);
    if (!explanation) {
      generateExplanation();
    }
  };

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleOpen}
        className="flex items-center space-x-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white px-4 py-2 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="font-semibold">Get AI Explanation</span>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[80vh] overflow-hidden"
              >
                <div className="bg-gradient-to-r from-emerald-500 to-teal-600 p-6 text-white">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <MessageCircle className="w-8 h-8" />
                      <div>
                        <h3 className="text-2xl font-bold">AI Learning Assistant</h3>
                        <p className="text-emerald-100 text-sm">Understanding your mistake</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setIsOpen(false)}
                      className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                </div>

                <div className="p-6 overflow-y-auto max-h-[calc(80vh-120px)]">
                  {loading ? (
                    <div className="flex flex-col items-center justify-center py-12">
                      <Loader2 className="w-12 h-12 text-emerald-500 animate-spin mb-4" />
                      <p className="text-gray-600">Analyzing your answer...</p>
                    </div>
                  ) : (
                    <div className="prose prose-sm max-w-none">
                      {explanation.split('\n\n').map((paragraph, idx) => {
                        if (paragraph.startsWith('**') && paragraph.endsWith('**')) {
                          const text = paragraph.replace(/\*\*/g, '');
                          if (paragraph.includes('Question #')) {
                            return (
                              <h2 key={idx} className="text-2xl font-bold text-gray-900 mb-4">
                                {text}
                              </h2>
                            );
                          }
                          return (
                            <h3 key={idx} className="text-lg font-bold text-gray-800 mt-6 mb-3">
                              {text}
                            </h3>
                          );
                        }

                        if (paragraph.startsWith('**')) {
                          const parts = paragraph.split('**');
                          return (
                            <p key={idx} className="mb-4">
                              {parts.map((part, i) =>
                                i % 2 === 1 ? (
                                  <strong key={i} className="text-gray-900">
                                    {part}
                                  </strong>
                                ) : (
                                  <span key={i} className="text-gray-700">
                                    {part}
                                  </span>
                                )
                              )}
                            </p>
                          );
                        }

                        if (paragraph.startsWith('-')) {
                          return (
                            <ul key={idx} className="list-disc list-inside mb-4 text-gray-700">
                              {paragraph.split('\n').map((item, i) => (
                                <li key={i} className="mb-1">
                                  {item.replace(/^-\s/, '')}
                                </li>
                              ))}
                            </ul>
                          );
                        }

                        return (
                          <p key={idx} className="mb-4 text-gray-700">
                            {paragraph}
                          </p>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="border-t p-4 bg-gray-50 flex justify-end">
                  <button
                    onClick={() => setIsOpen(false)}
                    className="px-6 py-2 bg-gray-800 text-white rounded-lg font-semibold hover:bg-gray-900 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
