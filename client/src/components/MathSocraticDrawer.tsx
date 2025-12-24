import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerTrigger,
  DrawerClose,
} from "@/components/ui/drawer";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Loader2, HelpCircle, Calculator, BookOpen, Scale, Building2 } from "lucide-react";
import tChartSvg from "@/assets/t-chart.svg";
import acreageLogicSvg from "@/assets/acreage-logic.svg";
import texasShieldSvg from "@/assets/texas-shield.svg";
import trecHierarchySvg from "@/assets/trec-hierarchy.svg";
import { MathReferenceModal } from "@/components/MathReferenceModal";

interface MathSprintQuestion {
  id: string;
  category: string;
  question: string;
  options: string[];
  correctIndex: number;
  handbookPage: number;
  explanation: string;
}

interface MathSocraticDrawerProps {
  question: MathSprintQuestion;
  selectedAnswer: number;
  recentWrongAnswers?: string[];
  learnerStyle?: 'analytical' | 'narrative';
  trigger?: React.ReactNode;
}

type SignalType = 'math' | 'legal' | 'keyword' | 'acreage' | 'hierarchy';

const SIGNAL_CONFIG: Record<SignalType, { 
  label: string; 
  icon: typeof Calculator;
  color: string;
  svg: string;
}> = {
  math: { 
    label: 'Math Signal', 
    icon: Calculator,
    color: 'bg-blue-500/10 text-blue-600 border-blue-200',
    svg: tChartSvg,
  },
  acreage: { 
    label: 'Acreage Signal', 
    icon: Building2,
    color: 'bg-green-500/10 text-green-600 border-green-200',
    svg: acreageLogicSvg,
  },
  legal: { 
    label: 'Legal Signal', 
    icon: Scale,
    color: 'bg-purple-500/10 text-purple-600 border-purple-200',
    svg: texasShieldSvg,
  },
  hierarchy: { 
    label: 'TREC Signal', 
    icon: Building2,
    color: 'bg-amber-500/10 text-amber-600 border-amber-200',
    svg: trecHierarchySvg,
  },
  keyword: { 
    label: 'Definition Signal', 
    icon: BookOpen,
    color: 'bg-gray-500/10 text-gray-600 border-gray-200',
    svg: tChartSvg,
  },
};

const PAGE_TITLES: Record<number, string> = {
  1: "The Foundations",
  2: "Keywords & Measures",
  3: "The Maggie Method",
};

