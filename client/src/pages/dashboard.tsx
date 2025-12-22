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
  Clock
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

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

const SUBSECTION_NAMES: Record<string, string> = {
  "A": "Fundamentals",
  "B": "Core Concepts", 
  "C": "Applications",
  "D": "Advanced Topics",
  "E": "Specialized Areas",
  "F": "Procedures",
  "G": "Calculations",
  "General": "General Topics",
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
  atRiskCount: number;
  weakestSection: { code: string; score: number } | null;
}

export default function Dashboard() {
  const [username, setUsername] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const [openSections, setOpenSections] = useState<Set<string>>(new Set());

  useEffect(() => {
    const stored = localStorage.getItem("passfirst_user");
    if (!stored) {
      setLocation("/onboarding");
    } else {
      setUsername(stored);
    }
  }, [setLocation]);

  const { data: user, isLoading: userLoading } = useUser(username || "");
  
  // Fetch grouped mastery data for accordion
  const { data: groupedData, isLoading: masteryLoading } = useQuery<GroupedMasteryData>({
    queryKey: ["/api/mastery/grouped", user?.id],
    enabled: !!user?.id,
  });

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
    if (score >= 75) return "bg-blue-500"; // Proficient
    if (score >= 60) return "bg-amber-500"; // Developing
    return "bg-red-500"; // Needs work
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
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-red-500/10 text-red-600 dark:text-red-400 rounded-full text-xs font-semibold">
          <AlertTriangle className="w-3.5 h-3.5" />
          At Risk
        </div>
      );
    }
    if (section.score >= 75) {
      return (
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-full text-xs font-semibold">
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

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
        
        {/* Header */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1E3A5F] dark:text-slate-100">
              Welcome back, {user?.displayName || username}
            </h1>
            <p className="text-muted-foreground mt-1">
              {groupedData?.masteredCount || 0} sections mastered, {groupedData?.atRiskCount || 0} need attention
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-4 py-2 bg-card border border-border rounded-full text-sm font-medium flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#DB8B0D] fill-current" />
              <span>5 day streak</span>
            </div>
          </div>
        </header>

        {/* Big 3 Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          
          {/* Daily Challenge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0 }}
          >
            <Card className="p-6 rounded-2xl border-2 border-transparent hover:border-[#DB8B0D]/30 transition-colors h-full">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-[#1E3A5F] rounded-xl">
                  <Zap className="w-5 h-5 text-[#DB8B0D]" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1E3A5F] dark:text-slate-100">Daily Challenge</h3>
                  <p className="text-xs text-muted-foreground">5 quick questions</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Build your streak with a quick 5-question session.
              </p>
              <Link href="/practice">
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
          >
            <Card className="p-6 rounded-2xl border-2 border-transparent hover:border-[#DB8B0D]/30 transition-colors h-full">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-[#DB8B0D] rounded-xl">
                  <Award className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1E3A5F] dark:text-slate-100">Mastery Challenge</h3>
                  <p className="text-xs text-muted-foreground">10 hard questions</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Score 80% to earn a badge. Hard mode only.
              </p>
              <Link href="/challenge/I">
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
          >
            <Card className="p-6 rounded-2xl border-2 border-red-500/20 bg-red-50/50 dark:bg-red-950/10 h-full">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-red-500 rounded-xl">
                  <Target className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1E3A5F] dark:text-slate-100">Weakest Area</h3>
                  <p className="text-xs text-muted-foreground">AI-detected gap</p>
                </div>
              </div>
              {groupedData?.weakestSection ? (
                <>
                  <p className="text-sm text-muted-foreground mb-4">
                    Section {groupedData.weakestSection.code} needs work at {groupedData.weakestSection.score}%.
                  </p>
                  <Link href={`/practice?section=${groupedData.weakestSection.code}`}>
                    <Button 
                      variant="destructive"
                      className="w-full rounded-xl"
                      data-testid="button-fix-weakness"
                    >
                      Fix Now <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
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
    </div>
  );
}

// Section Card Component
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
  getStatusBadge: (s: GroupedSection) => JSX.Element;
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
                  <div className="flex items-center gap-3 mt-1">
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
                    className="h-2 bg-muted"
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
                        className="h-2 bg-muted flex-1"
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
                              ? 'border-red-200 bg-red-50/50 dark:border-red-900 dark:bg-red-950/20' 
                              : 'border-border/50 bg-muted/30'
                          }`}
                          data-testid={`subsection-${section.code}-${sub.code}`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-sm font-medium text-[#1E3A5F] dark:text-slate-200">
                              {section.code}.{sub.code}
                            </span>
                            <span className={`text-xs font-semibold ${
                              sub.score >= 90 ? 'text-[#DB8B0D]' :
                              sub.score >= 75 ? 'text-blue-600 dark:text-blue-400' :
                              sub.score >= 60 ? 'text-amber-600 dark:text-amber-400' :
                              sub.score > 0 ? 'text-red-600 dark:text-red-400' :
                              'text-muted-foreground'
                            }`}>
                              {sub.score > 0 ? `${sub.score}%` : 'New'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Progress 
                              value={sub.score} 
                              className={`h-1.5 flex-1 ${
                                sub.isAtRisk ? '[&>div]:bg-red-500' : '[&>div]:bg-[#DB8B0D]'
                              }`}
                            />
                            <span className="text-xs text-muted-foreground">
                              {sub.questionCount} Q
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Challenge Button */}
                    <div className="mt-4 pt-4 border-t border-border/50 flex justify-end">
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
