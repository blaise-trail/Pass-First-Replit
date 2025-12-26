import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import { useLocation, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "@/hooks/use-users";
import { SocraticDrawer } from "@/components/SocraticDrawer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { 
  Collapsible, 
  CollapsibleContent, 
  CollapsibleTrigger 
} from "@/components/ui/collapsible";
import { 
  Trophy, 
  ArrowRight, 
  Target, 
  Zap,
  ChevronDown,
  Award,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Calendar,
  Sparkles,
  X
} from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { 
  StarMedal, 
  GrandTrophy, 
  Shield, 
  Ribbon,
  Calculator,
} from "@/components/trophies/TrophyIcons";
import { MasteryModal, type MilestoneData } from "@/components/trophies/MasteryModal";

// Milestone IDs for localStorage tracking
const MILESTONE_KEYS = {
  STAR_MEDAL: "passfirst_milestone_star_medal",
  SHIELD: "passfirst_milestone_shield",
  RIBBON: "passfirst_milestone_ribbon",
  GRAND_TROPHY: "passfirst_milestone_grand_trophy",
  HUMAN_CALCULATOR: "passfirst_human_calculator", // Earned via Math Sprint
};

// Section display names
const SECTION_NAMES: Record<string, string> = {
  "I": "Real Property Characteristics & Legal Descriptions",
  "II": "Forms of Ownership & Transfer of Title",
  "III": "Property Value & Appraisal",
  "IV": "Real Estate Contracts & Agency",
  "V": "Real Estate Practice",
  "VI": "Property Disclosures & Environmental Issues",
  "VII": "Financing & Settlement",
  "VIII": "Real Estate Math Calculations",
};

const TEXAS_SECTION_NAMES: Record<string, string> = {
  "I": "Commission Duties & Powers",
  "II": "Licensing Requirements",
  "III": "Standards of Conduct",
  "IV": "Agency & Brokerage",
  "V": "Contract Forms & Addenda",
  "VI": "Special Topics",
  "VII": "Broker Responsibilities",
};

// Full subsection titles mapped by section.subsection
const SUBSECTION_TITLES: Record<string, Record<string, string>> = {
  "I": {
    "A": "Types of Real Estate Ownership",
    "B": "Land Characteristics & Legal Descriptions",
    "C": "Encumbrances, Liens & Easements",
    "D": "Property Rights & Limitations",
  },
  "II": {
    "A": "Forms of Property Ownership",
    "B": "Transfer of Title & Deeds",
    "C": "Title Insurance & Recording",
  },
  "III": {
    "A": "Appraisal Methods & Concepts",
    "B": "Comparative Market Analysis",
    "C": "Property Valuation Factors",
    "D": "Investment Property Analysis",
    "E": "Market Conditions & Trends",
    "F": "Appraisal Report Requirements",
  },
  "IV": {
    "A": "Contract Fundamentals",
    "B": "Purchase & Sale Agreements",
    "C": "Listing Agreements",
    "D": "Agency Relationships",
    "E": "Fiduciary Duties",
    "F": "Disclosure Requirements",
    "G": "Contract Termination",
  },
  "V": {
    "A": "Brokerage Operations",
    "B": "Fair Housing Laws",
    "B.1": "Protected Classes",
    "B.2": "Prohibited Practices",
    "C": "Marketing & Advertising",
    "D": "Property Management",
  },
  "VI": {
    "A": "Property Condition Disclosures",
    "B": "Environmental Hazards",
    "C": "Lead-Based Paint",
    "D": "Asbestos & Radon",
    "E": "Mold & Water Damage",
    "F": "Underground Storage Tanks",
    "G": "Wetlands & Flood Zones",
    "H": "Waste Disposal Sites",
    "I": "Contaminated Properties",
    "J": "Environmental Assessments",
    "K": "Liability & Remediation",
  },
  "VII": {
    "A": "Mortgage Types & Terms",
    "B": "Loan Qualification",
    "C": "Settlement Procedures",
    "D": "Closing Costs",
    "E": "RESPA & TILA",
    "F": "Title & Escrow",
    "G": "Prorations & Calculations",
  },
  "VIII": {
    "A": "Commission Calculations",
    "B": "Property Tax Calculations",
    "C": "Mortgage Payment Calculations",
    "D": "Proration Calculations",
    "E": "Area & Volume Calculations",
    "F": "Percentage & Ratio Problems",
    "G": "Investment Return Calculations",
  },
};

