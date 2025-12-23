import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Sparkles, BookOpen, Brain, Zap, ChevronRight, Check } from "lucide-react";

export interface LearningStyleResults {
  learnerType: 'visual' | 'auditory' | 'kinesthetic';
  learnerHurdle: 'terms' | 'math' | 'timelines';
  learnerMethod: 'metaphors' | 'logic' | 'repetition';
}

interface Question {
  id: number;
  question: string;
  options: { value: string; label: string; description: string }[];
  icon: typeof BookOpen;
}

const QUIZ_QUESTIONS: Question[] = [
  {
    id: 1,
    question: "When learning something new, how do you prefer to absorb information?",
    icon: BookOpen,
    options: [
      { value: "visual", label: "Seeing a diagram", description: "Charts, graphs, and visual representations" },
      { value: "auditory", label: "Hearing an explanation", description: "Lectures, discussions, and verbal instructions" },
      { value: "kinesthetic", label: "Hands-on activity", description: "Practice problems and real-world application" },
    ],
  },
  {
    id: 2,
    question: "What's your biggest hurdle when studying for exams?",
    icon: Brain,
    options: [
      { value: "terms", label: "Remembering terms", description: "Definitions, vocabulary, and legal terminology" },
      { value: "math", label: "Understanding math", description: "Calculations, formulas, and numeric problems" },
      { value: "timelines", label: "Legal timelines", description: "Deadlines, periods, and sequential requirements" },
    ],
  },
  {
    id: 3,
    question: "How do you prefer concepts to be explained?",
    icon: Zap,
    options: [
      { value: "metaphors", label: "Metaphors and stories", description: "Relatable analogies that stick in memory" },
      { value: "logic", label: "Step-by-step logic", description: "Clear, sequential breakdown of concepts" },
      { value: "repetition", label: "Fast-paced repetition", description: "Quick drills and repeated practice" },
    ],
  },
];

interface LearningStyleQuizProps {
  onComplete: (results: LearningStyleResults) => void;
  isSubmitting?: boolean;
}

export function LearningStyleQuiz({ onComplete, isSubmitting }: LearningStyleQuizProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});

  const currentQuestion = QUIZ_QUESTIONS[currentStep];
  const isLastStep = currentStep === QUIZ_QUESTIONS.length - 1;
  const canProceed = answers[currentQuestion.id] !== undefined;

  const handleNext = () => {
    if (isLastStep && canProceed) {
      const results: LearningStyleResults = {
        learnerType: answers[1] as 'visual' | 'auditory' | 'kinesthetic',
        learnerHurdle: answers[2] as 'terms' | 'math' | 'timelines',
        learnerMethod: answers[3] as 'metaphors' | 'logic' | 'repetition',
      };
      onComplete(results);
    } else if (canProceed) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleSelect = (value: string) => {
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: value }));
  };

  const Icon = currentQuestion.icon;

  return (
    <div className="w-full max-w-lg mx-auto">
      <div className="text-center mb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#DB8B0D]/10 text-[#DB8B0D] text-sm font-medium mb-4">
          <Sparkles className="w-4 h-4" />
          Personalized Learning
        </div>
        <h2 className="text-2xl font-bold text-[#1E3A5F] dark:text-slate-100 mb-2">
          Learning Style Discovery
        </h2>
        <p className="text-muted-foreground text-sm">
          Help us tailor your study experience
        </p>
      </div>

      <div className="flex gap-1.5 mb-6">
        {QUIZ_QUESTIONS.map((_, idx) => (
          <div
            key={idx}
            className={`flex-1 h-1.5 rounded-full transition-colors ${
              idx < currentStep
                ? "bg-[#DB8B0D]"
                : idx === currentStep
                ? "bg-[#1E3A5F]"
                : "bg-muted"
            }`}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          <Card className="p-6 rounded-2xl border-[#1E3A5F]/10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#1E3A5F]/10 flex items-center justify-center">
                <Icon className="w-5 h-5 text-[#1E3A5F]" />
              </div>
              <span className="text-sm font-medium text-muted-foreground">
                Question {currentStep + 1} of {QUIZ_QUESTIONS.length}
              </span>
            </div>

            <h3 className="text-lg font-semibold text-[#1E3A5F] dark:text-slate-100 mb-5">
              {currentQuestion.question}
            </h3>

            <RadioGroup
              value={answers[currentQuestion.id] || ""}
              onValueChange={handleSelect}
              className="space-y-3"
            >
              {currentQuestion.options.map((option) => (
                <Label
                  key={option.value}
                  htmlFor={`option-${option.value}`}
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                    answers[currentQuestion.id] === option.value
                      ? "border-[#1E3A5F] bg-[#1E3A5F]/5"
                      : "border-border hover-elevate"
                  }`}
                  data-testid={`radio-option-${option.value}`}
                >
                  <RadioGroupItem
                    value={option.value}
                    id={`option-${option.value}`}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <div className="font-medium text-[#1E3A5F] dark:text-slate-100">
                      {option.label}
                    </div>
                    <div className="text-sm text-muted-foreground mt-0.5">
                      {option.description}
                    </div>
                  </div>
                  {answers[currentQuestion.id] === option.value && (
                    <Check className="w-5 h-5 text-[#1E3A5F] mt-1" />
                  )}
                </Label>
              ))}
            </RadioGroup>
          </Card>
        </motion.div>
      </AnimatePresence>

      <div className="mt-6 flex justify-end">
        <Button
          onClick={handleNext}
          disabled={!canProceed || isSubmitting}
          className="bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 rounded-xl px-6"
          data-testid="button-quiz-next"
        >
          {isSubmitting ? (
            "Saving..."
          ) : isLastStep ? (
            <>
              Complete Setup
              <Check className="w-4 h-4 ml-2" />
            </>
          ) : (
            <>
              Continue
              <ChevronRight className="w-4 h-4 ml-2" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
