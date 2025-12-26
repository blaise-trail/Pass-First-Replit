import { useState, useMemo, useEffect, useRef } from "react";
import { useLocation, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SocraticDrawer, SocraticDrawerHandle } from "@/components/SocraticDrawer";
import { ArrowLeft, CheckCircle, XCircle, HelpCircle, BookOpen, Zap, Trophy, RotateCcw, Dumbbell, Target, Award, Star, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import mathSprintQuestions from "@/data/math_sprint.json";

interface MathQuestion {
  id: string;
  category: string;
  question: string;
  options: string[];
  correctIndex: number;
  handbookPage: number;
  explanation: string;
}

type SprintMode = "select" | "quick" | "full";

// Fisher-Yates shuffle for questions (random each time)
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Seeded Fisher-Yates shuffle for options (consistent within session)
function shuffleArraySeeded<T>(array: T[], seed: number): T[] {
  const shuffled = [...array];
  let currentSeed = seed;
  for (let i = shuffled.length - 1; i > 0; i--) {
    currentSeed = (currentSeed * 1103515245 + 12345) & 0x7fffffff;
    const j = currentSeed % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Generate a random session seed for true randomization each session
function generateSessionSeed(): number {
  return Date.now() + Math.floor(Math.random() * 10000);
}

const allQuestions = mathSprintQuestions as MathQuestion[];

export default function MathSprint() {
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  
  // Parse mode from URL query params (e.g., /math-sprint?mode=full)
  const urlMode = useMemo(() => {
    const params = new URLSearchParams(searchString);
    const modeParam = params.get('mode');
    if (modeParam === 'full' || modeParam === 'quick') {
      return modeParam;
    }
    return null;
  }, [searchString]);
  
  const [mode, setMode] = useState<SprintMode>(urlMode || "select");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [showAchievementPopup, setShowAchievementPopup] = useState(false);
  const [recentWrongAnswers, setRecentWrongAnswers] = useState<string[]>([]);
  const [learnerStyle, setLearnerStyle] = useState<'analytical' | 'narrative'>('narrative');
  const [isLoadingHelp, setIsLoadingHelp] = useState(false);
  const [userId, setUserId] = useState<number | null>(null);
  const [wrongByCategory, setWrongByCategory] = useState<Record<string, number>>({});
  const socraticDrawerRef = useRef<SocraticDrawerHandle>(null);
  
  // Session seed for true randomization - generated once per session
  const [sessionSeed] = useState(() => generateSessionSeed());
  
  // Update mode if URL param changes (e.g., navigating from Section VIII results)
  useEffect(() => {
    if (urlMode && mode === "select") {
      setMode(urlMode);
    }
  }, [urlMode, mode]);
  
  // Load learner style and userId from user profile
  useEffect(() => {
    const stored = localStorage.getItem("passfirst_user");
    if (stored) {
      try {
        const userData = JSON.parse(stored);
        if (userData.id) {
          setUserId(userData.id);
        }
        // Map learnerMethod to analytical/narrative
        // 'logic' → 'analytical', 'metaphors'/'repetition' → 'narrative'
        if (userData.learnerMethod === 'logic') {
          setLearnerStyle('analytical');
        } else {
          setLearnerStyle('narrative');
        }
      } catch (e) {
        console.error('Error parsing user data:', e);
      }
    }
  }, []);
  
  // KISS: Unified "Need Help?" handler - calls orchestration API then opens SM Chat
  const handleNeedHelp = async () => {
    if (!currentQuestion || selectedAnswer === null) return;
    
    setIsLoadingHelp(true);
    
    try {
      // Build options object using original (unshuffled) option indices
      const optionsObject: Record<string, string> = {};
      currentQuestion.options.forEach((opt, idx) => {
        optionsObject[String.fromCharCode(97 + idx)] = opt;
      });
      
      // Get the original answer letter from the shuffled selection
      const originalIndex = getOriginalIndex(selectedAnswer);
      const userAnswerLetter = String.fromCharCode(97 + originalIndex);
      
      // Get the displayed label (A, B, C, D) that the student sees
      const displayedLabel = getDisplayedLabel(selectedAnswer);
      
      const res = await fetch('/api/socratic/orchestrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionData: {
            question: currentQuestion.question,
            options: optionsObject,
            correctIndex: currentQuestion.correctIndex,
            explanation: currentQuestion.explanation,
            category: currentQuestion.category,
          },
          userSelectedAnswer: userAnswerLetter,
          displayedLabel: displayedLabel, // Pass the shuffled label student sees
          learnerStyle: learnerStyle,
          recentMathAnswers: recentWrongAnswers,
        }),
      });
      
      if (!res.ok) {
        throw new Error('Failed to fetch help');
      }
      
      const result = await res.json() as {
        response: string;
        signal: 'math' | 'legal' | 'keyword' | 'acreage' | 'hierarchy' | 'none';
        anchoringBiasNudge?: string | null;
      };
      
      // Open unified SM Chat with orchestrated data
      socraticDrawerRef.current?.openOrchestrated({
        response: result.response,
        signal: result.signal,
        anchoringBiasNudge: result.anchoringBiasNudge,
        handbookPage: currentQuestion.handbookPage - 1,
      });
    } catch (error) {
      console.error('Error getting help:', error);
      // Fallback: open with generic message
      socraticDrawerRef.current?.open(
        "Let's think about this step by step. What principle were you applying when you chose that answer?",
        true
      );
    } finally {
      setIsLoadingHelp(false);
    }
  };
  
  const shuffledQuestions = useMemo(() => {
    const shuffled = shuffleArray(allQuestions);
    return mode === "quick" ? shuffled.slice(0, 15) : shuffled;
  }, [mode]);
  
  const currentQuestion = shuffledQuestions[currentIndex];
  const totalQuestions = shuffledQuestions.length;
  const progress = ((currentIndex) / totalQuestions) * 100;
  
  // Shuffle answer options using session seed + question index for true randomization
  const shuffledOptions = useMemo(() => {
    if (!currentQuestion?.options) return [];
    const baseOptions = currentQuestion.options.map((text, idx) => ({
      originalIndex: idx,
      text,
      label: String.fromCharCode(65 + idx), // Will be reassigned after shuffle
    }));
    // Use session seed + currentIndex for different shuffle each session
    const shuffled = shuffleArraySeeded(baseOptions, currentIndex + sessionSeed);
    // Reassign labels A, B, C, D to shuffled positions
    return shuffled.map((opt, idx) => ({
      ...opt,
      label: String.fromCharCode(65 + idx), // A, B, C, D
    }));
  }, [currentQuestion?.options, currentIndex, sessionSeed]);
  
  // Find which shuffled position contains the correct answer
  const correctShuffledIndex = useMemo(() => {
    return shuffledOptions.findIndex(opt => opt.originalIndex === currentQuestion?.correctIndex);
  }, [shuffledOptions, currentQuestion?.correctIndex]);
  
  // Check if selected answer is correct (comparing against shuffled position)
  const isCorrect = selectedAnswer === correctShuffledIndex;
  
  // Helper to get the displayed label for the selected answer
  const getDisplayedLabel = (shuffledIdx: number) => {
    return shuffledOptions[shuffledIdx]?.label || '';
  };
  
  // Get the original index from a shuffled selection
  const getOriginalIndex = (shuffledIdx: number) => {
    return shuffledOptions[shuffledIdx]?.originalIndex ?? shuffledIdx;
  };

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
      // Get the wrong answer text from shuffled options
      const wrongAnswerText = shuffledOptions[selectedAnswer]?.text || '';
      setRecentWrongAnswers(prev => [...prev.slice(-4), wrongAnswerText]);
      // Track wrong answers by category for smart help trigger
      const category = currentQuestion.category;
      setWrongByCategory(prev => ({
        ...prev,
        [category]: (prev[category] || 0) + 1
      }));
    }
  };

  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex(currentIndex + 1);
      setSelectedAnswer(null);
      setAnswered(false);
    } else {
      setShowResults(true);
      // correctCount is already up-to-date from handleSubmit, no need to add again
      const percentage = Math.round((correctCount / totalQuestions) * 100);
      
      if (mode === "full" && percentage >= 90) {
        const alreadyEarned = localStorage.getItem("passfirst_human_calculator") === "true";
        localStorage.setItem("passfirst_human_calculator", "true");
        
        // Show achievement popup only if newly earned
        if (!alreadyEarned) {
          setShowAchievementPopup(true);
          
          // Save trophy to database
          try {
            const stored = localStorage.getItem("passfirst_user");
            if (stored) {
              const userData = JSON.parse(stored);
              if (userData.id) {
                fetch(`/api/users/${userData.id}/trophies`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ trophyId: 'human-calculator' }),
                });
              }
            }
          } catch (e) {
            console.error('Error saving trophy:', e);
          }
        }
        
        confetti({
          particleCount: 150,
          spread: 100,
          origin: { y: 0.5 },
          colors: ['#22C55E', '#DB8B0D', '#FFD700', '#1E3A5F']
        });
      } else if (percentage >= 80) {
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
    setWrongByCategory({});
  };
  
  const handleModeSelect = (selectedMode: "quick" | "full") => {
    setMode(selectedMode);
  };
  
  const handleBackToModeSelect = () => {
    setMode("select");
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setAnswered(false);
    setCorrectCount(0);
    setWrongCount(0);
    setShowResults(false);
    setWrongByCategory({});
  };

  if (mode === "select") {
    const hasEarnedTrophy = localStorage.getItem("passfirst_human_calculator") === "true";
    
    return (
      <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 lg:p-8">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              onClick={() => setLocation("/dashboard")}
              className="flex items-center gap-2"
              data-testid="button-back-to-dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
              Dashboard
            </Button>
          </div>
          
          <div className="text-center mb-8">
            <h1 className="text-3xl font-display font-bold text-[#1E3A5F] dark:text-[#4A90D9] mb-2">
              Math Sprint
            </h1>
            <p className="text-muted-foreground">
              Choose your training mode
            </p>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2">
            <Card 
              className="p-6 cursor-pointer hover:border-[#DB8B0D] transition-colors"
              onClick={() => handleModeSelect("quick")}
              data-testid="card-quick-sprint"
            >
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-16 h-16 rounded-full bg-[#DB8B0D]/10 flex items-center justify-center">
                  <Dumbbell className="w-8 h-8 text-[#DB8B0D]" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-1">The Gym</h3>
                  <p className="text-sm text-muted-foreground mb-2">Quick 15-question warm-up</p>
                  <Badge variant="secondary">15 Questions</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Perfect for daily practice and building confidence
                </p>
              </div>
            </Card>
            
            <Card 
              className="p-6 cursor-pointer hover:border-[#22C55E] transition-colors"
              onClick={() => handleModeSelect("full")}
              data-testid="card-full-sprint"
            >
              <div className="flex flex-col items-center text-center gap-4">
                <div className="w-16 h-16 rounded-full bg-[#22C55E]/10 flex items-center justify-center">
                  <Target className="w-8 h-8 text-[#22C55E]" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-1">The Challenge</h3>
                  <p className="text-sm text-muted-foreground mb-2">Full 50-question sprint</p>
                  <Badge variant="secondary">50 Questions</Badge>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <Trophy className={`w-4 h-4 ${hasEarnedTrophy ? 'text-[#22C55E]' : 'text-muted-foreground'}`} />
                  <span className={hasEarnedTrophy ? 'text-[#22C55E]' : 'text-muted-foreground'}>
                    {hasEarnedTrophy ? 'Human Calculator Earned!' : '90% = Human Calculator Trophy'}
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  if (showResults) {
    const percentage = Math.round((correctCount / totalQuestions) * 100);
    const passed = percentage >= 80;
    const earnedTrophy = mode === "full" && percentage >= 90;
    
    return (
      <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 lg:p-8">
        <div className="max-w-2xl mx-auto">
          <Card className="p-8 text-center">
            <div className="mb-6">
              {earnedTrophy ? (
                <div className="relative">
                  <Trophy className="w-16 h-16 mx-auto text-[#22C55E]" />
                  <Badge className="absolute -top-2 -right-2 bg-[#22C55E]">NEW!</Badge>
                </div>
              ) : passed ? (
                <Trophy className="w-16 h-16 mx-auto text-[#DB8B0D]" />
              ) : (
                <BookOpen className="w-16 h-16 mx-auto text-[#1E3A5F] dark:text-[#4A90D9]" />
              )}
            </div>
            
            <h2 className="text-2xl font-display font-bold mb-2">
              {earnedTrophy ? "Human Calculator!" : passed ? "Math Master!" : "Keep Practicing!"}
            </h2>
            
            {earnedTrophy && (
              <p className="text-sm text-[#22C55E] font-medium mb-2">
                You earned the Human Calculator trophy!
              </p>
            )}
            
            <p className="text-4xl font-bold mb-4" style={{ color: earnedTrophy ? '#22C55E' : passed ? '#22C55E' : '#1E3A5F' }}>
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
              <Button variant="outline" onClick={handleBackToModeSelect} data-testid="button-change-mode">
                Change Mode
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
                {shuffledOptions.map((opt, idx) => {
                  const isSelected = selectedAnswer === idx;
                  const isCorrectOption = idx === correctShuffledIndex;
                  const showCorrect = answered && isCorrectOption;
                  const showWrong = answered && isSelected && !isCorrect;

                  return (
                    <button
                      key={idx}
                      onClick={() => !answered && setSelectedAnswer(idx)}
                      disabled={answered}
                      className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                        showCorrect
                          ? "border-[#22C55E] bg-[#22C55E]/10"
                          : showWrong
                          ? "border-destructive bg-destructive/10"
                          : isSelected
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-muted-foreground/50"
                      }`}
                      data-testid={`button-option-${idx}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`flex-shrink-0 w-8 h-8 rounded-lg border-2 border-inherit flex items-center justify-center font-bold transition-colors ${
                          isSelected && !answered
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-white dark:bg-background'
                        }`}>
                          {opt.label}
                        </div>
                        <span className="flex-1">{opt.text}</span>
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

            {!isCorrect && selectedAnswer !== null && (wrongByCategory[currentQuestion.category] || 0) >= 2 && (
              <div className="mt-4 flex justify-center">
                <Button 
                  variant="outline" 
                  className="gap-2" 
                  onClick={handleNeedHelp}
                  disabled={isLoadingHelp}
                  data-testid="button-need-help"
                >
                  {isLoadingHelp ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <HelpCircle className="w-4 h-4" />
                      Need Help?
                    </>
                  )}
                </Button>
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

      {/* Achievement Unlocked Popup */}
      <Dialog open={showAchievementPopup} onOpenChange={setShowAchievementPopup}>
        <DialogContent className="max-w-md text-center">
          <DialogHeader className="space-y-4">
            <div className="mx-auto w-24 h-24 rounded-full bg-[#22C55E]/20 flex items-center justify-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 10 }}
              >
                <Award className="w-14 h-14 text-[#22C55E]" />
              </motion.div>
            </div>
            <DialogTitle className="text-2xl font-display font-bold text-[#22C55E]">
              Achievement Unlocked!
            </DialogTitle>
            <DialogDescription className="space-y-3">
              <div className="flex items-center justify-center gap-2">
                <Star className="w-5 h-5 text-[#DB8B0D]" />
                <span className="text-lg font-semibold text-foreground">Human Calculator</span>
                <Star className="w-5 h-5 text-[#DB8B0D]" />
              </div>
              <p className="text-muted-foreground">
                You scored 90% or higher on the full 50-question Math Sprint!
                Your mastery of real estate math is now proven.
              </p>
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            <Button 
              onClick={() => setShowAchievementPopup(false)} 
              className="w-full bg-[#22C55E] hover:bg-[#22C55E]/90"
              data-testid="button-close-achievement"
            >
              Awesome!
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Unified SM Chat for all help signals */}
      <SocraticDrawer
        ref={socraticDrawerRef}
        userId={userId || undefined}
        questionText={currentQuestion?.question}
        selectedAnswer={selectedAnswer !== null ? currentQuestion?.options[selectedAnswer] : undefined}
      />
    </div>
  );
}
