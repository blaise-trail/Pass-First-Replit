import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, RotateCcw, BookOpen, AlertCircle, ListChecks, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import vocabData from "@/data/vocabData.json";

interface VocabTerm {
  id: string;
  term: string;
  category: string;
  definition: string;
  story: string;
}

interface LeitnerStatus {
  [termId: string]: "needsWork" | "mastered";
}

type StudyMode = "weak" | "full" | "mastery";
type ContentMode = "national" | "state";

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function VocabularyVault() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [contentMode, setContentMode] = useState<ContentMode>("national");
  const [studyMode, setStudyMode] = useState<StudyMode | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [leitnerStatus, setLeitnerStatus] = useState<LeitnerStatus>({});
  const [sessionCards, setSessionCards] = useState<VocabTerm[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem("passfirst_vocab_leitner");
    if (stored) {
      setLeitnerStatus(JSON.parse(stored));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("passfirst_vocab_leitner", JSON.stringify(leitnerStatus));
  }, [leitnerStatus]);

  const allTerms: VocabTerm[] = contentMode === "national" 
    ? (vocabData.national as VocabTerm[]) 
    : (vocabData.state as VocabTerm[]);

  const weakCount = useMemo(() => 
    allTerms.filter(t => leitnerStatus[t.id] === "needsWork").length,
    [allTerms, leitnerStatus]
  );
  
  const masteredCount = useMemo(() => 
    allTerms.filter(t => leitnerStatus[t.id] === "mastered").length,
    [allTerms, leitnerStatus]
  );

  const startSession = useCallback((mode: StudyMode) => {
    let cards: VocabTerm[] = [];
    
    if (mode === "weak") {
      cards = allTerms.filter(t => leitnerStatus[t.id] === "needsWork");
    } else if (mode === "mastery") {
      cards = allTerms.filter(t => leitnerStatus[t.id] === "mastered");
    } else {
      cards = [...allTerms];
    }
    
    if (cards.length === 0) {
      toast({
        title: "No cards available",
        description: mode === "weak" 
          ? "You haven't marked any cards as 'Needs Work' yet."
          : mode === "mastery"
          ? "You haven't mastered any cards yet."
          : "No cards available.",
        variant: "destructive",
      });
      return;
    }
    
    setSessionCards(shuffleArray(cards));
    setCurrentIndex(0);
    setIsFlipped(false);
    setStudyMode(mode);
  }, [allTerms, leitnerStatus, toast]);

  const flipCard = useCallback(() => {
    setIsFlipped(true);
  }, []);

  const markAndAdvance = useCallback((status: "needsWork" | "mastered") => {
    const currentCard = sessionCards[currentIndex];
    if (currentCard) {
      setLeitnerStatus(prev => ({ ...prev, [currentCard.id]: status }));
    }
    
    if (currentIndex < sessionCards.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setIsFlipped(false);
    } else {
      toast({
        title: "Session Complete",
        description: `You reviewed ${sessionCards.length} cards.`,
      });
      setStudyMode(null);
      setSessionCards([]);
      setCurrentIndex(0);
    }
  }, [currentIndex, sessionCards, toast]);

  const exitSession = useCallback(() => {
    setStudyMode(null);
    setSessionCards([]);
    setCurrentIndex(0);
    setIsFlipped(false);
  }, []);

  const resetProgress = useCallback(() => {
    setLeitnerStatus({});
    localStorage.removeItem("passfirst_vocab_leitner");
    toast({
      title: "Progress Reset",
      description: "All vocabulary progress has been cleared.",
    });
  }, [toast]);

  const currentCard = sessionCards[currentIndex];

  if (studyMode && currentCard) {
    return (
      <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-4">
          <Button 
            variant="ghost" 
            onClick={exitSession}
            className="flex items-center gap-2"
            data-testid="button-exit-session"
          >
            <ArrowLeft className="w-4 h-4" />
            Exit
          </Button>
          <span className="text-sm font-medium text-muted-foreground" data-testid="text-progress">
            Card {currentIndex + 1} of {sessionCards.length}
          </span>
        </div>

        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-md perspective-1000">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentCard.id + currentIndex}
                initial={{ opacity: 0, x: 100 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -100 }}
                transition={{ duration: 0.3 }}
                className="w-full"
              >
                <div
                  className={`relative w-full aspect-[3/4] cursor-pointer transform-style-preserve-3d transition-transform duration-500 ${
                    isFlipped ? "rotate-y-180" : ""
                  }`}
                  onClick={!isFlipped ? flipCard : undefined}
                  data-testid={`card-vocab-${currentCard.id}`}
                >
                  <Card
                    className="absolute inset-0 backface-hidden p-6 flex flex-col items-center justify-center text-center"
                  >
                    <Badge variant="secondary" className="mb-4 text-xs">
                      {currentCard.category}
                    </Badge>
                    <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#1E3A5F] dark:text-slate-100 mb-8">
                      {currentCard.term}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Tap to flip
                    </p>
                  </Card>

                  <Card
                    className="absolute inset-0 backface-hidden rotate-y-180 p-6 flex flex-col overflow-hidden"
                  >
                    <div className="flex-1 overflow-y-auto space-y-4">
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Definition</p>
                        <p className="text-sm leading-relaxed">{currentCard.definition}</p>
                      </div>
                      
                      <div className="bg-accent/10 rounded-lg p-4 border border-accent/30">
                        <p className="text-xs font-semibold text-accent uppercase mb-2">PassFirst Story</p>
                        <p className="text-sm leading-relaxed">{currentCard.story}</p>
                      </div>
                    </div>

                    <div className="flex gap-3 pt-4 border-t mt-4">
                      <Button
                        variant="outline"
                        onClick={() => markAndAdvance("needsWork")}
                        className="flex-1 border-destructive text-destructive"
                        data-testid="button-needs-work"
                      >
                        Needs Work
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => markAndAdvance("mastered")}
                        className="flex-1 border-[#22C55E] text-[#22C55E]"
                        data-testid="button-mastered"
                      >
                        Mastered
                      </Button>
                    </div>
                  </Card>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 lg:p-8">
      <div className="max-w-xl mx-auto space-y-8">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Button 
            variant="ghost" 
            onClick={() => setLocation("/dashboard")}
            className="flex items-center gap-2"
            data-testid="button-back-to-dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={resetProgress}
            className="text-muted-foreground"
            data-testid="button-reset-progress"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset
          </Button>
        </div>

        <div className="text-center space-y-2">
          <h1 className="text-3xl font-display font-bold text-[#1E3A5F] dark:text-slate-100">
            <BookOpen className="inline-block w-8 h-8 mr-2 text-accent" />
            Vocabulary Vault
          </h1>
          <p className="text-muted-foreground">Choose your study mode to begin</p>
        </div>

        <div className="flex justify-center">
          <div className="flex bg-secondary rounded-lg p-1" data-testid="toggle-content-mode">
            <Button
              variant={contentMode === "national" ? "default" : "ghost"}
              size="sm"
              onClick={() => setContentMode("national")}
              data-testid="button-national"
            >
              National
            </Button>
            <Button
              variant={contentMode === "state" ? "default" : "ghost"}
              size="sm"
              onClick={() => setContentMode("state")}
              data-testid="button-state"
            >
              Texas
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-[#22C55E]"></span>
            Mastered: {masteredCount}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full bg-destructive"></span>
            Needs Work: {weakCount}
          </span>
        </div>

        <div className="space-y-3">
          <Card 
            className="p-5 hover-elevate cursor-pointer"
            onClick={() => startSession("weak")}
            data-testid="button-study-weak"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-destructive/10 flex items-center justify-center shrink-0">
                <AlertCircle className="w-6 h-6 text-destructive" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-[#1E3A5F] dark:text-slate-100">Master Weak Areas</h3>
                <p className="text-sm text-muted-foreground">Focus on cards marked "Needs Work" ({weakCount} cards)</p>
              </div>
            </div>
          </Card>

          <Card 
            className="p-5 hover-elevate cursor-pointer"
            onClick={() => startSession("full")}
            data-testid="button-study-full"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                <ListChecks className="w-6 h-6 text-accent" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-[#1E3A5F] dark:text-slate-100">Full Rundown</h3>
                <p className="text-sm text-muted-foreground">Review all vocabulary cards ({allTerms.length} cards)</p>
              </div>
            </div>
          </Card>

          <Card 
            className="p-5 hover-elevate cursor-pointer"
            onClick={() => startSession("mastery")}
            data-testid="button-study-mastery"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-[#22C55E]/10 flex items-center justify-center shrink-0">
                <Trophy className="w-6 h-6 text-[#22C55E]" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-[#1E3A5F] dark:text-slate-100">Mastery Lap</h3>
                <p className="text-sm text-muted-foreground">Quick review of mastered terms ({masteredCount} cards)</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
