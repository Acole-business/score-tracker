import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";
import { ThemeProvider } from "@/lib/theme";
import { SeasonProvider } from "@/lib/season";
import { UserHeader } from "@/components/user-header";
import { Footer } from "@/components/footer";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import HomePage from "@/pages/home";
import { AdminLayout } from "@/pages/admin/layout";
import AdminDashboard from "@/pages/admin/dashboard";
import SchoolsPage from "@/pages/admin/schools";
import StudentsPage from "@/pages/admin/students";
import ScoresPage from "@/pages/admin/scores";
import StandingsPage from "@/pages/admin/standings";
import TournamentsPage from "@/pages/admin/tournaments";
import TournamentScoresPage from "@/pages/admin/tournament-scores";
import SeasonsPage from "@/pages/admin/seasons";
import PublicTournamentsPage from "@/pages/tournaments";
import StudentsStatsPage from "@/pages/students-stats";
import TeamStatsPage from "@/pages/team-stats";
import { Loader2 } from "lucide-react";

function ProtectedAdminRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  if (!user.isAdmin) {
    return <Redirect to="/" />;
  }

  return <AdminLayout>{children}</AdminLayout>;
}

function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <UserHeader />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/admin">
        <ProtectedAdminRoute>
          <AdminDashboard />
        </ProtectedAdminRoute>
      </Route>
      <Route path="/admin/schools">
        <ProtectedAdminRoute>
          <SchoolsPage />
        </ProtectedAdminRoute>
      </Route>
      <Route path="/admin/students">
        <ProtectedAdminRoute>
          <StudentsPage />
        </ProtectedAdminRoute>
      </Route>
      <Route path="/admin/scores">
        <ProtectedAdminRoute>
          <ScoresPage />
        </ProtectedAdminRoute>
      </Route>
      <Route path="/admin/standings">
        <ProtectedAdminRoute>
          <StandingsPage />
        </ProtectedAdminRoute>
      </Route>
      <Route path="/admin/tournaments">
        <ProtectedAdminRoute>
          <TournamentsPage />
        </ProtectedAdminRoute>
      </Route>
      <Route path="/admin/tournament-scores">
        <ProtectedAdminRoute>
          <TournamentScoresPage />
        </ProtectedAdminRoute>
      </Route>
      <Route path="/admin/seasons">
        <ProtectedAdminRoute>
          <SeasonsPage />
        </ProtectedAdminRoute>
      </Route>
      <Route path="/tournaments">
        <PublicLayout>
          <PublicTournamentsPage />
        </PublicLayout>
      </Route>
      <Route path="/stats">
        <PublicLayout>
          <StudentsStatsPage />
        </PublicLayout>
      </Route>
      <Route path="/teams">
        <PublicLayout>
          <TeamStatsPage />
        </PublicLayout>
      </Route>
      <Route path="/">
        <PublicLayout>
          <HomePage />
        </PublicLayout>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SeasonProvider>
          <AuthProvider>
            <TooltipProvider>
              <Router />
              <Toaster />
            </TooltipProvider>
          </AuthProvider>
        </SeasonProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