// Texas-specific subsection titles
const TEXAS_SUBSECTION_TITLES: Record<string, Record<string, string>> = {
  "I": {
    "A": "TREC Powers & Authority",
    "B": "Commission Organization",
    "C": "Rulemaking & Enforcement",
  },
  "II": {
    "A": "License Application Process",
    "B": "Education Requirements",
    "C": "Continuing Education",
  },
  "III": {
    "A": "TREC Standards of Conduct",
    "B": "Prohibited Practices",
    "C": "Disciplinary Actions",
  },
  "IV": {
    "A": "Agency Disclosure Requirements",
    "B": "Intermediary Relationships",
    "C": "Broker-Agent Relationships",
    "D": "Property Management",
    "E": "Team Structures",
    "F": "Commission Disputes",
    "G": "Termination of Agency",
  },
  "V": {
    "A": "TREC Contract Forms",
    "B": "Addenda & Amendments",
    "C": "Special Provisions",
  },
  "VI": {
    "A": "Seller Disclosure Requirements",
    "B": "Property Inspections",
    "C": "Water Rights",
    "D": "Mineral Rights",
    "E": "Homestead Exemptions",
    "F": "Community Property",
    "G": "Probate & Estates",
    "H": "Tax Considerations",
    "I": "Insurance Requirements",
    "J": "HOA & Subdivisions",
    "K": "New Construction",
  },
  "VII": {
    "A": "Broker Supervision",
    "B": "Record Keeping",
    "C": "Trust Account Management",
  },
};

interface GroupedSection {
  code: string;
  displayCode: string;
  score: number;
  status: string;
  hasBadge: boolean;
  isAtRisk: boolean;
  isMastered: boolean;
  isTexas: boolean;
  subsections: {
    code: string;
    score: number;
    isAtRisk: boolean;
    questionCount: number;
  }[];
}

interface GroupedMasteryData {
  sections: GroupedSection[];
  totalBadges: number;
  masteredCount: number;
  trueMasteredQuestionCount: number; // Individual questions with consecutive_correct >= 2
  atRiskCount: number;
  weakestSection: { code: string; score: number } | null;
}

