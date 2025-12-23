import { useEffect, useState } from "react";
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

// --- TROPHY LIBRARY (Custom Adobe SVGs from MasterDashboard) ---
const TrophyBase = ({ children, isLocked, className = "w-24 h-24" }: { children: React.ReactNode; isLocked: boolean; className?: string }) => (
  <div className={`${isLocked ? 'grayscale opacity-30 brightness-50' : 'drop-shadow-lg'} transition-all duration-500`}>
    {children}
  </div>
);

const TrophyIcons = {
  StarMedal: ({ isLocked, size = "w-24 h-24" }: { isLocked: boolean; size?: string }) => (
    <TrophyBase isLocked={isLocked} className={size}>
      <svg viewBox="0 0 235 258" fill="none" className={size}>
        <path d="M110 4.1c2.3-5.4 10.4-5.3 13.3-.5 9 15.1 16.5 31.2 24.3 46.9 1.2 2.4 3.5 4.1 6.1 4.5 15.9 2.7 31.8 5.8 47.7 8.2 5.2-.2 10.8 6.8 6.8 11.3-10.4 13.4-24 23.9-34.8 36.8-1.4 1.7-2.1 3.8-2 6 .9 13.8 4.9 27.3 6.6 41.1.7 5.8 6.9 9.1 12.1 6.4 10.7-5.5 22.2-9.4 34.4-8.8 1.9-.4 3.6 0 5.1.7 3.4 1.6 5.3 5.4 4.6 9.1-6.6 34.3-27.2 66.9-58 84.1-16.7 9.6-39.2 10.6-55-.9-2.9-2.1-6.7-2.2-9.6-.3-8.6 5.7-18.7 9.3-29.2 8-22.6-2.3-42.5-16.6-56.2-34.2-12.8-16.7-23.1-36.7-25.7-58.3-1-4.5 3.2-9.7 7.9-9.1 13 .4 25.6 4.4 37 10.6 5 2.7 11.1-.2 12.2-5.7 2.7-13.3 5.4-26.5 7.7-39.9.4-2.4-.3-5-1.9-6.8-11.5-13.4-24.3-25.6-35.3-39.4-1.7-1.5-1.9-3.2-1.4-4.9.8-3.1 3.4-5.4 6.6-5.9 16.3-3 32.8-4.8 49.2-7.7 3.7 0 4.6-3.9 6.1-6.5.2-.3.3-.5.4-.8 6.7-14.9 13.8-29.5 21.3-43.9z" fill="black"/>
        <path d="M109.3 28.7c3.1-6.3 12-6.3 15 0 5.2 10.7 10.3 21.6 15.9 32.1 1.6 4.1 6.3 4.3 10.1 5.2.2 0 .3.1.5.1 9.5 1.6 19 3.2 28.5 4.9 6.8 1.2 9.3 9.5 4.4 14.3-8.1 7.8-16.4 15.3-23.3 24.2-1.5 2-2 4.5-1.5 6.9 2.4 10.9 4.4 21.9 6.4 32.9 1.3 6.8-5.8 12.1-12.1 9-11-5.6-22.2-10.9-33.4-16.1-2.3-1.1-5-1-7.3.1-9.8 5-19.6 9.8-29.5 14.6-6.2 3-13.2-2.4-11.8-9.2 1.9-9.4 3.6-18.8 5.1-28.2.1-.3.1-.7.2-1 1.7-6.3-4-10.6-7.6-15-5.9-6.2-11.7-12.5-17.5-18.8-4.6-4.9-1.8-13 4.9-14 10.9-1.6 21.7-3.4 32.5-5.4 2.7-.5 5-2.3 6.1-4.8 4.7-10.6 9.3-21.3 14.4-31.7z" fill="#FDC56F"/>
        <path d="M15.2 180.2c-2.2-6.5 3.9-12.8 10.4-10.7 19.6 6.1 35.6 21 51.2 34.2 7.2 7.4 19.8 2.6 26.9 10.1 4 4.5 7.3 10.5 6.7 16.7-.1 1.1-.5 2.2-1 3.1-4.7 8.5-14.6 13.8-24.1 13-17.5-1.1-33-11.4-44.7-23.8-11.3-12.2-19.9-26.8-25.2-42.6z" fill="#80BAE1"/>
      </svg>
    </TrophyBase>
  ),
  GrandTrophy: ({ isLocked, size = "w-24 h-24" }: { isLocked: boolean; size?: string }) => (
    <TrophyBase isLocked={isLocked} className={size}>
      <svg viewBox="0 0 232 276" fill="none" className={size}>
        <path d="M36.4 5.8c-.8-4 4-6.3 7.3-5.7 49 0 98.1-.3 147.1.1.4 0 .7.2 1 .4.8.8 1.9 1.8 2.7 2.6.3.3.5.6.5 1 .7 12-1.1 23.9-1.2 35.8 0 .8.6 1.5 1.4 1.5 11.4.1 26.3-4.4 33.7 6.8.1.1.1.2.2.3 6.5 15.5-.2 32.7-8.2 46.3 0 0 0 .1-.1.1-12.5 18.5-31.8 33.5-54.2 37.2-.4.1-.7.3-.9.6-8.1 11.3-19.3 20.3-32.2 25.6-.7.3-1 1-.9 1.6 1.9 10 3.6 20.1 4.8 30.2.1.7.7 1.3 1.5 1.3 14.6.2 29.5-1.1 44 1.2.6.1 1.1.5 1.2 1.1 3.3 13.6.2 28.2.9 42.3 0 .7.6 1.3 1.3 1.4 5 .4 12.3-1.9 13.4 4.5 1 10.3 2.5 21.4-.9 31.4-.2.6-.8 1-1.4 1-52.1 1-104.3-.1-156.4.5-3.6.4-7.4-.5-8.8-4.1-.1-.2-.1-.4-.1-.6-.3-9.4-.1-18.8.3-28.2 0-.2.1-.4.1-.6 2.5-5.4 9.2-3.6 14.3-4 .8-.1 1.4-.7 1.3-1.5-.3-13.1-1-26.2-.4-39.2.5-5.2 6.4-4.5 10.2-5 0 0 .1 0 .1 0 12.8-.4 25.5-.1 38.3-.2.8 0 1.4-.6 1.5-1.3 1-9.9 1.7-19.9 2.8-29.8.1-.7-.3-1.3-1-1.6-13.7-5-25.4-14.5-34.1-26.1-.2-.3-.6-.5-.9-.6-30.7-5.3-58.1-29.5-63.6-60.8-1.8-9.9-2.3-23 7.4-29 .1-.1.2-.1.3-.2 8.5-3.1 17.7-2.4 26.6-1.8.9.1 1.6-.6 1.6-1.5-.2-11.1-.8-22.2-.6-33.4z" fill="black"/>
        <path d="M47.5 11.1c45-.8 90.1-.2 135.1-.1.9 0 1.5.7 1.5 1.6-2.3 42.2-6.3 87.9-34.7 121.5-11.2 14.1-31 18.9-47.9 13.5-16.7-4.3-26.2-20.1-34.3-34-17-31.2-19.1-67.7-19.7-102.4z" fill="#FEC770"/>
        <path d="M58.5 202.5c38 .5 75.9 0 113.9.2.8 0 1.5.7 1.5 1.5-.1 10.8 0 21.6-.2 32.4 0 .8-.7 1.5-1.5 1.5-37.6-1.4-75.1.2-112.7-.5-.8 0-1.5-.7-1.5-1.6.6-11.2.5-22.3.5-33.5z" fill="#84C0E2"/>
      </svg>
    </TrophyBase>
  )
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
  const [showExamDatePicker, setShowExamDatePicker] = useState(false);
  const [selectedExamDate, setSelectedExamDate] = useState("");
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [milestoneAcknowledged, setMilestoneAcknowledged] = useState(() => {
    return localStorage.getItem("passfirst_milestone_10_acknowledged") === "true";
  });
  
  // Check if daily challenge was completed today
  const isDailyChallengeComplete = () => {
    const lastCompleted = localStorage.getItem("passfirst_daily_completed_date");
    const today = new Date().toISOString().split('T')[0];
    return lastCompleted === today;
  };
  
  const [dailyComplete, setDailyComplete] = useState(isDailyChallengeComplete());

  useEffect(() => {
    const stored = localStorage.getItem("passfirst_user");
    if (!stored) {
      setLocation("/onboarding");
    } else {
      setUsername(stored);
    }
  }, [setLocation]);
  
  // Refresh daily challenge status when returning to dashboard
  useEffect(() => {
    setDailyComplete(isDailyChallengeComplete());
  }, []);
  
  const handleMilestoneClose = () => {
    setShowMilestoneModal(false);
    setMilestoneAcknowledged(true);
    localStorage.setItem("passfirst_milestone_10_acknowledged", "true");
  };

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
  
  // Mastery Milestone detection: Show modal when reaching 10 mastered questions (first time only)
  useEffect(() => {
    const masteredCount = groupedData?.trueMasteredQuestionCount || 0;
    if (masteredCount >= 10 && !milestoneAcknowledged) {
      setShowMilestoneModal(true);
    }
  }, [groupedData?.trueMasteredQuestionCount, milestoneAcknowledged]);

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

  // Calculate overall readiness (average of all section scores)
  const overallReadiness = groupedData?.sections && groupedData.sections.length > 0
    ? Math.round(groupedData.sections.reduce((sum, s) => sum + s.score, 0) / groupedData.sections.length)
    : 0;

  return (
    <div className="min-h-screen bg-[#F9FAFB] dark:bg-background text-foreground">
      <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
        
        {/* Hero Command Center */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Card className="bg-slate-50 dark:bg-slate-900/50 rounded-3xl p-6 sm:p-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              
              {/* Left: Readiness Ring */}
              <div className="flex flex-col items-center">
                <div className="relative w-32 h-32">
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
                    <span className="text-3xl font-bold text-[#1E3A5F] dark:text-slate-100" data-testid="text-readiness-percent">
                      {overallReadiness}%
                    </span>
                    <span className="text-xs text-muted-foreground">Ready</span>
                  </div>
                </div>
                <p className="text-sm font-medium text-[#1E3A5F] dark:text-slate-200 mt-2">
                  Exam Readiness
                </p>
              </div>

              {/* Center: Activity Sparkline - Connected to Database */}
              <div className="flex flex-col items-center">
                <p className="text-sm font-medium text-[#1E3A5F] dark:text-slate-200 mb-3">Last 7 Days</p>
                <div className="flex items-end gap-1 h-16">
                  {(activityData?.activity || []).map((day, idx) => {
                    // Find max value for scaling
                    const maxCount = Math.max(...(activityData?.activity || []).map(d => d.count), 1);
                    const heightPercent = maxCount > 0 ? (day.count / maxCount) * 100 : 0;
                    return (
                      <div
                        key={idx}
                        className="w-6 bg-[#1E3A5F] dark:bg-slate-400 rounded-t-sm transition-all duration-300"
                        style={{ height: `${Math.max(heightPercent, 4)}%` }}
                        title={`${day.date}: ${day.count} questions`}
                        data-testid={`activity-bar-${idx}`}
                      />
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground mt-2">Questions Answered</p>
              </div>

              {/* Right: Quick Stats */}
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm text-muted-foreground">Questions Mastered</span>
                    <span className="text-lg font-bold text-[#1E3A5F] dark:text-slate-100" data-testid="text-questions-mastered">
                      {groupedData?.trueMasteredQuestionCount || 0}
                    </span>
                  </div>
                  {/* Visual Guidance Hint - Feature 4 */}
                  {(groupedData?.trueMasteredQuestionCount || 0) < 10 && (
                    <p className="text-xs text-[#DB8B0D] font-medium" data-testid="text-badge-hint">
                      Get {10 - (groupedData?.trueMasteredQuestionCount || 0)} more right to unlock your first Mastery Badge!
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm text-muted-foreground">Current Streak</span>
                  <span className="text-lg font-bold text-[#DB8B0D]" data-testid="text-current-streak">
                    3 days
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm text-muted-foreground">Days to Exam</span>
                  {daysToExam !== null ? (
                    <span className="text-lg font-bold text-[#1E3A5F] dark:text-slate-100" data-testid="text-days-to-exam">
                      {daysToExam}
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
            </div>

            {/* Trophy Room Preview */}
            <div className="pt-6 border-t border-border/50">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3">Trophy Room</h4>
              <div className="flex items-center gap-4">
                <TrophyIcons.StarMedal isLocked={(groupedData?.trueMasteredQuestionCount || 0) < 10} size="w-12 h-12" />
                <TrophyIcons.GrandTrophy isLocked={true} size="w-12 h-12" />
                <div className="w-12 h-12 bg-muted rounded-xl flex items-center justify-center">
                  <Trophy className="w-6 h-6 text-muted-foreground/30" />
                </div>
                <div className="w-12 h-12 bg-muted rounded-xl flex items-center justify-center">
                  <Award className="w-6 h-6 text-muted-foreground/30" />
                </div>
              </div>
            </div>

            {/* Welcome Banner with Smart Action Hero - Feature 1 */}
            <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700">
              <div className="text-center mb-4">
                <h1 className="text-xl sm:text-2xl font-bold text-[#1E3A5F] dark:text-slate-100">
                  Welcome back, {user?.displayName || username}
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                  {groupedData?.masteredCount || 0} sections mastered, {groupedData?.atRiskCount || 0} need attention
                </p>
              </div>
              
              {/* Smart Action Hero Button (GPS Logic) */}
              <div className="flex justify-center mt-4">
                {!dailyComplete ? (
                  <Link href="/daily">
                    <Button 
                      className="bg-[#DB8B0D] hover:bg-[#DB8B0D]/90 text-white px-8 py-3 rounded-xl text-base font-semibold"
                      data-testid="button-smart-action"
                    >
                      <Zap className="w-5 h-5 mr-2" />
                      Start Daily Challenge
                    </Button>
                  </Link>
                ) : groupedData?.weakestSection ? (
                  <Link href={`/practice?section=${groupedData.weakestSection.code}`}>
                    <Button 
                      className="bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white px-8 py-3 rounded-xl text-base font-semibold"
                      data-testid="button-smart-action"
                    >
                      <Target className="w-5 h-5 mr-2" />
                      Attack {SECTION_NAMES[groupedData.weakestSection.code] ? SECTION_NAMES[groupedData.weakestSection.code].split(' ')[0] : `Section ${groupedData.weakestSection.code}`}
                    </Button>
                  </Link>
                ) : (
                  <Link href="/practice">
                    <Button 
                      className="bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white px-8 py-3 rounded-xl text-base font-semibold"
                      data-testid="button-smart-action"
                    >
                      <ArrowRight className="w-5 h-5 mr-2" />
                      Continue Practice
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Big 3 Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          
          {/* Daily Challenge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0 }}
            className="h-full"
          >
            <Card className="p-6 rounded-2xl border-2 border-transparent hover:border-[#DB8B0D]/30 transition-colors h-full flex flex-col">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-[#1E3A5F] rounded-xl">
                  <Zap className="w-5 h-5 text-[#DB8B0D]" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1E3A5F] dark:text-slate-100">Daily Challenge</h3>
                  <p className="text-xs text-muted-foreground">5 quick questions</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground flex-1">
                Build your streak with a quick 5-question session.
              </p>
              <Link href="/daily" className="mt-4">
                <Button 
                  className="w-full rounded-xl bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white"
                  data-testid="button-daily-challenge"
                >
                  Start <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </Card>
          </motion.div>

          {/* Mastery Challenge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="h-full"
          >
            <Card className="p-6 rounded-2xl border-2 border-transparent hover:border-[#DB8B0D]/30 transition-colors h-full flex flex-col">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-[#DB8B0D] rounded-xl">
                  <Award className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1E3A5F] dark:text-slate-100">Mastery Challenge</h3>
                  <p className="text-xs text-muted-foreground">10 hard questions</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground flex-1">
                Score 80% to earn a badge. Hard mode only.
              </p>
              <Link href="/challenge/I" className="mt-4">
                <Button 
                  className="w-full rounded-xl bg-[#DB8B0D] hover:bg-[#DB8B0D]/90 text-white"
                  data-testid="button-mastery-challenge"
                >
                  Challenge <Trophy className="w-4 h-4 ml-2" />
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
            <Card className="p-6 rounded-2xl border-2 border-slate-200 bg-[#F1F5F9] dark:bg-slate-800/50 h-full flex flex-col">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-[#1E3A5F] rounded-xl">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1E3A5F] dark:text-slate-100">Weakest Area</h3>
                  <p className="text-xs text-muted-foreground">AI-detected gap</p>
                </div>
              </div>
              {groupedData?.weakestSection ? (
                <>
                  <p className="text-sm text-muted-foreground flex-1">
                    Section {groupedData.weakestSection.code}: {SECTION_NAMES[groupedData.weakestSection.code] || 'Unknown'} needs work at {groupedData.weakestSection.score}%.
                  </p>
                  <Link href={`/practice?section=${groupedData.weakestSection.code}`} className="mt-4">
                    <Button 
                      className="w-full rounded-xl bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white"
                      data-testid="button-fix-weakness"
                    >
                      Fix Now <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </>
              ) : (
                <p className="text-sm text-muted-foreground flex-1">
                  No weak areas detected yet. Complete some practice to get AI insights.
                </p>
              )}
            </Card>
          </motion.div>
        </div>

        {/* National Sections Accordion */}
        {nationalSections.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h2 className="text-lg font-bold text-[#1E3A5F] dark:text-slate-100 mb-4 flex items-center gap-2">
              <div className="w-1 h-6 bg-[#1E3A5F] rounded-full" />
              National Exam Sections
            </h2>
            <div className="space-y-3">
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
          </motion.section>
        )}

        {/* Texas Sections Accordion */}
        {texasSections.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <h2 className="text-lg font-bold text-[#1E3A5F] dark:text-slate-100 mb-4 flex items-center gap-2">
              <div className="w-1 h-6 bg-[#DB8B0D] rounded-full" />
              Texas State Sections
            </h2>
            <div className="space-y-3">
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
      
      {/* Mastery Milestone Modal - Feature 3 */}
      <AnimatePresence>
        {showMilestoneModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={handleMilestoneClose}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: "spring", damping: 20 }}
              className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              data-testid="modal-milestone"
            >
              {/* Custom StarMedal Trophy */}
              <div className="flex justify-center mb-6">
                <TrophyIcons.StarMedal isLocked={false} size="w-40 h-40" />
              </div>
              
              <div className="flex items-center justify-center gap-2 mb-4">
                <Sparkles className="w-6 h-6 text-[#DB8B0D]" />
                <h2 className="text-2xl font-bold text-[#1E3A5F] dark:text-slate-100">
                  Mastery Milestone!
                </h2>
                <Sparkles className="w-6 h-6 text-[#DB8B0D]" />
              </div>
              
              <p className="text-muted-foreground mb-6">
                You just mastered 10 core concepts. You are statistically closer to passing than ever before.
              </p>
              
              <Button
                onClick={handleMilestoneClose}
                className="w-full bg-[#1E3A5F] hover:bg-[#1E3A5F]/90 text-white py-4 rounded-2xl font-bold"
                data-testid="button-milestone-close"
              >
                KEEP CRUSHING IT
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
                        <Link href={`/practice?section=${section.code}`}>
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
