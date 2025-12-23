import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Onboarding from "@/pages/onboarding";
import Practice from "@/pages/practice";
import AdminImport from "@/pages/admin-import";
import Challenge from "@/pages/challenge";
import DailyChallenge from "@/pages/daily-challenge";

function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppSidebar />
      <main className="flex-1 overflow-auto">
        <div className="md:hidden p-2 border-b">
          <SidebarTrigger data-testid="button-sidebar-toggle" />
        </div>
        {children}
      </main>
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
        <Route path="/admin/import" component={AdminImport} />
        <Route component={NotFound} />
      </Switch>
    </AuthenticatedLayout>
  );
}

function App() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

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
