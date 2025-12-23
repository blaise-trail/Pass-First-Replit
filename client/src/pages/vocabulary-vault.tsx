import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Search, RotateCcw, BookOpen, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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

type StudyMode = "national" | "state";

export default function VocabularyVault() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [studyMode, setStudyMode] = useState<StudyMode>("national");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [leitnerStatus, setLeitnerStatus] = useState<LeitnerStatus>({});

  useEffect(() => {
    const stored = localStorage.getItem("passfirst_vocab_leitner");
    if (stored) {
      setLeitnerStatus(JSON.parse(stored));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("passfirst_vocab_leitner", JSON.stringify(leitnerStatus));
  }, [leitnerStatus]);

  const terms: VocabTerm[] = studyMode === "national" 
    ? (vocabData.national as VocabTerm[]) 
    : (vocabData.state as VocabTerm[]);

  const filteredTerms = terms.filter(term => {
    const matchesSearch = searchQuery === "" || 
      term.term.toLowerCase().includes(searchQuery.toLowerCase()) ||
      term.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      term.definition.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const toggleExpand = useCallback((termId: string) => {
    setExpandedId(prev => prev === termId ? null : termId);
  }, []);

  const markStatus = useCallback((termId: string, status: "needsWork" | "mastered", e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setLeitnerStatus(prev => ({ ...prev, [termId]: status }));
    toast({
      title: status === "mastered" ? "Marked as Mastered" : "Added to Priority",
      description: status === "mastered" 
        ? "Great job! This term is now in your mastered list."
        : "This term will appear highlighted for review.",
    });
  }, [toast]);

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
      <div className="max-w-3xl mx-auto space-y-6">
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
          <p className="text-muted-foreground">Master real estate terms with memorable stories</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <div className="flex bg-secondary rounded-lg p-1" data-testid="toggle-study-mode">
            <Button
              variant={studyMode === "national" ? "default" : "ghost"}
              size="sm"
              onClick={() => { setStudyMode("national"); setExpandedId(null); }}
              data-testid="button-national"
            >
              National
            </Button>
            <Button
              variant={studyMode === "state" ? "default" : "ghost"}
              size="sm"
              onClick={() => { setStudyMode("state"); setExpandedId(null); }}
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
            Needs Work: {needsWorkCount}
          </span>
        </div>

        <div className="relative">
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

        <div className="space-y-2">
          <AnimatePresence mode="popLayout">
            {filteredTerms.map((term) => {
              const status = leitnerStatus[term.id];
              const isExpanded = expandedId === term.id;
              
              return (
                <motion.div
                  key={term.id}
                  layout
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={`border rounded-lg overflow-hidden transition-colors ${
                    status === "needsWork" 
                      ? "border-destructive/50 bg-destructive/5" 
                      : status === "mastered"
                      ? "border-[#22C55E]/50 bg-[#22C55E]/5"
                      : "border-border bg-card"
                  }`}
                >
                  <button
                    onClick={() => toggleExpand(term.id)}
                    className="w-full flex items-center justify-between gap-3 p-4 text-left hover-elevate"
                    data-testid={`row-vocab-${term.id}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-semibold text-[#1E3A5F] dark:text-slate-100 truncate">
                        {term.term}
                      </span>
                      <Badge variant="secondary" className="text-xs shrink-0">
                        {term.category}
                      </Badge>
                    </div>
                    <ChevronDown 
                      className={`w-5 h-5 text-muted-foreground shrink-0 transition-transform ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 space-y-4 border-t pt-4">
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Definition</p>
                            <p className="text-sm">{term.definition}</p>
                          </div>
                          
                          <div className="bg-accent/10 rounded-lg p-3 border border-accent/30">
                            <p className="text-xs font-semibold text-accent uppercase mb-1">Memory Story</p>
                            <p className="text-sm">{term.story}</p>
                          </div>

                          <div className="flex gap-2 pt-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => markStatus(term.id, "needsWork", e)}
                              className={`flex-1 ${
                                status === "needsWork" 
                                  ? "bg-destructive text-destructive-foreground border-destructive" 
                                  : "border-destructive text-destructive"
                              }`}
                              data-testid={`button-needs-work-${term.id}`}
                            >
                              Needs Work
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => markStatus(term.id, "mastered", e)}
                              className={`flex-1 ${
                                status === "mastered" 
                                  ? "bg-[#22C55E] text-white border-[#22C55E]" 
                                  : "border-[#22C55E] text-[#22C55E]"
                              }`}
                              data-testid={`button-mastered-${term.id}`}
                            >
                              Mastered
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {filteredTerms.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            No terms match your search.
          </div>
        )}
      </div>
    </div>
  );
}