export default function Dashboard() {
  const [username, setUsername] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const [openSections, setOpenSections] = useState<Set<string>>(new Set());
  const [nationalGroupOpen, setNationalGroupOpen] = useState(true);
  const [stateGroupOpen, setStateGroupOpen] = useState(true);
  const [showExamDatePicker, setShowExamDatePicker] = useState(false);
  const [selectedExamDate, setSelectedExamDate] = useState("");
  
  // Multi-milestone state tracking
  const [activeMilestone, setActiveMilestone] = useState<MilestoneData | null>(null);
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  
  // Victory Modal state for 100% section mastery celebration
  const [showVictoryModal, setShowVictoryModal] = useState(false);
  const [victorySection, setVictorySection] = useState<{ name: string; code: string; isTexas: boolean } | null>(null);
  const celebratedSectionsRef = useRef<Set<string>>(new Set());
  
  // Track which milestones have been acknowledged (loaded from localStorage)
  const [acknowledgedMilestones, setAcknowledgedMilestones] = useState<Set<string>>(() => {
    const acknowledged = new Set<string>();
    Object.values(MILESTONE_KEYS).forEach(key => {
      if (localStorage.getItem(key) === "true") {
        acknowledged.add(key);
      }
    });
    return acknowledged;
  });
  
  // Check if daily challenge was completed today
  const isDailyChallengeComplete = useCallback(() => {
    const lastCompleted = localStorage.getItem("passfirst_daily_completed_date");
    const today = new Date().toISOString().split('T')[0];
    return lastCompleted === today;
  }, []);
  
  // Calculate current streak from localStorage (simple counter approach)
  // Stores: passfirst_streak_count (number) and passfirst_streak_last_date (YYYY-MM-DD)
  const calculateStreak = useCallback(() => {
    const lastDate = localStorage.getItem("passfirst_streak_last_date");
    const storedCount = localStorage.getItem("passfirst_streak_count");
    
    if (!lastDate || !storedCount) return 0;
    
    const count = parseInt(storedCount, 10) || 0;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const lastCompleted = new Date(lastDate);
    lastCompleted.setHours(0, 0, 0, 0);
    
    const daysDiff = Math.floor((today.getTime() - lastCompleted.getTime()) / (1000 * 60 * 60 * 24));
    
    // If last completion was today, streak is current
    if (daysDiff === 0) return count;
    
    // If last completion was yesterday, streak is still valid (waiting for today)
    if (daysDiff === 1) return count;
    
    // If more than 1 day gap, streak is broken
    return 0;
  }, []);
  
  const [dailyComplete, setDailyComplete] = useState(isDailyChallengeComplete());
  const [currentStreak, setCurrentStreak] = useState(calculateStreak());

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
  
  // Refresh daily challenge status and streak when returning to dashboard
  useEffect(() => {
    setDailyComplete(isDailyChallengeComplete());
    setCurrentStreak(calculateStreak());
  }, [isDailyChallengeComplete, calculateStreak]);
  
  // Close milestone modal and mark as acknowledged
  const handleMilestoneClose = useCallback(() => {
    if (activeMilestone) {
      const key = activeMilestone.id;
      localStorage.setItem(key, "true");
      setAcknowledgedMilestones(prev => new Set(Array.from(prev).concat(key)));
    }
    setShowMilestoneModal(false);
    setActiveMilestone(null);
  }, [activeMilestone]);

  const { data: user, isLoading: userLoading, refetch: refetchUser } = useUser(username || "");
  
  // Fetch grouped mastery data for accordion
  const { data: groupedData, isLoading: masteryLoading } = useQuery<GroupedMasteryData>({
    queryKey: ["/api/mastery/grouped", user?.id],
    enabled: !!user?.id,
  });
  
  // Fetch 7-day activity data for sparkline
  const { data: activityData } = useQuery<{ activity: { date: string; count: number }[] }>({
    queryKey: ["/api/activity/last-7-days", user?.id],
    enabled: !!user?.id,
  });
  
  // Calculate overall readiness first (needed for trophy logic)
  const overallReadiness = useMemo(() => {
    if (!groupedData?.sections || groupedData.sections.length === 0) return 0;
    return Math.round(groupedData.sections.reduce((sum, s) => sum + s.score, 0) / groupedData.sections.length);
  }, [groupedData?.sections]);
  
  // Calculate trophy unlock states
  const trophyUnlocks = useMemo(() => {
    const masteredCount = groupedData?.trueMasteredQuestionCount || 0;
    const hasStableSections = groupedData?.sections?.some(s => !s.isAtRisk && s.score > 0) || false;
    const humanCalculatorEarned = localStorage.getItem("passfirst_human_calculator") === "true";
    
    return {
      starMedal: masteredCount >= 10,
      shield: hasStableSections, // At least one section is not At Risk with progress
      ribbon: currentStreak >= 3, // Ribbon unlocks at 3-day streak
      grandTrophy: overallReadiness >= 100,
      humanCalculator: humanCalculatorEarned, // Earned via 90%+ on 50-question Math Sprint
    };
  }, [groupedData, currentStreak, overallReadiness]);
  
  // Multi-milestone detection: Check for newly unlocked milestones
  useEffect(() => {
    // Priority order: StarMedal -> Shield -> Ribbon -> GrandTrophy
    const milestones: { key: string; unlocked: boolean; data: MilestoneData }[] = [
      {
        key: MILESTONE_KEYS.STAR_MEDAL,
        unlocked: trophyUnlocks.starMedal,
        data: {
          id: MILESTONE_KEYS.STAR_MEDAL,
          title: "First Mastery Badge!",
          message: "You just mastered 10 core concepts. You are statistically closer to passing than ever before.",
          icon: <StarMedal isLocked={false} size="w-40 h-40" />,
          buttonText: "KEEP CRUSHING IT",
        },
      },
      {
        key: MILESTONE_KEYS.SHIELD,
        unlocked: trophyUnlocks.shield,
        data: {
          id: MILESTONE_KEYS.SHIELD,
          title: "Section Stabilized!",
          message: "You've moved a topic from 'At Risk' to stable. Your weak spots are becoming strengths.",
          icon: <Shield isLocked={false} size="w-40 h-40" />,
          buttonText: "ONWARD!",
        },
      },
      {
        key: MILESTONE_KEYS.RIBBON,
        unlocked: trophyUnlocks.ribbon,
        data: {
          id: MILESTONE_KEYS.RIBBON,
          title: "Streak Warrior!",
          message: "3 days of consistent growth. You're building the habits of a winner.",
          icon: <Ribbon isLocked={false} size="w-40 h-40" />,
          buttonText: "KEEP THE STREAK ALIVE!",
        },
      },
      {
        key: MILESTONE_KEYS.GRAND_TROPHY,
        unlocked: trophyUnlocks.grandTrophy,
        data: {
          id: MILESTONE_KEYS.GRAND_TROPHY,
          title: "100% Exam Ready!",
          message: "You've reached peak readiness. The exam doesn't stand a chance.",
          icon: <GrandTrophy isLocked={false} size="w-40 h-40" />,
          buttonText: "GO PASS THAT EXAM!",
        },
      },
      {
        key: MILESTONE_KEYS.HUMAN_CALCULATOR,
        unlocked: trophyUnlocks.humanCalculator,
        data: {
          id: MILESTONE_KEYS.HUMAN_CALCULATOR,
          title: "Human Calculator!",
          message: "You scored 90%+ on the 50-question Math Sprint. Real estate math is no longer a mystery.",
          icon: <Calculator isLocked={false} size="w-40 h-40" />,
          buttonText: "NUMBERS ARE MY FRIEND!",
        },
      },
    ];
    
    // Find the first unlocked milestone that hasn't been acknowledged
    for (const milestone of milestones) {
      if (milestone.unlocked && !acknowledgedMilestones.has(milestone.key)) {
        setActiveMilestone(milestone.data);
        setShowMilestoneModal(true);
        break;
      }
    }
  }, [trophyUnlocks, acknowledgedMilestones]);

  // Section Mastery Celebration: Detect when any section reaches 100%
  useEffect(() => {
    if (!groupedData?.sections) return;
    
    for (const section of groupedData.sections) {
      if (section.score === 100) {
        const sectionKey = section.isTexas ? `TX-${section.code}` : section.code;
        
        // Check if we've already celebrated this section
        if (!celebratedSectionsRef.current.has(sectionKey)) {
          // Mark as celebrated
          celebratedSectionsRef.current.add(sectionKey);
          
          // Store in localStorage to persist across sessions
          const celebratedKey = `passfirst_celebrated_${sectionKey}`;
          if (localStorage.getItem(celebratedKey) !== "true") {
            localStorage.setItem(celebratedKey, "true");
            
            // Get section name
            const sectionName = section.isTexas 
              ? TEXAS_SECTION_NAMES[section.code] || `Texas Section ${section.code}`
              : SECTION_NAMES[section.code] || `Section ${section.code}`;
            
            setVictorySection({ name: sectionName, code: section.code, isTexas: section.isTexas });
            setShowVictoryModal(true);
            
            // Trigger confetti burst
            confetti({
              particleCount: 100,
              spread: 70,
              origin: { y: 0.6 },
              colors: ['#DB8B0D', '#1E3A5F', '#22C55E', '#FFD700'],
            });
            
            // Second confetti burst after 300ms
            setTimeout(() => {
              confetti({
                particleCount: 50,
                spread: 100,
                origin: { y: 0.5, x: 0.3 },
                colors: ['#DB8B0D', '#1E3A5F', '#22C55E'],
              });
              confetti({
                particleCount: 50,
                spread: 100,
                origin: { y: 0.5, x: 0.7 },
                colors: ['#DB8B0D', '#1E3A5F', '#22C55E'],
              });
            }, 300);
            
            break; // Only show one celebration at a time
          }
        }
      }
    }
  }, [groupedData?.sections]);

  // Handle victory modal close
  const handleVictoryClose = useCallback(() => {
    setShowVictoryModal(false);
    setVictorySection(null);
  }, []);

  // Mutation to update exam date
  const updateExamDate = useMutation({
    mutationFn: async (examDate: string) => {
      return apiRequest("PATCH", `/api/users/${user?.id}`, { examDate });
    },
    onSuccess: () => {
      refetchUser();
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setShowExamDatePicker(false);
    },
  });

  // Calculate days to exam
  const getDaysToExam = (): number | null => {
    if (!user?.examDate) return null;
    const examDate = new Date(user.examDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    examDate.setHours(0, 0, 0, 0);
    const diffTime = examDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 ? diffDays : 0;
  };

  const daysToExam = getDaysToExam();

  const toggleSection = (code: string) => {
    setOpenSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(code)) {
        newSet.delete(code);
      } else {
        newSet.add(code);
      }
      return newSet;
    });
  };

  if (userLoading || masteryLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-[#1E3A5F] border-t-[#DB8B0D] rounded-full animate-spin" />
          <p className="text-muted-foreground text-lg animate-pulse">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  const getSectionName = (section: GroupedSection) => {
    if (section.isTexas) {
      return TEXAS_SECTION_NAMES[section.code] || section.code;
    }
    return SECTION_NAMES[section.code] || section.code;
  };

  const getStatusColor = (score: number) => {
    if (score >= 90) return "bg-[#DB8B0D]"; // Gold - Mastered
    if (score >= 75) return "bg-[#A8E6CF]"; // Mint - Proficient
    if (score >= 60) return "bg-amber-500"; // Developing
    return "bg-[#1E3A5F]"; // Navy - Needs work
  };

  const getStatusBadge = (section: GroupedSection) => {
    if (section.hasBadge) {
      return (
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#DB8B0D]/10 text-[#DB8B0D] rounded-full text-xs font-semibold">
          <Trophy className="w-3.5 h-3.5" />
          Mastered
        </div>
      );
    }
    if (section.isAtRisk) {
      return (
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#1E3A5F]/10 text-[#1E3A5F] dark:text-slate-300 rounded-full text-xs font-semibold">
          <AlertTriangle className="w-3.5 h-3.5" />
          At Risk
        </div>
      );
    }
    if (section.score >= 75) {
      return (
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#A8E6CF]/30 text-emerald-800 dark:text-emerald-400 rounded-full text-xs font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Proficient
        </div>
      );
    }
    if (section.score > 0) {
      return (
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-full text-xs font-semibold">
          <Clock className="w-3.5 h-3.5" />
          In Progress
        </div>
      );
    }
    return (
      <div className="flex items-center gap-1.5 px-2.5 py-1 bg-muted text-muted-foreground rounded-full text-xs font-semibold">
        Not Started
      </div>
    );
  };

  const nationalSections = groupedData?.sections.filter(s => !s.isTexas) || [];
  const texasSections = groupedData?.sections.filter(s => s.isTexas) || [];
  
  // Calculate average scores for section groups
  const nationalAvgScore = nationalSections.length > 0 
    ? Math.round(nationalSections.reduce((sum, s) => sum + s.score, 0) / nationalSections.length) 
    : 0;
  const stateAvgScore = texasSections.length > 0 
    ? Math.round(texasSections.reduce((sum, s) => sum + s.score, 0) / texasSections.length) 
    : 0;

  return (
    <div className="flex-1 min-h-screen bg-[#F9FAFB] dark:bg-background text-foreground">
      <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Unified Hero Section */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Card className="bg-slate-50 dark:bg-slate-900/50 rounded-3xl p-6 sm:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left: Welcome + Readiness Arc (North Star) */}
              <div className="lg:col-span-2 flex flex-col sm:flex-row items-center gap-6">
                {/* Readiness Ring */}
                <div className="flex flex-col items-center flex-shrink-0">
                  <div className="relative w-36 h-36">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="6"
                        className="text-muted/20"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="#DB8B0D"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={`${overallReadiness * 2.64} 264`}
                        className="transition-all duration-1000 ease-out"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-4xl font-bold text-[#1E3A5F] dark:text-slate-100" data-testid="text-readiness-percent">
                        {overallReadiness}%
                      </span>
                      <span className="text-xs text-muted-foreground">Ready</span>
                    </div>
                  </div>
                </div>
                
                {/* Welcome + Stats */}
                <div className="flex-1 text-center sm:text-left">
                  <p className="text-sm text-muted-foreground">Welcome back,</p>
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#1E3A5F] dark:text-slate-100 whitespace-nowrap">
                    {user?.displayName || username}
                  </h1>
                  <p className="text-sm text-muted-foreground mt-4 mb-5">
                    {groupedData?.masteredCount || 0} sections mastered, {groupedData?.atRiskCount || 0} need attention
                  </p>
                  
                  {/* Quick Stats Row */}
                  <div className="flex flex-wrap items-center gap-4 justify-center sm:justify-start">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Mastered:</span>
                      <span className="font-bold text-[#1E3A5F] dark:text-slate-100" data-testid="text-questions-mastered">
                        {groupedData?.trueMasteredQuestionCount || 0}
                      </span>
                    </div>
                    <div className="w-px h-4 bg-border" />
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Streak:</span>
                      <span className="font-bold text-[#DB8B0D]" data-testid="text-current-streak">
                        {currentStreak} {currentStreak === 1 ? "day" : "days"}
                      </span>
                    </div>
                    <div className="w-px h-4 bg-border" />
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Exam:</span>
                      {daysToExam !== null ? (
                        <span className="font-bold text-[#1E3A5F] dark:text-slate-100" data-testid="text-days-to-exam">
                          {daysToExam} days
                        </span>
                      ) : showExamDatePicker ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="date"
                            value={selectedExamDate}
                            onChange={(e) => setSelectedExamDate(e.target.value)}
                            min={new Date().toISOString().split('T')[0]}
                            className="text-sm border rounded px-2 py-1 bg-background"
                            data-testid="input-exam-date"
                          />
                          <Button 
                            size="sm" 
                            onClick={() => {
                              if (user?.id && selectedExamDate) {
                                updateExamDate.mutate(selectedExamDate);
                              }
                            }}
                            disabled={!selectedExamDate || !user?.id || updateExamDate.isPending}
                            data-testid="button-save-exam-date"
                          >
                            {updateExamDate.isPending ? "..." : "Save"}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setShowExamDatePicker(false)}
                            data-testid="button-cancel-exam-date"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setShowExamDatePicker(true)}
                          className="flex items-center gap-1 text-[#DB8B0D] border-[#DB8B0D]/30"
                          data-testid="button-set-exam-date"
                        >
                          <Calendar className="w-3 h-3" />
                          Set Date
                        </Button>
                      )}
                    </div>
                  </div>
                  
                  {/* Visual Guidance Hint */}
                  {(groupedData?.trueMasteredQuestionCount || 0) < 10 && (
                    <p className="text-xs text-[#DB8B0D] font-medium mt-3" data-testid="text-badge-hint">
                      Get {10 - (groupedData?.trueMasteredQuestionCount || 0)} more right to unlock your first Mastery Badge!
                    </p>
                  )}
                  
                  {/* Smart Action Button */}
                  <div className="mt-5">
                    {!dailyComplete ? (
                      <Link href="/daily">
                        <Button 
                          className="bg-[#DB8B0D] hover:bg-[#DB8B0D]/90 text-white px-6 py-2.5 rounded-xl text-base font-semibold"
                          data-testid="button-smart-action"
                        >
                          <Zap className="w-5 h-5 mr-2" />
                          Start Daily Challenge
                        </Button>
                      </Link>
                    ) : groupedData?.weakestSection ? (
                      <Link href={`/practice?section=${groupedData.weakestSection.code}`}>
                        <Button 
                          className="bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white px-6 py-2.5 rounded-xl text-base font-semibold"
                          data-testid="button-smart-action"
                        >
                          <Target className="w-5 h-5 mr-2" />
                          Master: {SECTION_NAMES[groupedData.weakestSection.code] || `Section ${groupedData.weakestSection.code}`}
                        </Button>
                      </Link>
                    ) : (
                      <Link href="/practice">
                        <Button 
                          className="bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white px-6 py-2.5 rounded-xl text-base font-semibold"
                          data-testid="button-smart-action"
                        >
                          <ArrowRight className="w-5 h-5 mr-2" />
                          Continue Practice
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Right: Activity Chart (Subtle) */}
              <div className="flex flex-col items-center justify-center p-4 bg-slate-100/50 dark:bg-slate-800/30 rounded-2xl">
                <p className="text-xs font-medium text-muted-foreground mb-2">Last 7 Days</p>
                <div className="flex items-end gap-1.5 h-12">
                  {(activityData?.activity || []).map((day, idx) => {
                    const maxCount = Math.max(...(activityData?.activity || []).map(d => d.count), 1);
                    const heightPercent = maxCount > 0 ? (day.count / maxCount) * 100 : 0;
                    return (
                      <div
                        key={idx}
                        className="w-4 bg-[#1E3A5F]/60 dark:bg-slate-400/60 rounded-t-sm transition-all duration-300"
                        style={{ height: `${Math.max(heightPercent, 8)}%` }}
                        title={`${day.date}: ${day.count} questions`}
                        data-testid={`activity-bar-${idx}`}
                      />
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground mt-2">Questions Answered</p>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Quick Actions Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          
          {/* Daily Challenge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="h-full"
          >
            <Card className="p-5 rounded-2xl border-2 border-transparent hover:border-[#DB8B0D]/30 transition-colors h-full flex flex-col">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 bg-[#1E3A5F] rounded-xl">
                  <Zap className="w-4 h-4 text-[#DB8B0D]" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1E3A5F] dark:text-slate-100 text-sm">Daily Challenge</h3>
                  <p className="text-xs text-muted-foreground">5 quick questions</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground flex-1">
                Build your streak with a quick session.
              </p>
              <Link href="/daily" className="mt-3">
                <Button 
                  size="sm"
                  className="w-full rounded-xl bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white"
                  data-testid="button-daily-challenge"
                >
                  Start <ArrowRight className="w-3 h-3 ml-1" />
                </Button>
              </Link>
            </Card>
          </motion.div>

          {/* Mastery Challenge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="h-full"
          >
            <Card className="p-5 rounded-2xl border-2 border-transparent hover:border-[#DB8B0D]/30 transition-colors h-full flex flex-col">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 bg-[#DB8B0D] rounded-xl">
                  <Award className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1E3A5F] dark:text-slate-100 text-sm">Mastery Challenge</h3>
                  <p className="text-xs text-muted-foreground">10 hard questions</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground flex-1">
                Score 80% to earn a badge.
              </p>
              <Link href="/challenge/I" className="mt-3">
                <Button 
                  size="sm"
                  className="w-full rounded-xl bg-[#DB8B0D] hover:bg-[#DB8B0D]/90 text-white"
                  data-testid="button-mastery-challenge"
                >
                  Challenge <Trophy className="w-3 h-3 ml-1" />
                </Button>
              </Link>
            </Card>
          </motion.div>

          {/* Weakest Area */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="h-full"
          >
            <Card className="p-5 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-[#F1F5F9] dark:bg-slate-800/50 h-full flex flex-col">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 bg-[#1E3A5F] rounded-xl">
                  <Target className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1E3A5F] dark:text-slate-100 text-sm">Weakest Area</h3>
                  <p className="text-xs text-muted-foreground">AI-detected gap</p>
                </div>
              </div>
              {groupedData?.weakestSection ? (
                <>
                  <p className="text-xs text-muted-foreground flex-1">
                    {SECTION_NAMES[groupedData.weakestSection.code] || `Section ${groupedData.weakestSection.code}`} at {groupedData.weakestSection.score}%
                  </p>
                  <Link href={`/practice?section=${groupedData.weakestSection.code}`} className="mt-3">
                    <Button 
                      size="sm"
                      className="w-full rounded-xl bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white"
                      data-testid="button-fix-weakness"
                    >
                      Fix Now <ArrowRight className="w-3 h-3 ml-1" />
                    </Button>
                  </Link>
                </>
              ) : (
                <p className="text-xs text-muted-foreground flex-1">
                  Complete practice to get AI insights.
                </p>
              )}
            </Card>
          </motion.div>
        </div>

        {/* Spacer for visual breathing room */}
        <div className="h-2" />

        {/* National Sections Accordion */}
        {nationalSections.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="max-w-4xl mx-auto"
          >
            <Collapsible open={nationalGroupOpen} onOpenChange={setNationalGroupOpen}>
              <CollapsibleTrigger asChild>
                <button 
                  className="w-full flex items-center justify-between mb-4 group hover-elevate active-elevate-2 rounded-lg p-2 focus:outline-none focus:ring-0"
                  data-testid="button-toggle-national-sections"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-1.5 h-7 bg-[#1E3A5F] rounded-full" />
                    <h2 className="text-lg font-bold text-[#1E3A5F] dark:text-slate-100">
                      National Exam Sections
                    </h2>
                  </div>
                  <div className="flex items-center gap-3">
                    {!nationalGroupOpen && (
                      <div className="flex items-center gap-2">
                        <Progress value={nationalAvgScore} className="w-16 h-2" />
                        <span className="text-sm font-medium text-muted-foreground">{nationalAvgScore}%</span>
                      </div>
                    )}
                    <ChevronDown className={`w-5 h-5 text-muted-foreground transition-transform duration-200 ${nationalGroupOpen ? 'rotate-0' : '-rotate-90'}`} />
                  </div>
                </button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="space-y-3 pl-1">
                  {nationalSections.map((section, idx) => (
                    <SectionCard
                      key={section.code}
                      section={section}
                      isOpen={openSections.has(section.code)}
                      onToggle={() => toggleSection(section.code)}
                      getSectionName={getSectionName}
                      getStatusColor={getStatusColor}
                      getStatusBadge={getStatusBadge}
                      index={idx}
                    />
                  ))}
                </div>
              </CollapsibleContent>
            </Collapsible>
          </motion.section>
        )}

        {/* Texas Sections Accordion */}
        {texasSections.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="max-w-4xl mx-auto"
          >
            <Collapsible open={stateGroupOpen} onOpenChange={setStateGroupOpen}>
              <CollapsibleTrigger asChild>
                <button 
                  className="w-full flex items-center justify-between mb-4 group hover-elevate active-elevate-2 rounded-lg p-2 focus:outline-none focus:ring-0"
                  data-testid="button-toggle-state-sections"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-1.5 h-7 bg-[#DB8B0D] rounded-full" />
                    <h2 className="text-lg font-bold text-[#1E3A5F] dark:text-slate-100">
                      Texas State Sections
                    </h2>
                  </div>
                  <div className="flex items-center gap-3">
                    {!stateGroupOpen && (
                      <div className="flex items-center gap-2">
                        <Progress value={stateAvgScore} className="w-16 h-2" />
                        <span className="text-sm font-medium text-muted-foreground">{stateAvgScore}%</span>
                      </div>
                    )}
                    <ChevronDown className={`w-5 h-5 text-muted-foreground transition-transform duration-200 ${stateGroupOpen ? 'rotate-0' : '-rotate-90'}`} />
                  </div>
                </button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="space-y-3 pl-1">
                  {texasSections.map((section, idx) => (
                    <SectionCard
                      key={`TX-${section.code}`}
                      section={section}
                      isOpen={openSections.has(`TX-${section.code}`)}
                      onToggle={() => toggleSection(`TX-${section.code}`)}
                      getSectionName={getSectionName}
                      getStatusColor={getStatusColor}
                      getStatusBadge={getStatusBadge}
                      index={idx}
                    />
                  ))}
                </div>
              </CollapsibleContent>
            </Collapsible>
          </motion.section>
        )}

        {/* Empty State */}
        {(!groupedData?.sections || groupedData.sections.length === 0) && (
          <Card className="p-12 rounded-2xl text-center">
            <div className="w-16 h-16 bg-[#1E3A5F]/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Target className="w-8 h-8 text-[#1E3A5F]" />
            </div>
            <h3 className="text-lg font-bold text-[#1E3A5F] dark:text-slate-100 mb-2">
              Ready to Begin?
            </h3>
            <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
              Start practicing to see your progress across all exam sections.
            </p>
            <Link href="/practice">
              <Button className="rounded-xl bg-[#1E3A5F] hover:bg-[#1E3A5F]/90">
                Start Practice <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </Card>
        )}
        </div>

      <SocraticDrawer userId={user?.id} studyTrack={user?.studyTrack || undefined} />
      
      {/* Dynamic Mastery Milestone Modal */}
      <MasteryModal
        isOpen={showMilestoneModal}
        onClose={handleMilestoneClose}
        milestone={activeMilestone}
      />
      
      {/* Victory Modal for Section Mastery */}
      <AnimatePresence>
        {showVictoryModal && victorySection && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            onClick={handleVictoryClose}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: "spring", damping: 20, stiffness: 300 }}
              className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-md mx-4 text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              data-testid="modal-victory"
            >
              <div className="w-20 h-20 bg-[#DB8B0D]/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trophy className="w-10 h-10 text-[#DB8B0D]" />
              </div>
              
              <h2 className="text-2xl font-bold text-[#1E3A5F] dark:text-slate-100 mb-3">
                Section Mastered!
              </h2>
              
              <p className="text-lg font-semibold text-[#DB8B0D] mb-4">
                {victorySection.name}
              </p>
              
              <p className="text-muted-foreground mb-6">
                You've locked in this knowledge. That's one step closer to your Texas Real Estate License!
              </p>
              
              <Button
                onClick={handleVictoryClose}
                className="bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white px-8 py-3 rounded-xl text-base font-semibold"
                data-testid="button-keep-going"
              >
                Keep Going
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Section Card Component
// Helper to get subsection title
function getSubsectionTitle(sectionCode: string, subsectionCode: string, isTexas: boolean): string {
  const titles = isTexas ? TEXAS_SUBSECTION_TITLES : SUBSECTION_TITLES;
  return titles[sectionCode]?.[subsectionCode] || subsectionCode;
}

function SectionCard({
  section,
  isOpen,
  onToggle,
  getSectionName,
  getStatusColor,
  getStatusBadge,
  index,
}: {
  section: GroupedSection;
  isOpen: boolean;
  onToggle: () => void;
  getSectionName: (s: GroupedSection) => string;
  getStatusColor: (score: number) => string;
  getStatusBadge: (s: GroupedSection, showFixNow?: boolean) => JSX.Element;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <Collapsible open={isOpen} onOpenChange={onToggle}>
        <Card className="rounded-2xl overflow-hidden">
          <CollapsibleTrigger asChild>
            <button 
              className="w-full p-5 flex items-center justify-between gap-4 text-left hover-elevate active-elevate-2"
              data-testid={`button-section-${section.displayCode}`}
            >
              <div className="flex items-center gap-4 flex-1 min-w-0">
                {/* Section Number Badge */}
                <div className="flex-shrink-0 w-12 h-12 bg-[#1E3A5F] rounded-xl flex items-center justify-center">
                  <span className="text-white font-bold text-sm">
                    {section.displayCode}
                  </span>
                </div>
                
                {/* Section Info */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-[#1E3A5F] dark:text-slate-100 truncate">
                    {getSectionName(section)}
                  </h3>
                  <div className="flex items-center gap-3 mt-1 flex-wrap">
                    <span className="text-sm text-muted-foreground">
                      {section.subsections.length} topics
                    </span>
                    {getStatusBadge(section)}
                  </div>
                </div>
              </div>

              {/* Progress and Arrow */}
              <div className="flex items-center gap-4 flex-shrink-0">
                <div className="hidden sm:flex items-center gap-3 w-32">
                  <Progress 
                    value={section.score} 
                    className="h-2 bg-muted [&>div]:bg-[#A8E6CF]"
                  />
                  <span className="text-sm font-semibold text-[#1E3A5F] dark:text-slate-100 w-10 text-right">
                    {section.score}%
                  </span>
                </div>
                <ChevronDown 
                  className={`w-5 h-5 text-muted-foreground transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </button>
          </CollapsibleTrigger>

          <AnimatePresence>
            {isOpen && (
              <CollapsibleContent forceMount>
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-5 pt-2 border-t border-border/50">
                    {/* Mobile progress bar */}
                    <div className="sm:hidden flex items-center gap-3 mb-4">
                      <Progress 
                        value={section.score} 
                        className="h-2 bg-muted flex-1 [&>div]:bg-[#A8E6CF]"
                      />
                      <span className="text-sm font-semibold text-[#1E3A5F] dark:text-slate-100">
                        {section.score}%
                      </span>
                    </div>

                    {/* Subsections Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {section.subsections.map((sub) => (
                        <div
                          key={sub.code}
                          className={`p-3 rounded-xl border ${
                            sub.isAtRisk 
                              ? 'border-[#1E3A5F]/30 bg-slate-100/50 dark:border-slate-700 dark:bg-slate-800/30' 
                              : 'border-border/50 bg-muted/30'
                          }`}
                          data-testid={`subsection-${section.code}-${sub.code}`}
                        >
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <div className="flex-1 min-w-0">
                              <span className="text-xs font-medium text-muted-foreground">
                                {section.displayCode}.{sub.code}
                              </span>
                              <p className="text-sm font-medium text-[#1E3A5F] dark:text-slate-200 truncate">
                                {getSubsectionTitle(section.code, sub.code, section.isTexas)}
                              </p>
                            </div>
                            <span className={`text-xs font-semibold flex-shrink-0 ${
                              sub.score >= 90 ? 'text-[#DB8B0D]' :
                              sub.score >= 75 ? 'text-emerald-700 dark:text-emerald-400' :
                              sub.score >= 60 ? 'text-amber-600 dark:text-amber-400' :
                              sub.score > 0 ? 'text-[#1E3A5F] dark:text-slate-300' :
                              'text-muted-foreground'
                            }`}>
                              {sub.score > 0 ? `${sub.score}%` : 'New'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Progress 
                              value={sub.score} 
                              className={`h-1.5 flex-1 ${
                                sub.isAtRisk ? '[&>div]:bg-[#1E3A5F]' : '[&>div]:bg-[#A8E6CF]'
                              }`}
                            />
                            <span className="text-xs text-muted-foreground">
                              {sub.questionCount} Q
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Action Buttons */}
                    <div className="mt-4 pt-4 border-t border-border/50 flex justify-between items-center gap-3 flex-wrap">
                      {/* Feature 2: At Risk Quick-Fix Button - outside trigger to avoid nesting */}
                      {section.isAtRisk && (
                        <Link href={`/practice?section=${section.code}${section.isTexas ? '&isTexas=true' : ''}`}>
                          <Button 
                            className="rounded-xl bg-[#DB8B0D] hover:bg-[#DB8B0D]/90 text-white"
                            data-testid={`button-fix-now-${section.code}`}
                          >
                            <Target className="w-4 h-4 mr-2" />
                            Fix Now (5 Questions)
                          </Button>
                        </Link>
                      )}
                      <div className="flex-1" />
                      <Link href={`/challenge/${section.code}`}>
                        <Button 
                          variant="outline" 
                          className="rounded-xl"
                          data-testid={`button-challenge-section-${section.code}`}
                        >
                          Take Challenge <Award className="w-4 h-4 ml-2" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </motion.div>
              </CollapsibleContent>
            )}
          </AnimatePresence>
        </Card>
      </Collapsible>
    </motion.div>
  );
}
