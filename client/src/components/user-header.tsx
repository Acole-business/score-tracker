import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/auth";
import { Target, LogIn, LogOut, Settings, Users, Trophy, Building2 } from "lucide-react";

export function UserHeader() {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  return (
    <header className="sticky top-0 z-50 bg-background border-b">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
              <Target className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold hidden sm:inline">Score Tracker</span>
          </Link>
          <nav className="flex items-center gap-1">
            <Button 
              variant={location === "/" ? "secondary" : "ghost"} 
              size="sm" 
              asChild 
              data-testid="nav-scores"
            >
              <Link href="/">
                <Trophy className="w-4 h-4 mr-1" />
                Scores
              </Link>
            </Button>
            <Button 
              variant={location === "/stats" ? "secondary" : "ghost"} 
              size="sm" 
              asChild 
              data-testid="nav-stats"
            >
              <Link href="/stats">
                <Users className="w-4 h-4 mr-1" />
                Stats
              </Link>
            </Button>
            <Button 
              variant={location === "/teams" ? "secondary" : "ghost"} 
              size="sm" 
              asChild 
              data-testid="nav-teams"
            >
              <Link href="/teams">
                <Building2 className="w-4 h-4 mr-1" />
                Teams
              </Link>
            </Button>
            <Button 
              variant={location === "/tournaments" ? "secondary" : "ghost"} 
              size="sm" 
              asChild 
              data-testid="nav-tournaments"
            >
              <Link href="/tournaments">
                <Target className="w-4 h-4 mr-1" />
                Tournaments
              </Link>
            </Button>
            </nav>
        </div>
        
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <>
              {user.isAdmin && (
                <Button variant="outline" size="sm" asChild data-testid="button-admin">
                  <Link href="/admin">
                    <Settings className="w-4 h-4 mr-2" />
                    Admin
                  </Link>
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => logout()} data-testid="button-logout">
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </>
          ) : (
            <Button variant="default" size="sm" asChild data-testid="button-login">
              <Link href="/login">
                <LogIn className="w-4 h-4 mr-2" />
                Sign In
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
