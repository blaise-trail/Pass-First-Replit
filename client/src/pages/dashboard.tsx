import { useEffect, useState } from "react";
import { useLocation, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "@/hooks/use-users";
import { useMastery } from "@/hooks/use-mastery";
import { SocraticDrawer } from "@/components/SocraticDrawer";
import { ReadinessGauge } from "@/components/ReadinessGauge";
import { HeatMap } from "@/components/HeatMap";
import { Button } from "@/components/ui/button";
import { Trophy, Calendar, ArrowRight, BookOpen, Brain, Zap, Award, Target } from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard() {
  const [username, setUsername] = useState<string | null>(null);
  const [, setLocation] = useLocation();

  useEffect(() => {
    const stored = localStorage.getItem("passfirst_user");
    if (!stored) {
      setLocation("/onboarding");
    } else {
      setUsername(stored);
    }
  }, [setLocation]);

  const { data: user, isLoading: userLoading } = useUser(username || "");
  const { data: mastery, isLoading: masteryLoading } = useMastery(user?.id);
  
  // Fetch mastery badges
  const { data: badgesData } = useQuery<{ badges: { section: string; earnedAt: string }[] }>({
    queryKey: ["/api/mastery/badges", user?.id],
    enabled: !!user?.id,
  });

  // Fetch all mastery stats for challenge buttons
  const { data: allMasteryData } = useQuery<{
    sections: { section: string; score: number; status: string; hasBadge: boolean; isAtRisk: boolean; isMastered: boolean }[];
    totalBadges: number;
    masteredCount: number;
    atRiskCount: number;
  }>({
    queryKey: ["/api/mastery/all", user?.id],
    enabled: !!user?.id,
  });

  if (userLoading || masteryLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-primary border-t-accent rounded-full animate-spin" />
          <p className="text-muted-foreground font-display text-lg animate-pulse">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  // Fallback mock data if API returns empty
  const stats = mastery || {
    readiness: 42,
    masteredCount: 156,
    heatMap: [
      { section: "Ownership", score: 85, status: "green" },
      { section: "Contracts", score: 60, status: "amber" },
      { section: "Finance", score: 30, status: "red" },
      { section: "Agency", score: 72, status: "green" },
      { section: "Land Use", score: 45, status: "amber" },
      { section: "Valuation", score: 20, status: "red" },
    ]
  };

  // Filter heat map based on license type: Salesperson can't see Section VII
  const filteredStats = {
    ...stats,
    heatMap: stats.heatMap.filter(item => {
      if (user?.track === 'salesperson' && item.section === 'VII') {
        return false;
      }
      return true;
    })
  };

  return (
    <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-display font-bold">
              Welcome back, <span className="text-muted-foreground">{user?.displayName || username}</span>
            </h1>
            <p className="text-muted-foreground mt-1">
              Your exam is in <span className="text-foreground font-semibold">14 days</span>. You're on track.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-4 py-2 bg-card rounded-full border border-border text-sm font-medium flex items-center gap-2 shadow-sm">
              <Zap className="w-4 h-4 text-accent fill-current" />
              <span>Streak: 5 days</span>
            </div>
            <div className="h-10 w-10 bg-primary rounded-full text-primary-foreground flex items-center justify-center font-display font-bold">
              {(username || "U")[0].toUpperCase()}
            </div>
          </div>
        </header>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6 auto-rows-[minmax(180px,auto)]">
          
          {/* Tile 1: Readiness Gauge (Large) */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bento-card md:col-span-1 lg:col-span-1 row-span-2 p-6 flex flex-col items-center justify-between relative overflow-hidden"
          >
            <h3 className="text-lg font-bold font-display w-full">Readiness</h3>
            <div className="flex-1 w-full flex items-center justify-center">
              <ReadinessGauge score={stats.readiness} />
            </div>
            <Button variant="outline" className="w-full mt-4 rounded-xl">View Details</Button>
          </motion.div>

          {/* Tile 2: AI Morning Briefing (Wide) - Navy with Gold accents */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="md:col-span-2 lg:col-span-2 p-6 md:p-8 bg-primary rounded-[24px] border border-primary shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-center relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-accent rounded-full blur-[80px] opacity-20 group-hover:opacity-30 transition-opacity duration-700" />
            <div className="relative z-10">
              <div className="flex items-center gap-2 text-accent mb-3">
                <Brain className="w-5 h-5" />
                <span className="text-xs font-bold tracking-wider uppercase">AI Morning Brief</span>
              </div>
              <h3 className="text-lg md:text-xl font-display font-bold leading-relaxed mb-4 text-white">
                Focus on <span className="text-accent">Real Estate Finance</span> today. You've missed 3 questions on mortgages recently.
              </h3>
              <Link href="/practice">
                <Button className="bg-white text-primary hover:bg-white/90 border-none rounded-xl px-6" data-testid="button-start-focused-session">
                  Start Focused Session <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* Tile 3: Knowledge Portfolio (Stats) */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bento-card md:col-span-1 lg:col-span-1 p-6 flex flex-col gap-4"
          >
            <h3 className="text-lg font-bold font-display">Portfolio</h3>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-yellow-50 rounded-xl">
                  <Trophy className="w-6 h-6 text-yellow-500" />
                </div>
                <div>
                  <div className="text-2xl font-bold font-display" data-testid="text-badge-count">
                    {badgesData?.badges?.length || 0}
                  </div>
                  <div className="text-xs text-gray-400 font-medium uppercase">Mastery Badges</div>
                </div>
              </div>
              <div className="h-px bg-gray-100" />
              <div className="flex items-center gap-4">
                <div className="p-3 bg-gray-50 rounded-xl">
                  <BookOpen className="w-6 h-6 text-gray-500" />
                </div>
                <div>
                  <div className="text-2xl font-bold font-display">{allMasteryData?.masteredCount || stats.masteredCount}</div>
                  <div className="text-xs text-gray-400 font-medium uppercase">Sections Mastered</div>
                </div>
              </div>
              {(allMasteryData?.atRiskCount || 0) > 0 && (
                <>
                  <div className="h-px bg-gray-100" />
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-red-50 rounded-xl">
                      <Target className="w-6 h-6 text-red-500" />
                    </div>
                    <div>
                      <div className="text-2xl font-bold font-display text-red-500" data-testid="text-at-risk-count">
                        {allMasteryData?.atRiskCount || 0}
                      </div>
                      <div className="text-xs text-gray-400 font-medium uppercase">At Risk</div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </motion.div>

          {/* Tile 4: Risk Heat Map (Wide) */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bento-card md:col-span-2 lg:col-span-2 p-6"
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold font-display">Topic Heat Map</h3>
              <div className="flex flex-wrap gap-2 text-xs font-medium">
                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-accent" /> Mastered</span>
                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-500" /> Proficient</span>
                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-500" /> Developing</span>
                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-destructive" /> Needs Work</span>
              </div>
            </div>
            {/* @ts-ignore - casting for mock/real data mismatch simplicity */}
            <HeatMap data={filteredStats.heatMap.filter(item => {
              // Filter based on study track
              if (user?.studyTrack === 'national_only') {
                // Only show Sections I-VIII
                return /^[I-VIII]{1,4}$/.test(item.section);
              }
              if (user?.studyTrack === 'state_only') {
                // Only show Texas state sections
                return item.section && item.section.toLowerCase().includes('texas');
              }
              // Full exam shows everything
              return true;
            })} />
          </motion.div>

          {/* Tile 5: Broker Case Study (Conditional) */}
          {user?.track === 'broker' && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bento-card md:col-span-1 lg:col-span-1 p-6 bg-secondary border-dashed border-2 border-border flex flex-col justify-center items-center text-center gap-4"
            >
              <div className="w-12 h-12 bg-card rounded-xl shadow-sm flex items-center justify-center">
                <Briefcase className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-bold font-display">Broker Case Study</h3>
                <p className="text-sm text-gray-500 mt-1">Unlock this week's complex scenario.</p>
              </div>
              <Button variant="outline" className="w-full bg-white rounded-xl">Unlock</Button>
            </motion.div>
          )}

          {/* Tile 6: Quick Practice */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bento-card md:col-span-1 lg:col-span-1 p-6 flex flex-col justify-between"
          >
             <h3 className="text-lg font-bold font-display">Quick Practice</h3>
             <p className="text-sm text-gray-500">5 min rapid fire session.</p>
             <Link href="/practice">
               <Button className="w-full rounded-xl" variant="premium" data-testid="button-quick-practice">
                 Start
               </Button>
             </Link>
          </motion.div>

          {/* Tile 7: Mastery Challenge */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="bento-card md:col-span-1 lg:col-span-2 p-6"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold font-display flex items-center gap-2">
                <Award className="w-5 h-5 text-accent" />
                Mastery Challenge
              </h3>
              <span className="text-xs font-medium text-gray-500 uppercase">10 Hard Questions</span>
            </div>
            <p className="text-sm text-gray-500 mb-4">
              Score 80% or higher on a section challenge to earn a Mastery Badge. Only hard difficulty questions.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'].filter(s => {
                // Filter Section VII for salesperson
                if (user?.track === 'salesperson' && s === 'VII') return false;
                return true;
              }).slice(0, 4).map((section) => {
                const sectionData = allMasteryData?.sections?.find(s => s.section === section);
                const hasBadge = sectionData?.hasBadge || false;
                const isAtRisk = sectionData?.isAtRisk || false;
                
                return (
                  <Link key={section} href={`/challenge/${section}`}>
                    <Button 
                      variant={hasBadge ? "default" : isAtRisk ? "destructive" : "outline"}
                      className={`w-full rounded-xl relative ${hasBadge ? 'bg-accent hover:bg-accent/90' : ''}`}
                      data-testid={`button-challenge-${section}`}
                    >
                      {hasBadge && <Trophy className="w-4 h-4 mr-1" />}
                      Section {section}
                    </Button>
                  </Link>
                );
              })}
            </div>
          </motion.div>

        </div>
      </div>

      <SocraticDrawer userId={user?.id} studyTrack={user?.studyTrack} />
    </div>
  );
}

// Simple icon component for Broker tile
function Briefcase(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="20" height="14" x="2" y="7" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  );
}
