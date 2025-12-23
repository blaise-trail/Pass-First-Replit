import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Onboarding from "@/pages/onboarding";
import Practice from "@/pages/practice";
import AdminImport from "@/pages/admin-import";
import Challenge from "@/pages/challenge";
import DailyChallenge from "@/pages/daily-challenge";

/**
 * Router Component
 * Handles the navigation for PassFirst!
 */
function Router() {
  return (
    <Switch>
      {/* Redirect root to Dashboard */}
      <Route path="/" component={() => <Redirect to="/dashboard" />} />

      <Route path="/onboarding" component={Onboarding} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/practice" component={Practice} />
      <Route path="/daily" component={DailyChallenge} />
      <Route path="/challenge/:section" component={Challenge} />
      <Route path="/admin/import" component={AdminImport} />

      {/* 404 Page */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {/* Toast notifications for "Fix Now" and Milestone triggers */}
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;