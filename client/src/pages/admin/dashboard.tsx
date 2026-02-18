import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { School, ClipboardList, Trophy, TrendingUp, Plus, ArrowRight } from "lucide-react";
import { type Match, type School as SchoolType, TEAM_CATEGORIES } from "@shared/schema";
import { format } from "date-fns";

function StatCard({ 
  title, 
  value, 
  description, 
  icon: Icon,
  testId
}: { 
  title: string; 
  value: string | number; 
  description: string; 
  icon: React.ComponentType<{ className?: string }>;
  testId: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold" data-testid={testId}>{value}</div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

export default function AdminDashboard() {
  const { data: schools = [], isLoading: schoolsLoading } = useQuery<SchoolType[]>({
    queryKey: ["/api/schools"],
  });

  const { data: matches = [], isLoading: matchesLoading } = useQuery<Match[]>({
    queryKey: ["/api/matches"],
  });

  const isLoading = schoolsLoading || matchesLoading;
  const completedMatches = matches.filter((m) => m.isComplete);
  const recentMatches = matches.slice(0, 5);

  const getSchoolName = (id: string) => {
    return schools.find((s) => s.id === id)?.name ?? "Unknown";
  };

  const getCategoryLabel = (value: string) => {
    return TEAM_CATEGORIES.find((c) => c.value === value)?.label ?? value;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            Overview of bowling scores and standings
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button asChild>
            <Link href="/admin/scores">
              <Plus className="w-4 h-4 mr-2" />
              Add Match
            </Link>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Schools"
            value={schools.length}
            description="Participating schools"
            icon={School}
            testId="stat-schools"
          />
          <StatCard
            title="Total Matches"
            value={matches.length}
            description="All recorded matches"
            icon={ClipboardList}
            testId="stat-matches"
          />
          <StatCard
            title="Completed"
            value={completedMatches.length}
            description="Finalized matches"
            icon={Trophy}
            testId="stat-completed"
          />
          <StatCard
            title="Categories"
            value={2}
            description="Boys/Girls Varsity"
            icon={TrendingUp}
            testId="stat-categories"
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Recent Matches</CardTitle>
              <CardDescription>Latest recorded match results</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/scores">
                View all <ArrowRight className="w-4 h-4 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : recentMatches.length > 0 ? (
              <div className="space-y-4">
                {recentMatches.map((match) => (
                  <div
                    key={match.id}
                    className="flex items-center justify-between p-3 rounded-md bg-muted/50"
                    data-testid={`recent-match-${match.id}`}
                  >
                    <div className="space-y-1">
                      <p className="font-medium text-sm">
                        {getSchoolName(match.homeSchoolId)} vs {getSchoolName(match.awaySchoolId)}
                      </p>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {getCategoryLabel(match.category)}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {format(match.matchDate.includes("T") ? new Date(match.matchDate) : new Date(match.matchDate + "T12:00:00"), "MMM d")}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold tabular-nums">
                        {match.homeTotal} - {match.awayTotal}
                      </p>
                      {match.isComplete ? (
                        <Badge className="text-xs">Final</Badge>
                      ) : (
                        <Badge variant="secondary" className="text-xs">In Progress</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-muted-foreground">
                <ClipboardList className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No matches recorded yet</p>
                <Button variant="link" asChild className="mt-2">
                  <Link href="/admin/scores">Add your first match</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Schools</CardTitle>
              <CardDescription>Participating schools list</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/schools">
                Manage <ArrowRight className="w-4 h-4 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : schools.length > 0 ? (
              <div className="space-y-2">
                {schools.slice(0, 6).map((school) => (
                  <div
                    key={school.id}
                    className="flex items-center justify-between p-3 rounded-md bg-muted/50"
                    data-testid={`school-item-${school.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                        <span className="font-bold text-primary text-sm">
                          {school.abbreviation.slice(0, 2)}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-sm">{school.name}</p>
                        {school.city && (
                          <p className="text-xs text-muted-foreground">{school.city}</p>
                        )}
                      </div>
                    </div>
                    <Badge variant="outline">{school.abbreviation}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-muted-foreground">
                <School className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No schools added yet</p>
                <Button variant="link" asChild className="mt-2">
                  <Link href="/admin/schools">Add your first school</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
