import { useEffect, useState, useMemo, useRef } from "react";
import { useLocation, useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useUser } from "@/hooks/use-users";
import { ArrowLeft, CheckCircle, XCircle, Trophy, Award, Target, Dumbbell, Zap, HelpCircle, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import confetti from "canvas-confetti";
import { SocraticDrawer, type SocraticDrawerHandle } from "@/components/SocraticDrawer";

// Fisher-Yates shuffle for randomizing answer positions
function shuffleArray<T>(array: T[], seed: number): T[] {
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

const SECTION_TITLES: Record<string, string> = {
  "I": "National I: Real Property Characteristics & Legal Descriptions",
  "II": "National II: Forms of Ownership & Transfer of Title",
  "III": "National III: Property Value & Appraisal",
  "IV": "National IV: Real Estate Contracts & Agency",
  "V": "National V: Real Estate Practice",
  "VI": "National VI: Property Disclosures & Environmental Issues",
  "VII": "National VII: Financing & Settlement",
  "VIII": "National VIII: Real Estate Math Calculations",
  "TX-I": "Texas I: Commission Duties & Powers",
  "TX-II": "Texas II: Licensing Requirements",
  "TX-III": "Texas III: Enforcing the License Act",
  "TX-IV": "Texas IV: Agency Relationships",
  "TX-V": "Texas V: Contract Forms & Addenda",
  "TX-VI": "Texas VI: Special Topics",
  "TX-VII": "Texas VII: Broker Responsibilities",
};

type ChallengeQuestion = {
  id: number;
  questionText: string;
  options: { a: string; b: string; c: string; d: string };
  difficulty: string;
  subsection: string | null;
};

type ChallengeData = {
  section: string;
  questionCount: number;
  questions: ChallengeQuestion[];
};

export default function Challenge() {
  const [username, setUsername] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const params = useParams<{ section: string }>();
  const section = params.section || "I";
  const { toast } = useToast();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [correctAnswer, setCorrectAnswer] = useState<string | null>(null);
  const [isLoadingHelp, setIsLoadingHelp] = useState(false);
  const [learnerStyle, setLearnerStyle] = useState<'analytical' | 'narrative'>('narrative');
  const [correctAnswersCount, setCorrectAnswersCount] = useState(0);
  
  const socraticDrawerRef = useRef<SocraticDrawerHandle>(null);
  
  // Session seed for true randomization - generated once per session
  const [sessionSeed] = useState(() => generateSessionSeed());
  const [challengeResult, setChallengeResult] = useState<{
    score: number;
    passed: boolean;
    badgeEarned: boolean;
    correctCount: number;
    totalQuestions: number;
    newlyMasteredCount: number; // Questions that achieved True Mastery (2nd consecutive correct)
    message: string;
    results: { questionId: number; correct: boolean; becameMastered: boolean }[];
  } | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("passfirst_user");
    if (!stored) {
      setLocation("/onboarding");
    } else {
      try {
        const userData = JSON.parse(stored);
        setUsername(userData.username || stored);
        // Load learner style preference
        if (userData.learnerMethod === 'logic') {
          setLearnerStyle('analytical');
        } else {
          setLearnerStyle('narrative');
        }
      } catch {
        setUsername(stored);
      }
    }
  }, [setLocation]);

  const { data: user } = useUser(username || "");

  const { data: challengeData, isLoading, error, refetch } = useQuery<ChallengeData>({
    queryKey: ["/api/mastery/challenge", section, user?.id],
    queryFn: async () => {
      const response = await fetch(`/api/mastery/challenge/${section}?userId=${user?.id}`);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to load challenge");
      }
      return response.json();
    },
    enabled: !!username && !!user?.id,
  });

  const submitChallenge = useMutation({
    mutationFn: async (data: { 
      userId: number; 
      section: string; 
      questionIds: number[]; 
      answers: Record<number, string>;
    }) => {
      const response = await fetch("/api/mastery/challenge/submit", {
        method: "POST",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      });
      return response.json();
    },
    onSuccess: (data) => {
      setChallengeResult(data);
      setShowResults(true);
      // Invalidate all mastery-related caches with proper keys
      if (user) {
        queryClient.invalidateQueries({ queryKey: ["/api/mastery"] });
        queryClient.invalidateQueries({ queryKey: ["/api/mastery/badges", user.id] });
        queryClient.invalidateQueries({ queryKey: ["/api/mastery/all", user.id] });
        queryClient.invalidateQueries({ queryKey: ["/api/mastery/challenge", section, user.id] });
      }
      
      if (data.badgeEarned) {
        // Trigger Victory Confetti animation
        const duration = 3000;
        const animationEnd = Date.now() + duration;
        const colors = ['#DB8B0D', '#1E3A5F', '#FFD700'];
        
        const frame = () => {
          confetti({
            particleCount: 3,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors: colors
          });
          confetti({
            particleCount: 3,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors: colors
          });
          
          if (Date.now() < animationEnd) {
            requestAnimationFrame(frame);
          }
        };
        frame();
        
        toast({
          title: "Mastery Badge Earned!",
          description: `Congratulations! You've mastered Section ${section}!`,
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Challenge Error",
        description: error.message || "Failed to submit challenge. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Derive values before any early returns (React hooks rule)
  const questions = challengeData?.questions || [];
  const question = questions[currentIndex];
  const totalQuestions = questions.length;
  const isLastQuestion = currentIndex === totalQuestions - 1;

  // Shuffle answer options using session seed + question ID for true randomization
  // Must be called before any early returns to maintain hook order
  const answerOptions = useMemo(() => {
    if (!question?.options) return [];
    const baseOptions = [
      { key: 'a', label: 'A', text: question.options.a || '' },
      { key: 'b', label: 'B', text: question.options.b || '' },
      { key: 'c', label: 'C', text: question.options.c || '' },
      { key: 'd', label: 'D', text: question.options.d || '' },
    ];
    // Use session seed + question ID for different shuffle each session
    const shuffled = shuffleArray(baseOptions, question.id + sessionSeed);
    // Reassign labels A, B, C, D to shuffled positions
    return shuffled.map((opt, idx) => ({
      ...opt,
      label: String.fromCharCode(65 + idx), // A, B, C, D
    }));
  }, [question?.options, question?.id, sessionSeed]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-primary border-t-accent rounded-full animate-spin" />
          <p className="text-muted-foreground font-display text-lg">Loading challenge questions...</p>
        </div>
      </div>
    );
  }

  if (error || !challengeData || challengeData.questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="p-8 text-center max-w-md">
          <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-display font-bold mb-4">No Challenge Available</h2>
          <p className="text-gray-500 mb-6">
            There are no hard difficulty questions available for Section {section} yet. 
            Practice more to unlock the challenge!
          </p>
          <Button onClick={() => setLocation("/dashboard")} variant="default">
            Return to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  const handleSelectAnswer = (key: string) => {
    if (showFeedback) return; // Block selection after feedback is shown
    setSelectedAnswer(key);
    setAnswers({ ...answers, [question.id]: key });
  };

  const handleCheckAnswer = async () => {
    if (!selectedAnswer || !question) return;
    
    // Fetch the correct answer from the API
    const response = await fetch(`/api/questions/${question.id}`);
    const fullQuestion = await response.json();
    const correct = selectedAnswer.toLowerCase() === fullQuestion.correctAnswer.toLowerCase();
    
    setCorrectAnswer(fullQuestion.correctAnswer.toLowerCase());
    setIsCorrect(correct);
    setShowFeedback(true);
    
    if (correct) {
      setCorrectAnswersCount(prev => prev + 1);
      // Trigger confetti celebration
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  };

  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex(currentIndex + 1);
      setSelectedAnswer(answers[questions[currentIndex + 1]?.id] || null);
      setShowFeedback(false);
      setIsCorrect(false);
      setCorrectAnswer(null);
    } else {
      // Last question - submit challenge
      handleSubmitChallenge();
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setSelectedAnswer(answers[questions[currentIndex - 1]?.id] || null);
      setShowFeedback(false);
      setIsCorrect(false);
      setCorrectAnswer(null);
    }
  };

  const handleSubmitChallenge = () => {
    if (!user) return;
    
    const questionIds = questions.map(q => q.id);
    submitChallenge.mutate({
      userId: user.id,
      section,
      questionIds,
      answers,
    });
  };
  
  // KISS: Unified "Need Help?" handler - calls orchestration API then opens SM Chat
  const handleNeedHelp = async () => {
    if (!question || !selectedAnswer) return;
    
    setIsLoadingHelp(true);
    
    try {
      const res = await fetch('/api/socratic/orchestrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionData: {
            question: question.questionText,
            options: question.options,
            correctIndex: correctAnswer ? ['a', 'b', 'c', 'd'].indexOf(correctAnswer) : 0,
            explanation: '',
            category: section,
          },
          userSelectedAnswer: selectedAnswer,
          displayedLabel: selectedAnswer.toUpperCase(),
          learnerStyle: learnerStyle,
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

  if (showResults && challengeResult) {
    return (
      <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 lg:p-8">
        <div className="max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bento-card p-8 text-center"
          >
            {challengeResult.badgeEarned ? (
              <>
                <motion.div 
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.2 }}
                  className="w-28 h-28 bg-primary rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-accent shadow-lg"
                >
                  <Trophy className="w-14 h-14 text-accent" />
                </motion.div>
                <motion.h1 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="text-3xl font-display font-bold mb-4 text-primary"
                >
                  Mastery Badge Earned!
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className="text-accent font-semibold text-lg mb-2"
                >
                  {SECTION_TITLES[section] || `Section ${section}`} - Mastered
                </motion.p>
              </>
            ) : (
              <>
                <div className="w-24 h-24 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Target className="w-12 h-12 text-amber-500" />
                </div>
                <h1 className="text-3xl font-display font-bold mb-4">
                  Keep Practicing!
                </h1>
              </>
            )}

            <div className="text-6xl font-display font-bold mb-2" data-testid="text-challenge-score">
              {challengeResult.score}%
            </div>
            <p className="text-gray-500 mb-4">
              {challengeResult.correctCount} of {challengeResult.totalQuestions} correct
            </p>
            
            {/* Session Summary: Questions that achieved True Mastery */}
            {challengeResult.newlyMasteredCount > 0 ? (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="flex items-center justify-center gap-2 mb-4 px-4 py-2 bg-[#28A745]/10 rounded-xl"
              >
                <CheckCircle className="w-5 h-5 text-[#28A745]" />
                <span className="font-semibold text-[#28A745]" data-testid="text-newly-mastered">
                  {challengeResult.newlyMasteredCount} question{challengeResult.newlyMasteredCount > 1 ? 's' : ''} moved to Mastered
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

            <p className="text-lg mb-8">{challengeResult.message}</p>

            {/* Math Sprint CTA for Section VIII with score < 70% */}
            {section === "VIII" && challengeResult.score < 70 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="mb-6"
              >
                <Card className="p-4 bg-[#22C55E]/10 border-[#22C55E]/30">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-[#22C55E]/20 flex items-center justify-center">
                        <Target className="w-6 h-6 text-[#22C55E]" />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-sm">Struggling with the math?</p>
                        <p className="text-xs text-muted-foreground">
                          Master all 50 math concepts with The Challenge!
                        </p>
                      </div>
                    </div>
                    <Button 
                      onClick={() => setLocation('/math-sprint?mode=full')}
                      className="gap-2 bg-[#22C55E] hover:bg-[#22C55E]/90"
                      data-testid="button-start-challenge"
                    >
                      <Zap className="w-4 h-4" />
                      Start The Challenge
                    </Button>
                  </div>
                </Card>
              </motion.div>
            )}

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
                data-testid="button-back-dashboard"
              >
                Continue
              </Button>
              {!challengeResult.badgeEarned && (
                <Button 
                  variant="outline"
                  onClick={() => {
                    setShowResults(false);
                    setChallengeResult(null);
                    setCurrentIndex(0);
                    setAnswers({});
                    setSelectedAnswer(null);
                    queryClient.invalidateQueries({ queryKey: ["/api/mastery/challenge", section, user?.id] });
                  }}
                  data-testid="button-retry-challenge"
                >
                  Try Again
                </Button>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 lg:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Button 
            variant="ghost" 
            onClick={() => setLocation("/dashboard")}
            className="flex items-center gap-2"
            data-testid="button-back-to-dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </Button>
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-accent" />
            <span className="text-sm font-bold uppercase text-accent">Mastery Challenge</span>
          </div>
        </div>

        {/* Sticky Challenge Header - z-[60] to stay above drawer overlay (z-50) */}
        <div 
          className="sticky top-0 z-[60] bg-background py-4 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
          data-testid="challenge-header"
        >
          <div className="bento-card p-4">
            <div className="flex items-center justify-between gap-4">
              <span className="text-lg font-sans font-bold tracking-tight text-[#1E3A5F] dark:text-slate-200" data-testid="text-section-name">
                {SECTION_TITLES[section] || `Section ${section}`}
              </span>
              <span className="text-sm font-sans font-bold text-[#1E3A5F] dark:text-slate-200 whitespace-nowrap tabular-nums">
                Question {currentIndex + 1} of {totalQuestions}
              </span>
            </div>
            <div className="mt-2 flex gap-1">
              {questions.map((_, idx) => (
                <div 
                  key={idx}
                  className={`h-2 flex-1 rounded-full transition-colors ${
                    answers[questions[idx]?.id] 
                      ? 'bg-accent' 
                      : idx === currentIndex 
                        ? 'bg-primary' 
                        : 'bg-muted'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bento-card p-8"
        >
          <div className="mb-4">
            <span className="text-xs font-bold uppercase text-[#1E3A5F] bg-slate-100 dark:bg-slate-800 dark:text-slate-200 px-3 py-1 rounded-full">
              Hard
            </span>
          </div>

          <h2 className="text-xl font-display font-bold mb-8 leading-relaxed">
            {question?.questionText}
          </h2>

          <div className="space-y-3 mb-8">
            {answerOptions.map(({ key, label, text }) => {
              const isSelected = selectedAnswer === key;
              const showCorrect = showFeedback && key === correctAnswer;
              const showWrong = showFeedback && isSelected && !isCorrect;
              
              return (
                <motion.button
                  key={key}
                  onClick={() => handleSelectAnswer(key)}
                  whileHover={!showFeedback ? { scale: 1.01 } : {}}
                  disabled={showFeedback}
                  className={`
                    w-full p-4 rounded-xl border-2 text-left transition-all
                    ${showCorrect
                      ? 'border-[#22C55E] bg-[#22C55E]/10'
                      : showWrong
                      ? 'border-destructive bg-destructive/10'
                      : isSelected
                      ? showFeedback 
                        ? 'border-border'
                        : 'border-primary bg-primary/5'
                      : 'border-border hover:border-muted-foreground/50'
                    }
                  `}
                  data-testid={`button-option-${label}`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`
                      flex-shrink-0 w-8 h-8 rounded-lg border-2 border-inherit flex items-center justify-center font-bold transition-colors
                      ${isSelected && !showFeedback 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-white dark:bg-background'}
                    `}>
                      {label}
                    </div>
                    <span className="flex-1 text-base">{text}</span>
                    {showCorrect && <CheckCircle className="w-5 h-5 text-[#22C55E] flex-shrink-0" />}
                    {showWrong && <XCircle className="w-5 h-5 text-destructive flex-shrink-0" />}
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Need Help? button - appears after wrong answer */}
          {showFeedback && !isCorrect && (
            <div className="mb-6 flex justify-center">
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

          <div className="flex gap-4">
            {!showFeedback ? (
              <Button
                variant="default"
                onClick={handleCheckAnswer}
                disabled={!selectedAnswer}
                className="flex-1 rounded-xl"
                data-testid="button-check-answer"
              >
                Check Answer
              </Button>
            ) : (
              <Button
                variant="default"
                onClick={handleNext}
                className="flex-1 rounded-xl"
                data-testid="button-next-question"
              >
                {isLastQuestion ? "See Results" : "Next Question"}
              </Button>
            )}
          </div>
        </motion.div>

        <div className="text-center text-sm text-gray-500">
          Score {correctAnswersCount} of {totalQuestions} to see your results. You need 80% to earn the badge.
        </div>
      </div>
      
      {/* Unified Socratic Mentor Chat */}
      <SocraticDrawer ref={socraticDrawerRef} />
    </div>
  );
}