export function MathSocraticDrawer({
  question,
  selectedAnswer,
  recentWrongAnswers = [],
  learnerStyle = 'narrative',
  trigger,
}: MathSocraticDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<string | null>(null);
  const [signal, setSignal] = useState<SignalType>('math');
  const [anchoringBiasNudge, setAnchoringBiasNudge] = useState<string | null>(null);

  // Reset state when question or selected answer changes
  useEffect(() => {
    setResponse(null);
    setSignal('math');
    setAnchoringBiasNudge(null);
    setIsLoading(false);
  }, [question.id, selectedAnswer]);

  const handleOpen = async (open: boolean) => {
    setIsOpen(open);
    
    if (open && !response) {
      setIsLoading(true);
      
      try {
        const optionsObject: Record<string, string> = {};
        question.options.forEach((opt, idx) => {
          optionsObject[String.fromCharCode(97 + idx)] = opt;
        });
        
        const userAnswerLetter = String.fromCharCode(97 + selectedAnswer);
        
        const res = await fetch('/api/socratic/orchestrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            questionData: {
              question: question.question,
              options: optionsObject,
              correctIndex: question.correctIndex,
              explanation: question.explanation,
              category: question.category,
            },
            userSelectedAnswer: userAnswerLetter,
            learnerStyle: learnerStyle,
            recentMathAnswers: recentWrongAnswers,
          }),
        });
        
        if (!res.ok) {
          throw new Error('Failed to fetch help');
        }
        
        const result = await res.json() as {
          response: string;
          signal: SignalType;
          visualAnchor: string | null;
          metaphorStyle: string;
          anchoringBiasNudge?: string | null;
        };
        
        setResponse(result.response);
        setSignal(result.signal);
        setAnchoringBiasNudge(result.anchoringBiasNudge || null);
      } catch (error) {
        console.error('Error getting help:', error);
        setResponse("Let's think about this step by step. What principle were you applying when you chose that answer?");
      } finally {
        setIsLoading(false);
      }
    }
  };

  const config = SIGNAL_CONFIG[signal];
  const IconComponent = config.icon;

  return (
    <Drawer open={isOpen} onOpenChange={handleOpen}>
      <DrawerTrigger asChild>
        {trigger || (
          <Button variant="outline" className="gap-2" data-testid="button-math-help">
            <HelpCircle className="w-4 h-4" />
            Need Help?
          </Button>
        )}
      </DrawerTrigger>
      <DrawerContent className="max-h-[85vh] min-h-[50vh] flex flex-col">
        <div className="mx-auto w-full max-w-2xl px-4 flex-shrink-0">
          <DrawerHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <DrawerTitle className="flex items-center gap-2 text-[#1E3A5F] dark:text-[#4A90D9]">
                <Calculator className="w-5 h-5" />
                Math Mentor
              </DrawerTitle>
              {response && (
                <Badge variant="outline" className={`gap-1 ${config.color}`}>
                  <IconComponent className="w-3 h-3" />
                  {config.label}
                </Badge>
              )}
            </div>
          </DrawerHeader>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <div className="mx-auto w-full max-w-2xl space-y-4 pb-4">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-4">
                <Loader2 className="w-10 h-10 animate-spin text-[#DB8B0D]" />
                <p className="text-sm text-muted-foreground">Analyzing your approach...</p>
              </div>
            ) : response ? (
              <>

                <Card className="p-4 bg-muted/30">
                  <img 
                    src={config.svg} 
                    alt={`${config.label} Visual Aid`}
                    className="w-full max-w-md mx-auto"
                    data-testid="img-math-visual-anchor"
                  />
                </Card>

                {anchoringBiasNudge && (
                  <Card className="p-4 bg-amber-500/10 border-amber-300 dark:border-amber-600">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-amber-500/20 rounded-lg flex-shrink-0">
                        <Calculator className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-amber-700 dark:text-amber-300 mb-1">
                          Pattern Detected
                        </p>
                        <p className="text-sm text-amber-600 dark:text-amber-400" data-testid="text-bias-nudge">
                          {anchoringBiasNudge}
                        </p>
                      </div>
                    </div>
                  </Card>
                )}

                <Card className="p-6 bg-[#1E3A5F]/5 border-[#1E3A5F]/20 dark:bg-[#4A90D9]/10 dark:border-[#4A90D9]/20">
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    {response.split('\n').map((paragraph, idx) => (
                      <p key={idx} className="mb-3 last:mb-0 text-foreground leading-relaxed">
                        {paragraph.split(/\*([^*]+)\*/g).map((part, i) => 
                          i % 2 === 1 ? <strong key={i} className="text-[#DB8B0D]">{part}</strong> : part
                        )}
                      </p>
                    ))}
                  </div>
                </Card>

                <div className="flex justify-center pt-2">
                  <MathReferenceModal
                    initialPage={question.handbookPage - 1}
                    trigger={
                      <Button variant="ghost" className="gap-2 text-muted-foreground" data-testid="button-open-handbook">
                        <BookOpen className="w-4 h-4" />
                        Go Deeper: {PAGE_TITLES[question.handbookPage]}
                      </Button>
                    }
                  />
                </div>

                <p className="text-xs text-center text-muted-foreground pb-4">
                  Study the visual, think through the hint, then try again!
                </p>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex-shrink-0 px-4 py-4 border-t bg-background">
          <div className="mx-auto w-full max-w-2xl flex justify-center">
            <DrawerClose asChild>
              <Button variant="default" data-testid="button-close-help">
                {isLoading ? "Cancel" : "Got It"}
              </Button>
            </DrawerClose>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
