import { useEffect, useState } from "react";
import { useLocation, useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useUser } from "@/hooks/use-users";
import { ArrowLeft, CheckCircle, XCircle, Trophy, Award, Target } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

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
  const [challengeResult, setChallengeResult] = useState<{
    score: number;
    passed: boolean;
    badgeEarned: boolean;
    correctCount: number;
    totalQuestions: number;
    message: string;
    results: { questionId: number; correct: boolean }[];
  } | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("passfirst_user");
    if (!stored) {
      setLocation("/onboarding");
    } else {
      setUsername(stored);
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

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9F9F9]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-[#121417] border-t-[#00D084] rounded-full animate-spin" />
          <p className="text-gray-500 font-display text-lg">Loading challenge questions...</p>
        </div>
      </div>
    );
  }

  if (error || !challengeData || challengeData.questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9F9F9]">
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
    setSelectedAnswer(key);
    setAnswers({ ...answers, [question.id]: key });
  };

  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex(currentIndex + 1);
      setSelectedAnswer(answers[questions[currentIndex + 1]?.id] || null);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setSelectedAnswer(answers[questions[currentIndex - 1]?.id] || null);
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

  if (showResults && challengeResult) {
    return (
      <div className="min-h-screen bg-[#F9F9F9] text-[#121417] p-4 sm:p-6 lg:p-8">
        <div className="max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bento-card p-8 text-center"
          >
            {challengeResult.badgeEarned ? (
              <>
                <div className="w-24 h-24 bg-[#00D084]/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Trophy className="w-12 h-12 text-[#00D084]" />
                </div>
                <h1 className="text-3xl font-display font-bold mb-4 text-[#00D084]">
                  Mastery Badge Earned!
                </h1>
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
            <p className="text-gray-500 mb-6">
              {challengeResult.correctCount} of {challengeResult.totalQuestions} correct
            </p>

            <p className="text-lg mb-8">{challengeResult.message}</p>

            <div className="flex gap-4 justify-center">
              <Button 
                variant="outline" 
                onClick={() => setLocation("/dashboard")}
                data-testid="button-back-dashboard"
              >
                Back to Dashboard
              </Button>
              {!challengeResult.badgeEarned && (
                <Button 
                  variant="default"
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
    <div className="min-h-screen bg-[#F9F9F9] text-[#121417] p-4 sm:p-6 lg:p-8">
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
            <Award className="w-5 h-5 text-[#00D084]" />
            <span className="text-sm font-bold uppercase text-[#00D084]">Mastery Challenge</span>
          </div>
        </div>

        <div className="bento-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold font-display">Section {section}</span>
            <span className="text-sm text-gray-500">
              Question {currentIndex + 1} of {totalQuestions}
            </span>
          </div>
          <div className="mt-2 flex gap-1">
            {questions.map((_, idx) => (
              <div 
                key={idx}
                className={`h-2 flex-1 rounded-full transition-colors ${
                  answers[questions[idx]?.id] 
                    ? 'bg-[#00D084]' 
                    : idx === currentIndex 
                      ? 'bg-[#121417]' 
                      : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
        </div>

        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bento-card p-8"
        >
          <div className="mb-4">
            <span className="text-xs font-bold uppercase text-red-500 bg-red-50 px-3 py-1 rounded-full">
              Hard
            </span>
          </div>

          <h2 className="text-xl font-display font-bold mb-8 leading-relaxed">
            {question?.questionText}
          </h2>

          <div className="space-y-3 mb-8">
            {answerOptions.map(({ key, label, text }) => (
              <motion.button
                key={key}
                onClick={() => handleSelectAnswer(key)}
                whileHover={{ scale: 1.01 }}
                className={`
                  w-full p-4 rounded-xl border-2 text-left transition-all
                  ${selectedAnswer === key
                    ? 'border-[#121417] bg-[#121417]/5'
                    : 'border-gray-200 hover:border-gray-300'
                  }
                `}
                data-testid={`button-option-${label}`}
              >
                <div className="flex items-start gap-4">
                  <div className={`
                    flex-shrink-0 w-8 h-8 rounded-lg border-2 flex items-center justify-center font-bold
                    ${selectedAnswer === key ? 'bg-[#121417] text-white border-[#121417]' : 'bg-white border-gray-200'}
                  `}>
                    {label}
                  </div>
                  <span className="flex-1 text-base">{text}</span>
                </div>
              </motion.button>
            ))}
          </div>

          <div className="flex gap-4">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              className="flex-1 rounded-xl"
            >
              Previous
            </Button>
            {isLastQuestion ? (
              <Button
                variant="default"
                onClick={handleSubmitChallenge}
                disabled={Object.keys(answers).length < totalQuestions || submitChallenge.isPending}
                className="flex-1 rounded-xl bg-[#00D084] hover:bg-[#00D084]/90"
                data-testid="button-submit-challenge"
              >
                {submitChallenge.isPending ? "Submitting..." : "Submit Challenge"}
              </Button>
            ) : (
              <Button
                variant="default"
                onClick={handleNext}
                disabled={!selectedAnswer}
                className="flex-1 rounded-xl"
                data-testid="button-next-question"
              >
                Next
              </Button>
            )}
          </div>
        </motion.div>

        <div className="text-center text-sm text-gray-500">
          Answer all {totalQuestions} questions to submit. You need 80% to earn the badge.
        </div>
      </div>
    </div>
  );
}
