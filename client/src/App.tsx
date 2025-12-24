import { useState, useEffect } from "react";
import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { LearningStyleModal } from "@/components/onboarding/LearningStyleModal";
import { useUser } from "@/hooks/use-users";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Onboarding from "@/pages/onboarding";
import Practice from "@/pages/practice";
import AdminImport from "@/pages/admin-import";
import Challenge from "@/pages/challenge";
import DailyChallenge from "@/pages/daily-challenge";
import ChatHistory from "@/pages/chat-history";
import VocabularyVault from "@/pages/vocabulary-vault";
import MathSprint from "@/pages/math-sprint";

function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const [showQuiz, setShowQuiz] = useState(false);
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
  
  const { data: user } = useUser(username || "");

  useEffect(() => {
    if (user && !user.onboardingComplete && user.id) {
      setShowQuiz(true);
    }
  }, [user]);

  const handleQuizComplete = () => {
    setShowQuiz(false);
    if (username) {
      queryClient.invalidateQueries({ queryKey: ["/api/users/:username", username] });
    }
  };

  return (
    <>
      <AppSidebar />
      <main className="flex-1 overflow-auto">
        <div className="md:hidden p-2 border-b">
          <SidebarTrigger data-testid="button-sidebar-toggle" />
        </div>
        {children}
      </main>
      {user && showQuiz && (
        <LearningStyleModal
          isOpen={showQuiz}
          userId={user.id}
          onComplete={handleQuizComplete}
        />
      )}
    </>
  );
}

function Router() {
  const [location] = useLocation();
  const isPublicRoute = location === "/onboarding";

  if (isPublicRoute) {
    return (
      <Switch>
        <Route path="/onboarding" component={Onboarding} />
      </Switch>
    );
  }

  return (
    <AuthenticatedLayout>
      <Switch>
        <Route path="/" component={() => <Redirect to="/dashboard" />} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/practice" component={Practice} />
        <Route path="/daily" component={DailyChallenge} />
        <Route path="/challenge/:section" component={Challenge} />
        <Route path="/chat-history" component={ChatHistory} />
        <Route path="/vocabulary" component={VocabularyVault} />
        <Route path="/math-sprint" component={MathSprint} />
        <Route path="/admin/import" component={AdminImport} />
        <Route component={NotFound} />
      </Switch>
    </AuthenticatedLayout>
  );
}

function App() {
  const [location] = useLocation();
  const isPublicRoute = location === "/onboarding";
  
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  // Render onboarding outside the sidebar layout
  if (isPublicRoute) {
    return (
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Onboarding />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SidebarProvider style={style as React.CSSProperties}>
          <div className="flex min-h-screen w-full">
            <Router />
          </div>
        </SidebarProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
