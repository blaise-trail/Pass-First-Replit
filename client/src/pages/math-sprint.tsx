import { useState, useMemo, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { MathReferenceModal } from "@/components/MathReferenceModal";
import { ArrowLeft, CheckCircle, XCircle, BookOpen, Zap, Trophy, RotateCcw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import mathQuestions from "@/data/math_questions.json";

interface MathQuestion {
  id: string;
  category: string;
  question: string;
  options: string[];
  correctIndex: number;
  handbookPage: number;
  explanation: string;
}

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

const questions = mathQuestions as MathQuestion[];

const PAGE_TITLES: Record<number, string> = {
  1: "The Foundations",
  2: "Keywords & Measures",
  3: "The Maggie Method",
};

export default function MathSprint() {
  const [, setLocation] = useLocation();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [showResults, setShowResults] = useState(false);
  
  const shuffledQuestions = useMemo(() => shuffleArray(questions), []);
  const currentQuestion = shuffledQuestions[currentIndex];
  const isCorrect = selectedAnswer === currentQuestion?.correctIndex;
  const totalQuestions = shuffledQuestions.length;
  const progress = ((currentIndex) / totalQuestions) * 100;

  useEffect(() => {
    const stored = localStorage.getItem("passfirst_user");
    if (!stored) {
      setLocation("/onboarding");
    }
  }, [setLocation]);

  const handleSubmit = () => {
    if (selectedAnswer === null) return;
    setAnswered(true);
    
    if (isCorrect) {
      setCorrectCount(c => c + 1);
      confetti({
        particleCount: 30,
        spread: 50,
        origin: { y: 0.7 },
        colors: ['#22C55E', '#DB8B0D', '#1E3A5F']
      });
    } else {
      setWrongCount(w => w + 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex(currentIndex + 1);
      setSelectedAnswer(null);
      setAnswered(false);
    } else {
      setShowResults(true);
      if (correctCount / totalQuestions >= 0.8) {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#22C55E', '#DB8B0D', '#FFD700']
        });
      }
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setAnswered(false);
    setCorrectCount(0);
    setWrongCount(0);
    setShowResults(false);
  };

  if (showResults) {
    const percentage = Math.round((correctCount / totalQuestions) * 100);
    const passed = percentage >= 80;
    
    return (
      <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 lg:p-8">
        <div className="max-w-2xl mx-auto">
          <Card className="p-8 text-center">
            <div className="mb-6">
              {passed ? (
                <Trophy className="w-16 h-16 mx-auto text-[#DB8B0D]" />
              ) : (
                <BookOpen className="w-16 h-16 mx-auto text-[#1E3A5F] dark:text-[#4A90D9]" />
              )}
            </div>
            
            <h2 className="text-2xl font-display font-bold mb-2">
              {passed ? "Math Master!" : "Keep Practicing!"}
            </h2>
            
            <p className="text-4xl font-bold mb-4" style={{ color: passed ? '#22C55E' : '#1E3A5F' }}>
              {percentage}%
            </p>
            
            <div className="flex justify-center gap-8 mb-6 text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-[#22C55E]" />
                <span>{correctCount} Correct</span>
              </div>
              <div className="flex items-center gap-2">
                <XCircle className="w-5 h-5 text-destructive" />
                <span>{wrongCount} Wrong</span>
              </div>
            </div>
            
            {!passed && (
              <p className="text-muted-foreground mb-6">
                Review the Math Handbook to strengthen your weak areas, then try again!
              </p>
            )}
            
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button onClick={handleRestart} className="gap-2" data-testid="button-restart-sprint">
                <RotateCcw className="w-4 h-4" />
                Try Again
              </Button>
              <Button variant="outline" onClick={() => setLocation("/dashboard")} data-testid="button-back-dashboard">
                Back to Dashboard
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-primary border-t-accent rounded-full animate-spin" />
          <p className="text-muted-foreground">Loading questions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 lg:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Button 
            variant="ghost" 
            onClick={() => setLocation("/dashboard")}
            className="flex items-center gap-2"
            data-testid="button-back-to-dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </Button>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="gap-1">
              <Zap className="w-3 h-3" />
              Math Sprint
            </Badge>
            <span className="text-sm font-medium text-muted-foreground">
              {currentIndex + 1} / {totalQuestions}
            </span>
          </div>
        </div>

        <Progress value={progress} className="h-2" />

        <div className="flex items-center justify-between">
          <Badge variant="secondary" className="text-xs">
            {currentQuestion.category}
          </Badge>
          <div className="flex gap-3 text-sm">
            <span className="text-[#22C55E] font-medium">{correctCount} correct</span>
            <span className="text-destructive font-medium">{wrongCount} wrong</span>
          </div>
        </div>

        <Card className="p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestion.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <p className="text-lg font-medium mb-6" data-testid="text-question">
                {currentQuestion.question}
              </p>

              <div className="space-y-3">
                {currentQuestion.options.map((option, idx) => {
                  const isSelected = selectedAnswer === idx;
                  const isCorrectOption = idx === currentQuestion.correctIndex;
                  const showCorrect = answered && isCorrectOption;
                  const showWrong = answered && isSelected && !isCorrect;

                  return (
                    <button
                      key={idx}
                      onClick={() => !answered && setSelectedAnswer(idx)}
                      disabled={answered}
                      className={`w-full p-4 rounded-md text-left transition-all border ${
                        showCorrect
                          ? "bg-[#22C55E]/10 border-[#22C55E] text-foreground"
                          : showWrong
                          ? "bg-destructive/10 border-destructive text-foreground"
                          : isSelected
                          ? "bg-[#1E3A5F]/10 border-[#1E3A5F] dark:bg-[#4A90D9]/10 dark:border-[#4A90D9]"
                          : "bg-muted/30 border-transparent hover:bg-muted/50"
                      }`}
                      data-testid={`button-option-${idx}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-semibold">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="flex-1">{option}</span>
                        {showCorrect && <CheckCircle className="w-5 h-5 text-[#22C55E]" />}
                        {showWrong && <XCircle className="w-5 h-5 text-destructive" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>
        </Card>

        {answered && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className={`p-4 ${isCorrect ? "bg-[#22C55E]/10 border-[#22C55E]/30" : "bg-destructive/10 border-destructive/30"}`}>
              <div className="flex items-start gap-3">
                {isCorrect ? (
                  <CheckCircle className="w-5 h-5 text-[#22C55E] flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className="font-medium mb-1">
                    {isCorrect ? "Correct!" : "Not quite..."}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {currentQuestion.explanation}
                  </p>
                </div>
              </div>
            </Card>

            {!isCorrect && (
              <div className="mt-4 flex justify-center">
                <MathReferenceModal
                  initialPage={currentQuestion.handbookPage - 1}
                  trigger={
                    <Button variant="outline" className="gap-2" data-testid="button-need-help">
                      <BookOpen className="w-4 h-4" />
                      Need Help? Check {PAGE_TITLES[currentQuestion.handbookPage]}
                    </Button>
                  }
                />
              </div>
            )}
          </motion.div>
        )}

        <div className="flex justify-end gap-3">
          {!answered ? (
            <Button
              onClick={handleSubmit}
              disabled={selectedAnswer === null}
              className="min-w-[120px]"
              data-testid="button-submit-answer"
            >
              Submit
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              className="min-w-[120px]"
              data-testid="button-next-question"
            >
              {currentIndex < totalQuestions - 1 ? "Next" : "See Results"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
