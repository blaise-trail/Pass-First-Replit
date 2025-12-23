import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Search, Sparkles, RotateCcw, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import vocabData from "@/data/vocabData.json";

interface VocabTerm {
  id: string;
  term: string;
  category: string;
  definition: string;
  example: string;
}

interface LeitnerStatus {
  [termId: string]: "needsWork" | "mastered";
}

type StudyMode = "national" | "state";
type ViewMode = "all" | "priority";

export default function VocabularyVault() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [studyMode, setStudyMode] = useState<StudyMode>("national");
  const [viewMode, setViewMode] = useState<ViewMode>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [flippedCards, setFlippedCards] = useState<Set<string>>(new Set());
  const [leitnerStatus, setLeitnerStatus] = useState<LeitnerStatus>({});
  const [aiStories, setAiStories] = useState<{ [termId: string]: string }>({});
  const [loadingStory, setLoadingStory] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("passfirst_vocab_leitner");
    if (stored) {
      setLeitnerStatus(JSON.parse(stored));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("passfirst_vocab_leitner", JSON.stringify(leitnerStatus));
  }, [leitnerStatus]);

  const terms: VocabTerm[] = studyMode === "national" ? vocabData.national : vocabData.state;

  const filteredTerms = terms.filter(term => {
    const matchesSearch = searchQuery === "" || 
      term.term.toLowerCase().includes(searchQuery.toLowerCase()) ||
      term.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      term.definition.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (viewMode === "priority") {
      return matchesSearch && leitnerStatus[term.id] === "needsWork";
    }
    return matchesSearch;
  });

  const sortedTerms = [...filteredTerms].sort((a, b) => {
    const aStatus = leitnerStatus[a.id];
    const bStatus = leitnerStatus[b.id];
    if (aStatus === "needsWork" && bStatus !== "needsWork") return -1;
    if (bStatus === "needsWork" && aStatus !== "needsWork") return 1;
    return 0;
  });

  const toggleFlip = useCallback((termId: string) => {
    setFlippedCards(prev => {
      const next = new Set(prev);
      if (next.has(termId)) {
        next.delete(termId);
      } else {
        next.add(termId);
      }
      return next;
    });
  }, []);

  const markStatus = useCallback((termId: string, status: "needsWork" | "mastered") => {
    setLeitnerStatus(prev => ({ ...prev, [termId]: status }));
    toast({
      title: status === "mastered" ? "Marked as Mastered" : "Added to Priority",
      description: status === "mastered" 
        ? "Great job! This term is now in your mastered list."
        : "This term will appear at the top for review.",
    });
  }, [toast]);

  const storyMutation = useMutation({
    mutationFn: async (term: VocabTerm) => {
      const response = await apiRequest("POST", "/api/vocab-story", {
        term: term.term,
        definition: term.definition,
      });
      return response.json();
    },
    onSuccess: (data, variables) => {
      setAiStories(prev => ({ ...prev, [variables.id]: data.story }));
      setLoadingStory(null);
    },
    onError: () => {
      setLoadingStory(null);
      toast({
        title: "Error",
        description: "Could not generate story. Please try again.",
        variant: "destructive",
      });
    },
  });

  const generateStory = useCallback((term: VocabTerm) => {
    if (aiStories[term.id]) return;
    setLoadingStory(term.id);
    storyMutation.mutate(term);
  }, [aiStories, storyMutation]);

  const resetProgress = useCallback(() => {
    setLeitnerStatus({});
    localStorage.removeItem("passfirst_vocab_leitner");
    toast({
      title: "Progress Reset",
      description: "All vocabulary progress has been cleared.",
    });
  }, [toast]);

  const masteredCount = Object.values(leitnerStatus).filter(s => s === "mastered").length;
  const needsWorkCount = Object.values(leitnerStatus).filter(s => s === "needsWork").length;

  return (
    <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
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
          <Button
            variant="ghost"
            size="sm"
            onClick={resetProgress}
            className="text-muted-foreground"
            data-testid="button-reset-progress"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset Progress
          </Button>
        </div>

        <div className="text-center space-y-2">
          <h1 className="text-3xl font-display font-bold text-[#1E3A5F] dark:text-slate-100">
            <BookOpen className="inline-block w-8 h-8 mr-2 text-accent" />
            Vocabulary Vault
          </h1>
          <p className="text-muted-foreground">Master real estate terms with AI-powered stories</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <div className="flex bg-secondary rounded-lg p-1" data-testid="toggle-study-mode">
            <Button
              variant={studyMode === "national" ? "default" : "ghost"}
              size="sm"
              onClick={() => setStudyMode("national")}
              data-testid="button-national"
            >
              National
            </Button>
            <Button
              variant={studyMode === "state" ? "default" : "ghost"}
              size="sm"
              onClick={() => setStudyMode("state")}
              data-testid="button-state"
            >
              Texas
            </Button>
          </div>

          <div className="flex bg-secondary rounded-lg p-1" data-testid="toggle-view-mode">
            <Button
              variant={viewMode === "all" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("all")}
              data-testid="button-view-all"
            >
              All Terms
            </Button>
            <Button
              variant={viewMode === "priority" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("priority")}
              data-testid="button-view-priority"
            >
              Priority ({needsWorkCount})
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
            Needs Work: {needsWorkCount}
          </span>
        </div>

        <div className="relative max-w-md mx-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search terms..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {sortedTerms.map((term) => (
              <motion.div
                key={term.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="perspective-1000"
              >
                <div
                  className={`relative w-full h-64 cursor-pointer transform-style-preserve-3d transition-transform duration-500 ${
                    flippedCards.has(term.id) ? "rotate-y-180" : ""
                  }`}
                  onClick={() => toggleFlip(term.id)}
                  data-testid={`card-vocab-${term.id}`}
                >
                  <Card
                    className={`absolute inset-0 backface-hidden p-6 flex flex-col justify-between ${
                      leitnerStatus[term.id] === "needsWork" 
                        ? "border-destructive/50 bg-destructive/5" 
                        : leitnerStatus[term.id] === "mastered"
                        ? "border-[#22C55E]/50 bg-[#22C55E]/5"
                        : ""
                    }`}
                  >
                    <div className="space-y-3">
                      <Badge variant="secondary" className="text-xs">
                        {term.category}
                      </Badge>
                      <h3 className="text-xl font-display font-bold text-[#1E3A5F] dark:text-slate-100">
                        {term.term}
                      </h3>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Tap to flip
                    </p>
                  </Card>

                  <Card
                    className={`absolute inset-0 backface-hidden rotate-y-180 p-4 flex flex-col overflow-hidden ${
                      leitnerStatus[term.id] === "needsWork" 
                        ? "border-destructive/50 bg-destructive/5" 
                        : leitnerStatus[term.id] === "mastered"
                        ? "border-[#22C55E]/50 bg-[#22C55E]/5"
                        : ""
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex-1 overflow-y-auto space-y-3">
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Definition</p>
                        <p className="text-sm">{term.definition}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Example</p>
                        <p className="text-sm text-muted-foreground italic">{term.example}</p>
                      </div>

                      {aiStories[term.id] && (
                        <div className="bg-accent/10 rounded-lg p-3 border border-accent/30">
                          <p className="text-xs font-semibold text-accent uppercase mb-1 flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> AI Story
                          </p>
                          <p className="text-sm">{aiStories[term.id]}</p>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 pt-3 border-t mt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => generateStory(term)}
                        disabled={loadingStory === term.id || !!aiStories[term.id]}
                        className="w-full"
                        data-testid={`button-ai-story-${term.id}`}
                      >
                        <Sparkles className="w-4 h-4 mr-2" />
                        {loadingStory === term.id ? "Generating..." : aiStories[term.id] ? "Story Generated" : "AI Story"}
                      </Button>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => markStatus(term.id, "needsWork")}
                          className="flex-1 border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                          data-testid={`button-needs-work-${term.id}`}
                        >
                          Needs Work
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => markStatus(term.id, "mastered")}
                          className="flex-1 border-[#22C55E] text-[#22C55E] hover:bg-[#22C55E] hover:text-white"
                          data-testid={`button-mastered-${term.id}`}
                        >
                          Mastered
                        </Button>
                      </div>
                    </div>
                  </Card>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {sortedTerms.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            {viewMode === "priority" 
              ? "No terms marked as 'Needs Work'. Great job!"
              : "No terms match your search."}
          </div>
        )}
      </div>
    </div>
  );
}
