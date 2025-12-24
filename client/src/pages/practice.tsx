import { useEffect, useState, useRef, useMemo } from "react";
import { useLocation, useSearch } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SocraticDrawer, type SocraticDrawerHandle, type WarmWelcomeData } from "@/components/SocraticDrawer";
import { useUser } from "@/hooks/use-users";
import { ArrowLeft, CheckCircle, XCircle, HelpCircle, Sparkles, Calculator, Zap, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { Question } from "@shared/schema";
import { formatSlug } from "@/lib/format-utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import confetti from "canvas-confetti";
import { useToast } from "@/hooks/use-toast";

interface GroupedMasteryData {
  sections: Array<{
    code: string;
    score: number;
    subsections: Array<{
      code: string;
      score: number;
    }>;
  }>;
}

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

// Full Section Titles
const SECTION_TITLES: Record<string, string> = {
  "I": "Real Property Characteristics & Legal Descriptions",
  "II": "Forms of Ownership & Transfer of Title",
  "III": "Property Value & Appraisal",
  "IV": "Real Estate Contracts & Agency",
  "V": "Real Estate Practice",
  "VI": "Property Disclosures & Environmental Issues",
  "VII": "Financing & Settlement",
  "VIII": "Real Estate Math Calculations",
};

const TEXAS_SECTION_TITLES: Record<string, string> = {
  "I": "Commission Duties & Powers",
  "II": "Licensing Requirements",
  "III": "Enforcing the License Act",
  "IV": "Agency Relationships",
  "V": "Contract Forms & Addenda",
  "VI": "Special Topics",
  "VII": "Broker Responsibilities",
};

// Subsection Titles
const SUBSECTION_TITLES: Record<string, Record<string, string>> = {
  "I": { "A": "Types of Ownership", "B": "Land Characteristics", "C": "Encumbrances & Liens", "D": "Property Rights" },
  "II": { "A": "Forms of Ownership", "B": "Transfer of Title", "C": "Title Insurance" },
  "III": { "A": "Appraisal Methods", "B": "Market Analysis", "C": "Valuation Factors" },
  "IV": { "A": "Contract Fundamentals", "B": "Purchase Agreements", "C": "Listing Agreements", "D": "Agency Relationships" },
  "V": { "A": "Brokerage Operations", "B": "Fair Housing", "C": "Marketing", "D": "Property Management" },
  "VI": { "A": "Property Disclosures", "B": "Environmental Hazards", "C": "Lead-Based Paint" },
  "VII": { "A": "Mortgage Types", "B": "Loan Qualification", "C": "Settlement Procedures", "D": "Closing Costs" },
  "VIII": { "A": "Commission Calculations", "B": "Property Tax", "C": "Mortgage Payments", "D": "Prorations" },
};

function getSectionTitle(section: string | null, isTexas: boolean): string {
  if (!section) return "General";
  const titles = isTexas ? TEXAS_SECTION_TITLES : SECTION_TITLES;
  return titles[section] || section;
}

// Generate a random session seed for true randomization each session
function generateSessionSeed(): number {
  return Date.now() + Math.floor(Math.random() * 10000);
}

// Warm welcome configurations for each section (mirrors server-side SECTION_WARM_WELCOMES)
type SignalType = 'math' | 'legal' | 'keyword' | 'acreage' | 'hierarchy' | 'amortization' | 'rights' | 'fiduciary';
const SECTION_WARM_WELCOMES: Record<string, { title: string; metaphor: string; signal: SignalType }> = {
  'I': {
    title: 'Real Property Rights',
    metaphor: `Before we dive in, here's a simple picture that makes property law click.\n\nImagine owning land is like holding a bundle of sticks. Each stick is a different right—the 'Possession Stick,' the 'Mineral Stick,' the 'Air Rights Stick.' You can sell one stick (like mineral rights) but keep the rest.\n\n**You own the bundle. You choose which sticks to share.**`,
    signal: 'rights',
  },
  'II': {
    title: 'Land Use Controls',
    metaphor: `Before we explore restrictions, think of land like a shared neighborhood.\n\nZoning is the city's rulebook—what you CAN'T do. Deed restrictions are the HOA's rulebook—extra limits the original developer added. Both limit your 'Control Stick' from the bundle.\n\n**City rules trump HOA rules. Always check both.**`,
    signal: 'legal',
  },
  'III': {
    title: 'Property Valuation',
    metaphor: `Before we calculate value, here's the key insight.\n\nValue isn't what you paid or what you want—it's what a willing buyer would pay today. Appraisers use three approaches: what similar homes sold for (Sales Comparison), what it costs to rebuild (Cost), and what income it generates (Income).\n\n**The market decides value, not the seller.**`,
    signal: 'legal',
  },
  'IV': {
    title: 'Contracts & Closing',
    metaphor: `Before we review contracts, think of a real estate deal like building a bridge.\n\nThe contract is your blueprint—every detail matters. The earnest money shows you're serious. Option money buys you time to inspect. Missing a deadline can collapse the whole structure.\n\n**Deadlines are walls. Miss one, and the deal crumbles.**`,
    signal: 'legal',
  },
  'V': {
    title: 'Agency Relationships',
    metaphor: `Before we explore agency, picture a sports team.\n\nThe Legislature is the League Owner who writes the rulebook. TREC is the Referee who enforces rules. The Broker is your Coach who trains you. You're the Player.\n\nAs an agent, you owe OLDCAR duties to your client: Obedience, Loyalty, Disclosure, Confidentiality, Accounting, Reasonable Care.\n\n**Your client is the boss. Protect their interests above all.**`,
    signal: 'fiduciary',
  },
  'VI': {
    title: 'Financing',
    metaphor: `Before we talk loans, here's the big picture.\n\nA mortgage is a promise secured by the house. If you don't pay, the lender takes the house. The note is your IOU. The deed of trust gives the lender power to foreclose.\n\n**The house is collateral. No payments = no house.**`,
    signal: 'math',
  },
  'VII': {
    title: 'Real Estate Math Foundations',
    metaphor: `Before we calculate, let me share the core formula that powers most real estate math.\n\nPart ÷ Whole = Rate. Or rearranged: Part = Whole × Rate.\n\nCommission? Sales Price × Rate. Interest? Loan × Rate. Taxes? Value × Rate. It's the same formula wearing different hats.\n\n**Master Part ÷ Whole = Rate, and you've mastered 80% of real estate math.**`,
    signal: 'math',
  },
  'VIII': {
    title: 'Real Estate Calculations',
    metaphor: `Before you calculate anything, let me share a simple picture that makes loan math click.\n\nThink of a loan like a snowball rolling uphill toward the sun. Early on, the snowball is huge — most of your payment melts into interest (the sun's heat). But as months pass, the snowball shrinks and more of your payment chips away at the actual principal.\n\n**The Sun always gets paid first.** That's the golden rule of amortization.`,
    signal: 'amortization',
  },
};

function getSubsectionTitle(section: string | null, subsection: string | null): string {
  if (!section || !subsection) return subsection || "";
  return SUBSECTION_TITLES[section]?.[subsection] || subsection;
}

type QuestionOptions = { a: string; b: string; c: string; d: string };

export default function Practice() {
  const [username, setUsername] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);
  const [graduationMessage, setGraduationMessage] = useState<string | null>(null);
  const [triggerHint, setTriggerHint] = useState(false);
  const socraticDrawerRef = useRef<SocraticDrawerHandle>(null);
  const { toast } = useToast();
  
  // Session seed for true randomization - generated once per session
  const [sessionSeed] = useState(() => generateSessionSeed());

  // Parse section and isTexas from URL query params (e.g., /practice?section=I&isTexas=true)
  const urlSection = useMemo(() => {
    const params = new URLSearchParams(searchString);
    return params.get('section');
  }, [searchString]);
  
  const urlIsTexas = useMemo(() => {
    const params = new URLSearchParams(searchString);
    return params.get('isTexas') === 'true';
  }, [searchString]);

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
  
  const [showMathSprintBanner, setShowMathSprintBanner] = useState(true);

  // Fetch grouped mastery data to check Section VIII score
  const { data: groupedData } = useQuery<GroupedMasteryData>({
    queryKey: ["/api/mastery/grouped", user?.id],
    enabled: !!user?.id,
  });

  // Check if Section VIII score is below 70%
  const sectionVIIIScore = useMemo(() => {
    if (!groupedData?.sections) return null;
    const section = groupedData.sections.find(s => s.code === 'VIII');
    return section?.score ?? null;
  }, [groupedData?.sections]);

  const showMathSprintNotification = sectionVIIIScore !== null && sectionVIIIScore < 70 && showMathSprintBanner;

  // Fetch questions - optionally filtered by section from URL
  const { data: allQuestions = [], isLoading } = useQuery<Question[]>({
    queryKey: ["/api/questions", urlSection],
    queryFn: async () => {
      let url = "/api/questions";
      if (urlSection) {
        url += `?section=${encodeURIComponent(urlSection)}`;
      }
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch questions");
      return res.json();
    },
    enabled: !!username,
  });

  // Mutation to record question attempt - must be before any conditional returns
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
      // Invalidate all mastery-related caches to update dashboard in real-time
      if (user) {
        queryClient.invalidateQueries({ queryKey: ["/api/mastery"] });
        queryClient.invalidateQueries({ queryKey: ["/api/mastery/badges", user.id] });
        queryClient.invalidateQueries({ queryKey: ["/api/mastery/all", user.id] });
      }
      // Adaptive Difficulty: Check if hint should be triggered (2 consecutive wrong)
      if (data?.triggerHint) {
        setTriggerHint(true);
      }
    },
  });

  // Mutation to get initial reasoning prompt from Socratic mentor
  const getInitialPrompt = useMutation({
    mutationFn: async (data: { questionId: number; selectedAnswer: string; displayedLabel?: string }) => {
      const response = await apiRequest("POST", "/api/socratic/initial-prompt", data);
      return response.json();
    },
    onSuccess: (data) => {
      // Open the Socratic drawer with the tailored initial prompt (new session = true)
      socraticDrawerRef.current?.open(data.prompt, true);
    },
  });

  // Mutation to get graduation praise for correct answers
  const getGraduationPraise = useMutation({
    mutationFn: async (data: { questionId: number; topicName: string }) => {
      const response = await apiRequest("POST", "/api/socratic/graduation-praise", data);
      return response.json();
    },
    onSuccess: (data) => {
      setGraduationMessage(data.praise);
    },
  });

  // Filter questions based on study track, license type, and URL isTexas parameter
  const filteredQuestions = useMemo(() => {
    return allQuestions.filter(q => {
      // If URL specifies a section AND isTexas is explicitly set, filter by course type
      // This ensures "Fix Now" on National Section I only shows National questions
      // and "Fix Now" on Texas Section I only shows Texas questions
      if (urlSection) {
        const questionIsTexas = q.courseType === 'state';
        // If isTexas=true in URL, only show Texas questions
        if (urlIsTexas && !questionIsTexas) return false;
        // If section is specified but isTexas is not true, only show National questions
        if (!urlIsTexas && questionIsTexas) return false;
      }
      
      // Salesperson track: exclude State Section VII (Broker Responsibilities)
      // but keep National Section VII (Financing & Settlement)
      if (user?.track === 'salesperson' && q.section === 'VII' && q.courseType === 'state') {
        return false;
      }
      
      // Filter by study track - this handles national vs state questions
      if (user?.studyTrack === 'national_only') {
        return q.courseType === 'national';
      }
      if (user?.studyTrack === 'state_only') {
        return q.courseType === 'state';
      }
      return true;
    });
  }, [allQuestions, user?.track, user?.studyTrack, urlSection, urlIsTexas]);
  
  // Shuffle questions using session seed for true randomization each session
  const questions = useMemo(() => {
    if (filteredQuestions.length === 0) return [];
    return shuffleArray(filteredQuestions, sessionSeed);
  }, [filteredQuestions, sessionSeed]);

  // Derived values - safe to compute even with empty questions array
  const question = questions[currentIndex];
  const options = question?.options as QuestionOptions | undefined;
  const isCorrect = selectedAnswer === question?.correctAnswer;
  // Shuffle answer options using session seed + question ID for true randomization
  const answerOptions = useMemo(() => {
    if (!options) return [];
    const baseOptions = [
      { key: 'a', label: 'A', text: options.a },
      { key: 'b', label: 'B', text: options.b },
      { key: 'c', label: 'C', text: options.c },
      { key: 'd', label: 'D', text: options.d },
    ];
    // Use session seed + question ID for different shuffle each session
    const shuffled = shuffleArray(baseOptions, (question?.id || 0) + sessionSeed);
    // Reassign labels A, B, C, D to shuffled positions
    return shuffled.map((opt, idx) => ({
      ...opt,
      label: String.fromCharCode(65 + idx), // A, B, C, D
    }));
  }, [options, question?.id, sessionSeed]);

  // Reset per-question state when question changes (handles edge cases like remounts)
  useEffect(() => {
    setTriggerHint(false);
  }, [question?.id]);

  // Universal "Warm Welcome" - auto-trigger Socratic mentor for 0% subsections in ANY section
  // Uses sessionStorage per-section+subsection so each new 0% area gets its own warm welcome once
  useEffect(() => {
    if (!question || !groupedData?.sections) return;
    
    const sectionCode = question.section;
    if (!sectionCode) return;
    
    // Check if we have a warm welcome config for this section
    const welcomeConfig = SECTION_WARM_WELCOMES[sectionCode];
    if (!welcomeConfig) return;
    
    // Find this section in mastery data
    const sectionData = groupedData.sections.find(s => s.code === sectionCode);
    if (!sectionData) return;
    
    // Check if this question's subsection has 0% mastery, or if no subsections exist, check section score
    let hasZeroMastery = false;
    let subsectionTitle: string | undefined;
    
    if (question.subsection && sectionData.subsections?.length) {
      const currentSubsection = sectionData.subsections.find(
        sub => sub.code === question.subsection
      );
      hasZeroMastery = currentSubsection?.score === 0;
      subsectionTitle = SUBSECTION_TITLES[sectionCode]?.[question.subsection];
    } else {
      // No subsection - check overall section score
      hasZeroMastery = sectionData.score === 0;
    }
    
    if (hasZeroMastery) {
      // Build storage key based on section + subsection
      const storageKey = question.subsection 
        ? `warmWelcome_${sectionCode}_${question.subsection}` 
        : `warmWelcome_${sectionCode}`;
      const alreadyShown = sessionStorage.getItem(storageKey);
      
      if (!alreadyShown) {
        // Mark as shown in sessionStorage
        sessionStorage.setItem(storageKey, 'true');
        
        // Build the warm welcome data
        const warmWelcomeData: WarmWelcomeData = {
          section: sectionCode,
          subsection: subsectionTitle,
          title: welcomeConfig.title,
          metaphor: welcomeConfig.metaphor,
          signal: welcomeConfig.signal as WarmWelcomeData['signal'],
        };
        
        // Trigger the warm welcome with a small delay to allow UI to settle
        setTimeout(() => {
          socraticDrawerRef.current?.openWarmWelcome(warmWelcomeData);
        }, 500);
      }
    }
  }, [question?.id, question?.section, question?.subsection, groupedData?.sections]);

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
      setAnswered(false);
      setAttemptCount(0);
      setTriggerHint(false);
      // Reset Socratic mentor session for new question
      socraticDrawerRef.current?.resetSession();
    }
  };

  // Loading state - after all hooks
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-primary border-t-accent rounded-full animate-spin" />
          <p className="text-gray-500 font-display text-lg">Loading questions...</p>
        </div>
      </div>
    );
  }

  // No questions state - after all hooks
  if (questions.length === 0 || !question) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="p-8 text-center max-w-md">
          <h2 className="text-2xl font-display font-bold mb-4">No questions available</h2>
          <p className="text-gray-500 mb-6">Questions are being seeded. Please try again in a moment.</p>
          <Button onClick={() => setLocation("/")} variant="default">
            Return to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  const handleSubmit = () => {
    if (!selectedAnswer || !user) return;
    setAttemptCount(attemptCount + 1);
    setAnswered(true);
    setShowExplanation(true);
    setGraduationMessage(null);

    // Record the attempt for mastery tracking
    const correct = selectedAnswer === question.correctAnswer;
    recordAttempt.mutate({
      userId: user.id,
      questionId: question.id,
      section: question.section || "",
      subsection: question.subsection || null,
      selectedAnswer,
      isCorrect: correct,
    });

    // If correct answer, trigger mini celebration confetti
    if (correct) {
      // Quick burst confetti for correct answer
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#DB8B0D', '#1E3A5F', '#FFD700']
      });
      
      // Get graduation-style praise from Socratic mentor
      getGraduationPraise.mutate({
        questionId: question.id,
        topicName: question.topic || question.subsection || 'Real Estate Concepts',
      });
    }
    // Note: We no longer auto-trigger mentor on wrong answer
    // User can click "Help on this question" button to request help
  };

  // Helper to find the displayed label for a selected answer key
  const getDisplayedLabel = (key: string) => {
    const option = answerOptions.find(opt => opt.key === key);
    return option?.label || key.toUpperCase();
  };

  // Handler for opt-in mentor help
  const handleRequestHelp = () => {
    if (!question || !selectedAnswer) return;
    getInitialPrompt.mutate({
      questionId: question.id,
      selectedAnswer,
      displayedLabel: getDisplayedLabel(selectedAnswer),
    });
  };

  return (
    <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 lg:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header with back button */}
        <div className="flex items-center justify-between gap-2">
          <Button 
            variant="ghost" 
            onClick={() => setLocation("/")}
            className="flex items-center gap-2"
            data-testid="button-back-to-dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </Button>
          <div className="flex items-center gap-3">
            <Button
              variant={urlSection === 'VIII' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setLocation(urlSection === 'VIII' ? '/practice' : '/practice?section=VIII')}
              className="gap-1.5"
              data-testid="button-math-only-filter"
            >
              <Calculator className="w-4 h-4" />
              Math Only
            </Button>
            <span className="text-sm font-medium text-muted-foreground">
              {currentIndex + 1} / {questions.length}
            </span>
          </div>
        </div>

        {/* Sticky Section Header - Below drawer overlay (z-40 < sheet z-50) */}
        <div 
          className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm py-4 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
          data-testid="section-header"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-sans font-semibold tracking-tight text-[#1E3A5F] dark:text-slate-200">
                {question.courseType === 'state' ? 'Texas' : 'National'} {question.section}: {getSectionTitle(question.section, question.courseType === 'state')}
              </span>
              <span className="text-xs text-muted-foreground">
                {question.subsection}. {getSubsectionTitle(question.section, question.subsection)}
              </span>
            </div>
            <span className="text-xs font-sans font-medium text-muted-foreground/70 tracking-wide uppercase flex-shrink-0">
              Practice Mode
            </span>
          </div>
        </div>

        {/* Math Sprint Notification Banner */}
        <AnimatePresence>
          {showMathSprintNotification && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="relative"
            >
              <Card className="p-4 bg-[#DB8B0D]/10 border-[#DB8B0D]/30">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#DB8B0D]/20 flex items-center justify-center">
                      <Zap className="w-5 h-5 text-[#DB8B0D]" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Having trouble with math?</p>
                      <p className="text-xs text-muted-foreground">
                        Your Section VIII score is {sectionVIIIScore}%. Try a quick Math Sprint to build your skills!
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button 
                      size="sm" 
                      onClick={() => setLocation('/math-sprint')}
                      className="gap-1.5 bg-[#DB8B0D] hover:bg-[#DB8B0D]/90"
                      data-testid="button-math-sprint-cta"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      Try Math Sprint
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setShowMathSprintBanner(false)}
                      className="h-8 w-8"
                      data-testid="button-dismiss-math-sprint"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Progress bar - Gold accent */}
        <div className="w-full bg-secondary rounded-full h-2">
          <motion.div 
            className="bg-accent h-2 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        {/* Question Card */}
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bento-card p-8"
        >
          {/* Topic/Section - Gold accent */}
          <div className="mb-4 flex flex-wrap gap-2">
            <span className="text-xs font-bold uppercase text-accent bg-accent/10 px-3 py-1 rounded-full">
              {question.section}.{question.subsection}
            </span>
            <span className="text-xs font-bold uppercase text-muted-foreground bg-secondary px-3 py-1 rounded-full">
              {formatSlug(question.difficulty)}
            </span>
          </div>

          {/* Question Text */}
          <h2 className="text-2xl font-display font-bold mb-8 leading-relaxed">
            {question.questionText}
          </h2>

          {/* Answer Options */}
          <div className="space-y-3 mb-8">
            {answerOptions.map(({ key, label, text }) => (
              <motion.button
                key={key}
                onClick={() => !answered && setSelectedAnswer(key)}
                disabled={answered}
                whileHover={!answered ? { scale: 1.02 } : {}}
                className={`
                  w-full p-4 rounded-xl border-2 text-left transition-all
                  ${selectedAnswer === key
                    ? answered
                      ? isCorrect
                        ? 'border-[#22C55E] bg-[#22C55E]/10'
                        : 'border-destructive bg-destructive/10'
                      : 'border-primary bg-primary/5'
                    : answered && key === question.correctAnswer
                      ? 'border-[#22C55E] bg-[#22C55E]/10'
                      : 'border-border hover:border-muted-foreground/50'}
                `}
                data-testid={`button-option-${label}`}
              >
                <div className="flex items-start gap-4">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-lg border-2 border-inherit flex items-center justify-center font-bold transition-colors ${
                    selectedAnswer === key && !answered
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-white dark:bg-background'
                  }`}>
                    {label}
                  </div>
                  <span className="flex-1 text-base">{text}</span>
                  {answered && (
                    <div className="flex-shrink-0">
                      {key === question.correctAnswer ? (
                        <CheckCircle className="w-5 h-5 text-[#22C55E]" />
                      ) : selectedAnswer === key && !isCorrect ? (
                        <XCircle className="w-5 h-5 text-destructive" />
                      ) : null}
                    </div>
                  )}
                </div>
              </motion.button>
            ))}
          </div>

          {/* Explanation (shown after answer) */}
          <AnimatePresence>
            {answered && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className={`p-4 rounded-xl mb-6 ${
                  isCorrect ? 'bg-[#22C55E]/10 border border-[#22C55E]/30' : 'bg-destructive/10 border border-destructive/30'
                }`}
              >
                <div className="flex gap-3">
                  <HelpCircle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${isCorrect ? 'text-[#22C55E]' : 'text-destructive'}`} />
                  <div>
                    {isCorrect && graduationMessage ? (
                      <>
                        <p className="font-bold mb-2 text-accent">
                          {graduationMessage}
                        </p>
                        <p className="text-sm leading-relaxed text-muted-foreground">{question.explanation}</p>
                      </>
                    ) : (
                      <>
                        <p className="font-bold mb-2">
                          {isCorrect ? "Correct!" : "Not quite."}
                        </p>
                        <p className="text-sm leading-relaxed">{question.explanation}</p>
                      </>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Action Buttons */}
          <div className="flex gap-3">
            {!answered ? (
              <Button
                onClick={handleSubmit}
                disabled={!selectedAnswer}
                className="flex-1 bg-[#007BFF] hover:bg-[#007BFF]/90 text-white rounded-xl"
                data-testid="button-submit-answer"
              >
                Check Answer
              </Button>
            ) : (
              <>
                {/* Show "Help on this question" button for wrong answers */}
                {!isCorrect && (
                  <Button
                    onClick={handleRequestHelp}
                    disabled={getInitialPrompt.isPending}
                    variant={triggerHint ? "default" : "outline"}
                    className={`flex items-center gap-2 rounded-xl ${
                      triggerHint 
                        ? "bg-[#DB8B0D] text-white shimmer-hint shadow-md shadow-[#DB8B0D]/20" 
                        : "border-primary text-primary"
                    }`}
                    data-testid="button-request-help"
                  >
                    <Sparkles className="w-4 h-4" />
                    {getInitialPrompt.isPending ? "Thinking..." : triggerHint ? "Get Help Now!" : "Help on this question"}
                  </Button>
                )}
                <Button
                  onClick={handleNext}
                  disabled={currentIndex === questions.length - 1}
                  className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground rounded-xl"
                  data-testid="button-next-question"
                >
                  {currentIndex === questions.length - 1 ? "Quiz Complete" : "Next Question"}
                </Button>
              </>
            )}
          </div>
        </motion.div>

        {/* Floating Socratic Mentor Button */}
        <Button 
          variant="default" 
          size="icon" 
          className="fixed bottom-8 right-8 h-14 w-14 rounded-full shadow-2xl z-50"
          onClick={() => socraticDrawerRef.current?.open()}
          data-testid="button-open-socratic"
        >
          <Sparkles className="h-6 w-6" />
        </Button>

        {/* Socratic Drawer - auto-opens on wrong answers */}
        <SocraticDrawer 
          ref={socraticDrawerRef}
          userId={user?.id} 
          questionId={question.id}
          questionText={question.questionText}
          selectedAnswer={selectedAnswer || undefined}
          displayedLabel={selectedAnswer ? getDisplayedLabel(selectedAnswer) : undefined}
          isCorrect={isCorrect}
          studyTrack={user?.studyTrack || undefined}
          userProfile={{
            sessionCount: 1,
            averageResponseTime: 5000,
            preferredPaceLevel: 'moderate',
            confidenceLevel: selectedAnswer ? (isCorrect ? 'high' : 'medium') : 'medium',
            currentDifficulty: question.difficulty || 'medium',
            mistakeFrequency: attemptCount > 0 ? 0.5 : 0,
            frequentlyRushing: false,
            over_analyzing: false,
            eliminationSkill: 'moderate',
            topicMasteryLevel: 50,
            topicAccuracy: 50,
            relatedTopicsStrength: [],
            studentGoal: user?.track || 'salesperson',
            detectedBiases: [],
            learnerStyle: 'analytical',
            responseTimeMs: 5000,
            changedFromCorrectToIncorrect: !!(selectedAnswer && selectedAnswer !== question.correctAnswer && attemptCount > 1),
            attemptCount,
          }}
        />
      </div>
    </div>
  );
}
