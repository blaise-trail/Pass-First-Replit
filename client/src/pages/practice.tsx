import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SocraticDrawer } from "@/components/SocraticDrawer";
import { useUser } from "@/hooks/use-users";
import { ArrowLeft, CheckCircle, XCircle, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { Question } from "@shared/schema";

export default function Practice() {
  const [username, setUsername] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [answered, setAnswered] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("passfirst_user");
    if (!stored) {
      setLocation("/onboarding");
    } else {
      setUsername(stored);
    }
  }, [setLocation]);

  const { data: user } = useUser(username || "");

  const { data: questions = [], isLoading } = useQuery<Question[]>({
    queryKey: ["/api/questions"],
    enabled: !!username,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9F9F9]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-[#121417] border-t-[#00D084] rounded-full animate-spin" />
          <p className="text-gray-500 font-display text-lg">Loading questions...</p>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9F9F9]">
        <Card className="p-8 text-center max-w-md">
          <h2 className="text-2xl font-display font-bold mb-4">No questions available</h2>
          <p className="text-gray-500 mb-6">Questions are being seeded. Please try again in a moment.</p>
          <Button onClick={() => setLocation("/")} variant="default">
            Return to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  const question = questions[currentIndex];
  const isCorrect = selectedAnswer === question.correctAnswer;
  const answerOptions = [
    { key: 'a', label: 'A', text: question.options.a },
    { key: 'b', label: 'B', text: question.options.b },
    { key: 'c', label: 'C', text: question.options.c },
    { key: 'd', label: 'D', text: question.options.d },
  ];

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
      setAnswered(false);
    }
  };

  const handleSubmit = () => {
    if (!selectedAnswer) return;
    setAnswered(true);
    setShowExplanation(true);
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9] text-[#121417] p-4 sm:p-6 lg:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header with back button */}
        <div className="flex items-center justify-between">
          <Button 
            variant="ghost" 
            onClick={() => setLocation("/")}
            className="flex items-center gap-2"
            data-testid="button-back-to-dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </Button>
          <div className="text-sm font-medium text-gray-500">
            Question {currentIndex + 1} of {questions.length}
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-gray-200 rounded-full h-2">
          <motion.div 
            className="bg-[#00D084] h-2 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        {/* Question Card */}
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bento-card p-8"
        >
          {/* Topic/Section */}
          <div className="mb-4 flex gap-2">
            <span className="text-xs font-bold uppercase text-[#00D084] bg-[#00D084]/10 px-3 py-1 rounded-full">
              {question.section}.{question.subsection}
            </span>
            <span className="text-xs font-bold uppercase text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
              {question.difficulty}
            </span>
          </div>

          {/* Question Text */}
          <h2 className="text-2xl font-display font-bold mb-8 leading-relaxed">
            {question.questionText}
          </h2>

          {/* Answer Options */}
          <div className="space-y-3 mb-8">
            {answerOptions.map(({ key, label, text }) => (
              <motion.button
                key={key}
                onClick={() => !answered && setSelectedAnswer(key)}
                disabled={answered}
                whileHover={!answered ? { scale: 1.02 } : {}}
                className={`
                  w-full p-4 rounded-xl border-2 text-left transition-all
                  ${selectedAnswer === key
                    ? answered
                      ? isCorrect
                        ? 'border-[#00D084] bg-[#00D084]/10'
                        : 'border-red-400 bg-red-50'
                      : 'border-[#121417] bg-[#121417]/5'
                    : answered && key === question.correctAnswer
                      ? 'border-[#00D084] bg-[#00D084]/10'
                      : 'border-gray-200 hover:border-gray-300'}
                `}
                data-testid={`button-option-${label}`}
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-white border-2 border-inherit flex items-center justify-center font-bold">
                    {label}
                  </div>
                  <span className="flex-1 text-base">{text}</span>
                  {answered && (
                    <div className="flex-shrink-0">
                      {key === question.correctAnswer ? (
                        <CheckCircle className="w-5 h-5 text-[#00D084]" />
                      ) : selectedAnswer === key && !isCorrect ? (
                        <XCircle className="w-5 h-5 text-red-400" />
                      ) : null}
                    </div>
                  )}
                </div>
              </motion.button>
            ))}
          </div>

          {/* Explanation (shown after answer) */}
          <AnimatePresence>
            {answered && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className={`p-4 rounded-xl mb-6 ${
                  isCorrect ? 'bg-[#00D084]/10 border border-[#00D084]/30' : 'bg-red-50 border border-red-200'
                }`}
              >
                <div className="flex gap-3">
                  <HelpCircle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${isCorrect ? 'text-[#00D084]' : 'text-red-400'}`} />
                  <div>
                    <p className="font-bold mb-2">
                      {isCorrect ? "Correct!" : "Not quite."}
                    </p>
                    <p className="text-sm leading-relaxed">{question.explanation}</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Action Buttons */}
          <div className="flex gap-3">
            {!answered ? (
              <Button
                onClick={handleSubmit}
                disabled={!selectedAnswer}
                className="flex-1 bg-[#121417] hover:bg-[#2c3138] rounded-xl"
                data-testid="button-submit-answer"
              >
                Check Answer
              </Button>
            ) : (
              <Button
                onClick={handleNext}
                disabled={currentIndex === questions.length - 1}
                className="flex-1 bg-[#00D084] hover:bg-[#00C270] text-white rounded-xl"
                data-testid="button-next-question"
              >
                {currentIndex === questions.length - 1 ? "Quiz Complete" : "Next Question"}
              </Button>
            )}
          </div>
        </motion.div>

        {/* Socratic Drawer with question context */}
        <SocraticDrawer 
          userId={user?.id} 
          questionContext={`Question: ${question.questionText}\n\nOptions:\nA) ${question.options.a}\nB) ${question.options.b}\nC) ${question.options.c}\nD) ${question.options.d}\n\nTopic: ${question.topic} (${question.section}.${question.subsection})`}
        />
      </div>
    </div>
  );
}
