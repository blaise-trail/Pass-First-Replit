import { useEffect, useState, useRef } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SocraticDrawer, type SocraticDrawerHandle } from "@/components/SocraticDrawer";
import { useUser } from "@/hooks/use-users";
import { ArrowLeft, CheckCircle, XCircle, Target, Zap, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type DailyChallengeQuestion = {
  id: number;
  questionText: string;
  options: { a: string; b: string; c: string; d: string };
  difficulty: string;
  section: string | null;
  subsection: string | null;
  topic?: string;
  subtopic?: string;
};

type SessionMistake = {
  questionId: number;
  topic: string;
  subtopic?: string;
  wrongAnswer: string;
  correctAnswer: string;
  timestamp: number;
};

type CognitiveDetection = {
  type: 'anchoring_bias' | 'rushing' | 'repeated_error' | 'none';
  anchoredNumber?: string;
  repeatedConcept?: string;
  timeSpent?: number;
};

type DailyChallengeData = {
  questionCount: number;
  questions: DailyChallengeQuestion[];
};

export default function DailyChallenge() {
  const [username, setUsername] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const socraticDrawerRef = useRef<SocraticDrawerHandle>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [correctAnswersCount, setCorrectAnswersCount] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [newlyMasteredCount, setNewlyMasteredCount] = useState(0);
  
  // Cognitive Layer: Track time spent and session mistakes
  const [questionStartTime, setQuestionStartTime] = useState<number>(Date.now());
  const [sessionMistakes, setSessionMistakes] = useState<SessionMistake[]>([]);
  const [currentCognitiveDetection, setCurrentCognitiveDetection] = useState<CognitiveDetection | undefined>();
  const [reinforcementMessage, setReinforcementMessage] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("passfirst_user");
    if (!stored) {
      setLocation("/onboarding");
    } else {
      try {
        const userData = JSON.parse(stored);
        setUsername(userData.username || stored);
      } catch {
        setUsername(stored);
      }
    }
  }, [setLocation]);

  const { data: user } = useUser(username || "");

  const { data: challengeData, isLoading, error } = useQuery<DailyChallengeData>({
    queryKey: ["/api/challenge/daily", user?.id],
    queryFn: async () => {
      const response = await fetch(`/api/challenge/daily/${user?.id}`);
      if (!response.ok) {
        throw new Error("Failed to load daily challenge");
      }
      return response.json();
    },
    enabled: !!username && !!user?.id,
  });

  const recordAttempt = useMutation({
    mutationFn: async (data: { 
      userId: number; 
      questionId: number; 
      section: string; 
      subsection: string | null; 
      selectedAnswer: string; 
      isCorrect: boolean;
    }) => {
      const response = await apiRequest("POST", "/api/mastery/attempt", data);
      return response.json();
    },
    onSuccess: (data) => {
      // Check if this question just became mastered (hit 2 consecutive correct)
      if (data.becameMastered) {
        setNewlyMasteredCount(prev => prev + 1);
      }
      if (user) {
        queryClient.invalidateQueries({ queryKey: ["/api/mastery"] });
        queryClient.invalidateQueries({ queryKey: ["/api/activity/last-7-days", user.id] });
      }
    },
  });

  const getInitialPrompt = useMutation({
    mutationFn: async (data: { 
      questionId: number; 
      selectedAnswer: string;
      timeSpent?: number;
      sessionHistory?: SessionMistake[];
    }) => {
      const response = await apiRequest("POST", "/api/socratic/initial-prompt", data);
      return response.json();
    },
    onSuccess: (data) => {
      // Store cognitive detection for UI feedback
      setCurrentCognitiveDetection(data.cognitiveDetection);
      // Open drawer with cognitive alert for amber border
      socraticDrawerRef.current?.open(data.prompt, true, data.cognitiveDetection);
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-[#1E3A5F] border-t-[#DB8B0D] rounded-full animate-spin" />
          <p className="text-muted-foreground text-lg">Loading daily challenge...</p>
        </div>
      </div>
    );
  }

  if (error || !challengeData || challengeData.questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="p-8 text-center max-w-md">
          <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-4">No Questions Available</h2>
          <p className="text-gray-500 mb-6">
            There are no questions available for your daily challenge. Please try again later.
          </p>
          <Button onClick={() => setLocation("/dashboard")}>
            Return to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  const questions = challengeData.questions;
  const question = questions[currentIndex];
  const totalQuestions = questions.length;
  const isLastQuestion = currentIndex === totalQuestions - 1;

  const answerOptions = [
    { key: 'a', label: 'A', text: question?.options?.a || '' },
    { key: 'b', label: 'B', text: question?.options?.b || '' },
    { key: 'c', label: 'C', text: question?.options?.c || '' },
    { key: 'd', label: 'D', text: question?.options?.d || '' },
  ];

  const handleSelectAnswer = (key: string) => {
    if (showFeedback) return;
    setSelectedAnswer(key);
    setAnswers({ ...answers, [question.id]: key });
  };

  const handleCheckAnswer = async () => {
    if (!selectedAnswer || !user || !question) return;
    
    // Calculate time spent on this question
    const timeSpent = Math.round((Date.now() - questionStartTime) / 1000);
    
    const response = await fetch(`/api/questions/${question.id}`);
    const fullQuestion = await response.json();
    const correct = selectedAnswer.toLowerCase() === fullQuestion.correctAnswer.toLowerCase();
    
    setIsCorrect(correct);
    setShowFeedback(true);
    
    if (correct) {
      setCorrectAnswersCount(prev => prev + 1);
      // Success State: 20% chance of reinforcement fact
      try {
        const reinforceResponse = await apiRequest("POST", "/api/socratic/reinforcement", { questionId: question.id });
        const reinforceData = await reinforceResponse.json();
        if (reinforceData.triggered && reinforceData.reinforcement) {
          setReinforcementMessage(reinforceData.reinforcement);
        } else {
          setReinforcementMessage(null);
        }
      } catch (e) {
        setReinforcementMessage(null);
      }
    } else {
      // Track this mistake for session history (keep last 3)
      const newMistake: SessionMistake = {
        questionId: question.id,
        topic: fullQuestion.topic || question.section || 'general',
        subtopic: fullQuestion.subtopic,
        wrongAnswer: selectedAnswer,
        correctAnswer: fullQuestion.correctAnswer,
        timestamp: Date.now(),
      };
      const updatedMistakes = [...sessionMistakes, newMistake].slice(-3);
      setSessionMistakes(updatedMistakes);
      
      // Pass cognitive layer data to initial prompt
      getInitialPrompt.mutate({ 
        questionId: question.id, 
        selectedAnswer,
        timeSpent,
        sessionHistory: sessionMistakes, // Pass prior mistakes (before this one)
      });
    }
    
    recordAttempt.mutate({
      userId: user.id,
      questionId: question.id,
      section: question.section || 'general',
      subsection: question.subsection,
      selectedAnswer,
      isCorrect: correct,
    });
  };

  const handleNext = () => {
    if (isLastQuestion) {
      setShowResults(true);
      // Mark daily challenge as complete for today
      const today = new Date().toISOString().split('T')[0];
      localStorage.setItem("passfirst_daily_completed_date", today);
      
      // Update streak counter (simple and reliable approach)
      const lastDate = localStorage.getItem("passfirst_streak_last_date");
      const storedCount = localStorage.getItem("passfirst_streak_count");
      
      // Only update if not already completed today
      if (lastDate !== today) {
        let newStreak = 1;
        
        if (lastDate && storedCount) {
          const lastCompleted = new Date(lastDate);
          lastCompleted.setHours(0, 0, 0, 0);
          
          const todayDate = new Date(today);
          todayDate.setHours(0, 0, 0, 0);
          
          const daysDiff = Math.floor((todayDate.getTime() - lastCompleted.getTime()) / (1000 * 60 * 60 * 24));
          
          // If yesterday, increment streak; otherwise start fresh
          if (daysDiff === 1) {
            newStreak = (parseInt(storedCount, 10) || 0) + 1;
          }
        }
        
        localStorage.setItem("passfirst_streak_last_date", today);
        localStorage.setItem("passfirst_streak_count", String(newStreak));
      }
    } else {
      setCurrentIndex(currentIndex + 1);
      setSelectedAnswer(answers[questions[currentIndex + 1]?.id] || null);
      setShowFeedback(false);
      setIsCorrect(false);
      // Reset question timer for next question
      setQuestionStartTime(Date.now());
      setCurrentCognitiveDetection(undefined);
      setReinforcementMessage(null);
    }
  };

  if (showResults) {
    const score = Math.round((correctAnswersCount / totalQuestions) * 100);
    return (
      <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 lg:p-8">
        <div className="max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bento-card p-8 text-center"
          >
            <div className="w-24 h-24 bg-[#1E3A5F] rounded-full flex items-center justify-center mx-auto mb-6">
              <Zap className="w-12 h-12 text-[#DB8B0D]" />
            </div>
            <h1 className="text-3xl font-bold mb-4" data-testid="text-daily-complete">
              Daily Challenge Complete!
            </h1>

            <div className="text-6xl font-bold mb-2" data-testid="text-daily-score">
              {score}%
            </div>
            <p className="text-gray-500 mb-4">
              {correctAnswersCount} of {totalQuestions} correct
            </p>
            
            {newlyMasteredCount > 0 ? (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="flex items-center justify-center gap-2 mb-4 px-4 py-2 bg-[#28A745]/10 rounded-xl"
              >
                <CheckCircle className="w-5 h-5 text-[#28A745]" />
                <span className="font-semibold text-[#28A745]" data-testid="text-newly-mastered-daily">
                  {newlyMasteredCount} question{newlyMasteredCount > 1 ? 's' : ''} moved to Mastered
                </span>
              </motion.div>
            ) : (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="flex items-center justify-center gap-2 mb-4 px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl"
              >
                <Target className="w-5 h-5 text-[#1E3A5F]" />
                <span className="font-medium text-[#1E3A5F] dark:text-slate-200" data-testid="text-streak-building">
                  You're building your streak! Get these right one more time to master them.
                </span>
              </motion.div>
            )}

            <p className="text-lg mb-8">
              {score >= 80 
                ? "Great job! You're on fire!" 
                : score >= 60 
                  ? "Good effort! Keep practicing to improve." 
                  : "Keep studying! Every question helps you learn."}
            </p>

            <div className="flex gap-4 justify-center">
              <Button 
                className="bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white" 
                onClick={() => {
                  // Invalidate dashboard queries for immediate sync
                  if (user) {
                    queryClient.invalidateQueries({ queryKey: ["/api/mastery/grouped", user.id] });
                  }
                  setLocation("/dashboard");
                }}
                data-testid="button-daily-continue"
              >
                Continue
              </Button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8">
        <div className="flex items-center justify-between mb-6">
          <Button
            variant="ghost"
            onClick={() => setLocation("/dashboard")}
            className="flex items-center gap-2"
            data-testid="button-back-daily"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#DB8B0D]" />
            <span className="font-semibold text-[#1E3A5F] dark:text-slate-100">
              Daily Challenge
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-muted-foreground">
            Question {currentIndex + 1} of {totalQuestions}
          </span>
          <div className="flex gap-1">
            {questions.map((_, idx) => (
              <div
                key={idx}
                className={`w-2 h-2 rounded-full transition-colors ${
                  idx < currentIndex ? 'bg-[#28A745]' : 
                  idx === currentIndex ? 'bg-[#1E3A5F]' : 'bg-gray-300'
                }`}
              />
            ))}
          </div>
        </div>

        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-6" data-testid="text-question">
            {question?.questionText}
          </h2>

          <div className="space-y-3">
            {answerOptions.map((option) => {
              let optionClass = "border-2 p-4 rounded-xl cursor-pointer transition-all ";
              
              if (showFeedback) {
                if (option.key === selectedAnswer) {
                  optionClass += isCorrect 
                    ? "border-[#22C55E] bg-[#22C55E]/10" 
                    : "border-[#1E3A5F] bg-slate-100 dark:bg-slate-800";
                } else {
                  optionClass += "border-gray-200 opacity-50";
                }
              } else {
                optionClass += selectedAnswer === option.key 
                  ? "border-[#1E3A5F] bg-[#1E3A5F]/5" 
                  : "border-gray-200 hover:border-[#1E3A5F]/50";
              }

              return (
                <div
                  key={option.key}
                  className={optionClass}
                  onClick={() => handleSelectAnswer(option.key)}
                  data-testid={`option-${option.key}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="font-bold text-[#1E3A5F] dark:text-slate-100">{option.label}.</span>
                    <span className="text-foreground">{option.text}</span>
                    {showFeedback && option.key === selectedAnswer && (
                      isCorrect ? (
                        <CheckCircle className="w-5 h-5 text-[#22C55E] ml-auto" />
                      ) : (
                        <XCircle className="w-5 h-5 text-[#1E3A5F] dark:text-slate-300 ml-auto" />
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Success State Celebration: Reinforcement Fact (20% of correct answers) */}
          <AnimatePresence>
            {showFeedback && isCorrect && reinforcementMessage && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-4 p-4 bg-[#28A745]/10 border border-[#28A745]/30 rounded-xl"
                data-testid="reinforcement-message"
              >
                <div className="flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-[#28A745] mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-[#28A745] font-medium">{reinforcementMessage}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-6 flex justify-end gap-3">
            {!showFeedback ? (
              <Button
                className="bg-[#007BFF] hover:bg-[#007BFF]/90 text-white"
                disabled={!selectedAnswer}
                onClick={handleCheckAnswer}
                data-testid="button-check-answer"
              >
                Check Answer
              </Button>
            ) : (
              <Button
                className="bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white"
                onClick={handleNext}
                data-testid="button-next-question"
              >
                {isLastQuestion ? "See Results" : "Next Question"}
              </Button>
            )}
          </div>
        </Card>
      </div>

      <SocraticDrawer 
        ref={socraticDrawerRef}
        userId={user?.id || 0}
        questionId={question?.id || 0}
        questionText={question?.questionText}
        selectedAnswer={selectedAnswer || ''}
        displayedLabel={selectedAnswer?.toUpperCase()}
        isCorrect={isCorrect}
      />
    </div>
  );
}
