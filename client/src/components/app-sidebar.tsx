import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useState, useEffect, useMemo } from "react";
import { LayoutDashboard, BookOpen, MessageSquare, LogOut, Library, Zap } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  StarMedal,
  GrandTrophy,
  Shield,
  Ribbon,
  Calculator,
  LockedTrophy5,
  LockedTrophy6,
  LockedTrophy7,
  LockedTrophy8,
} from "@/components/trophies/TrophyIcons";
import { MathReferenceModal } from "@/components/MathReferenceModal";

interface GroupedMasteryData {
  sections: Array<{
    code: string;
    score: number;
    isAtRisk: boolean;
  }>;
  trueMasteredQuestionCount: number;
}

const navItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Practice Exams", url: "/practice", icon: BookOpen },
  { title: "Math Sprint", url: "/math-sprint", icon: Zap },
  { title: "Vocabulary Vault", url: "/vocabulary", icon: Library },
  { title: "Chat History", url: "/chat-history", icon: MessageSquare },
];

export function AppSidebar() {
  const [location, setLocation] = useLocation();
  const [username, setUsername] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("passfirst_user");
    if (stored) {
      try {
        const userData = JSON.parse(stored);
        setUsername(userData.username || stored);
      } catch {
        setUsername(stored);
      }
    }
  }, []);

  const { data: user } = useQuery<{ id: number }>({
    queryKey: ["/api/users", username],
    enabled: !!username,
  });

  const { data: groupedData } = useQuery<GroupedMasteryData>({
    queryKey: ["/api/mastery/grouped", user?.id],
    enabled: !!user?.id,
  });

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
    if (daysDiff === 0 || daysDiff === 1) return count;
    return 0;
  }, []);

  const currentStreak = useMemo(() => calculateStreak(), [calculateStreak]);

  const overallReadiness = useMemo(() => {
    if (!groupedData?.sections || groupedData.sections.length === 0) return 0;
    return Math.round(groupedData.sections.reduce((sum, s) => sum + s.score, 0) / groupedData.sections.length);
  }, [groupedData?.sections]);

  const trophyUnlocks = useMemo(() => {
    const masteredCount = groupedData?.trueMasteredQuestionCount || 0;
    const hasStableSections = groupedData?.sections?.some(s => !s.isAtRisk && s.score > 0) || false;
    const hasHumanCalculator = localStorage.getItem("passfirst_human_calculator") === "true";
    return {
      starMedal: masteredCount >= 10,
      shield: hasStableSections,
      ribbon: currentStreak >= 3,
      grandTrophy: overallReadiness >= 100,
      humanCalculator: hasHumanCalculator,
    };
  }, [groupedData, currentStreak, overallReadiness]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("passfirst_user");
    setLocation("/onboarding");
  }, [setLocation]);

  if (!username) return null;

  return (
    <Sidebar className="border-r border-slate-200 dark:border-slate-700">
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 border-2 border-[#1E3A5F]">
            <AvatarFallback className="bg-[#1E3A5F] text-white font-semibold">
              {username.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0">
            <span className="font-semibold text-sm text-foreground truncate" data-testid="text-sidebar-username">
              {username}
            </span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors text-left"
              data-testid="button-logout"
            >
              <LogOut className="w-3 h-3" />
              Logout
            </button>
          </div>
        </div>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url}>
                    <Link href={item.url} data-testid={`link-nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Tools</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <MathReferenceModal />
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4">
        <SidebarSeparator className="mb-4" />
        <SidebarGroupLabel className="px-0 mb-3">Trophy Room</SidebarGroupLabel>
        <div className="grid grid-cols-4 gap-2" data-testid="trophy-room-sidebar">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${trophyUnlocks.starMedal ? 'bg-[#DB8B0D]/20' : 'bg-muted'}`}>
            <StarMedal isLocked={!trophyUnlocks.starMedal} size="w-6 h-6" />
          </div>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${trophyUnlocks.grandTrophy ? 'bg-[#DB8B0D]/20' : 'bg-muted'}`}>
            <GrandTrophy isLocked={!trophyUnlocks.grandTrophy} size="w-6 h-6" />
          </div>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${trophyUnlocks.shield ? 'bg-[#4A90D9]/20' : 'bg-muted'}`}>
            <Shield isLocked={!trophyUnlocks.shield} size="w-6 h-6" />
          </div>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${trophyUnlocks.ribbon ? 'bg-[#E74C3C]/20' : 'bg-muted'}`}>
            <Ribbon isLocked={!trophyUnlocks.ribbon} size="w-6 h-6" />
          </div>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${trophyUnlocks.humanCalculator ? 'bg-[#22C55E]/20' : 'bg-muted'}`}>
            <Calculator isLocked={!trophyUnlocks.humanCalculator} size="w-6 h-6" />
          </div>
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
            <LockedTrophy6 isLocked={true} size="w-6 h-6" />
          </div>
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
            <LockedTrophy7 isLocked={true} size="w-6 h-6" />
          </div>
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
            <LockedTrophy8 isLocked={true} size="w-6 h-6" />
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

export default AppSidebar;
