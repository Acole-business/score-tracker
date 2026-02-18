import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Target, Trophy, Calendar, TrendingUp } from "lucide-react";
import { TEAM_CATEGORIES, type Match, type School, type Student, type StudentScore } from "@shared/schema";
import { useSeason } from "@/lib/season";
import { format } from "date-fns";
import { useState } from "react";

function parseMatchDate(dateStr: string): Date {
  if (dateStr.includes("T")) return new Date(dateStr);
  return new Date(dateStr + "T12:00:00");
}

function MatchCard({ 
  match, 
  schools, 
  students, 
  studentScores 
}: { 
  match: Match; 
  schools: School[];
  students: Student[];
  studentScores: StudentScore[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  
  const homeSchool = schools.find((s) => s.id === match.homeSchoolId);
  const awaySchool = schools.find((s) => s.id === match.awaySchoolId);
  
  const matchScores = studentScores.filter(s => s.matchId === match.id);
  const homeStudentIds = new Set(
    students.filter(s => s.schoolId === match.homeSchoolId && s.category === match.category).map(s => s.id)
  );
  const awayStudentIds = new Set(
    students.filter(s => s.schoolId === match.awaySchoolId && s.category === match.category).map(s => s.id)
  );
  
  const homeBaker = (match.homeBaker1 ?? 0) + (match.homeBaker2 ?? 0) + (match.homeBaker3 ?? 0) + (match.homeBaker4 ?? 0);
  const awayBaker = (match.awayBaker1 ?? 0) + (match.awayBaker2 ?? 0) + (match.awayBaker3 ?? 0) + (match.awayBaker4 ?? 0);
  
  const homeStudentScores = matchScores.filter(s => homeStudentIds.has(s.studentId));
  const awayStudentScores = matchScores.filter(s => awayStudentIds.has(s.studentId));
  
  const homeIndividual = homeStudentScores.reduce((sum, s) => sum + (s.game1 || 0) + (s.game2 || 0) + (s.game3 || 0), 0);
  const awayIndividual = awayStudentScores.reduce((sum, s) => sum + (s.game1 || 0) + (s.game2 || 0) + (s.game3 || 0), 0);
  
  const homeTotal = homeBaker + homeIndividual;
  const awayTotal = awayBaker + awayIndividual;
  
  const homePoints = match.homePoints ?? 0;
  const awayPoints = match.awayPoints ?? 0;
  
  const homeWon = homePoints > awayPoints;
  const awayWon = awayPoints > homePoints;

  const getStudentName = (studentId: string) => {
    return students.find(s => s.id === studentId)?.name ?? "Unknown";
  };

  const isSelf = match.homeSchoolId === match.awaySchoolId;

  if (isSelf) {
    return (
      <>
        <Card
          data-testid={`card-match-${match.id}`}
          className="hover-elevate cursor-pointer"
          onClick={() => setIsOpen(true)}
        >
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-4 mb-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span>{format(parseMatchDate(match.matchDate), "MMM d, yyyy")}</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs">Tournament</Badge>
                {match.isComplete ? (
                  <Badge variant="default" className="text-xs">Final</Badge>
                ) : (
                  <Badge variant="secondary" className="text-xs">In Progress</Badge>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between p-2 rounded-md">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-primary" />
                <span className="font-medium">{homeSchool?.name ?? "Unknown"}</span>
                <Badge variant="outline" className="text-xs">{homeSchool?.abbreviation}</Badge>
              </div>
              <span className="text-xl font-bold tabular-nums">{homePoints} pts</span>
            </div>

            <div className="mt-4 pt-3 border-t text-sm">
              <div className="flex gap-4 flex-wrap">
                <div>
                  <p className="text-muted-foreground mb-1">Baker</p>
                  <p className="font-medium tabular-nums">{homeBaker}</p>
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">Individual</p>
                  <p className="font-medium tabular-nums">{homeIndividual}</p>
                </div>
                <div>
                  <p className="text-muted-foreground mb-1">Total Pins</p>
                  <p className="font-medium tabular-nums">{homeTotal}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-primary" />
                {homeSchool?.name ?? "Unknown"} - Tournament
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div className="py-4 bg-muted/30 rounded-lg px-4">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <p className="text-sm text-muted-foreground">Points Earned</p>
                    <p className="text-2xl font-bold tabular-nums">{homePoints}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Total Pins</p>
                    <p className="text-2xl font-bold tabular-nums">{homeTotal}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-semibold text-sm">Baker Games</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                  {[
                    { label: "Game 1", value: match.homeBaker1 ?? 0 },
                    { label: "Game 2", value: match.homeBaker2 ?? 0 },
                    { label: "Game 3", value: match.homeBaker3 ?? 0 },
                    { label: "Game 4", value: match.homeBaker4 ?? 0 },
                  ].map(g => (
                    <div key={g.label} className="p-2 bg-muted/50 rounded-md">
                      <p className="text-muted-foreground text-xs">{g.label}</p>
                      <p className="font-bold tabular-nums">{g.value}</p>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">
                  Baker Total: <span className="font-semibold text-foreground tabular-nums">{homeBaker}</span>
                </p>
              </div>

              {homeStudentScores.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm">Individual Scores</h4>
                  <div className="space-y-2">
                    {homeStudentScores.map(score => {
                      const total = (score.game1 ?? 0) + (score.game2 ?? 0) + (score.game3 ?? 0);
                      return (
                        <div key={score.id} className="flex items-center justify-between p-2 bg-muted/50 rounded-md text-sm">
                          <span>{getStudentName(score.studentId)}</span>
                          <div className="flex gap-3 tabular-nums">
                            <span>G1: {score.game1 ?? 0}</span>
                            <span>G2: {score.game2 ?? 0}</span>
                            <span>G3: {score.game3 ?? 0}</span>
                            <span className="font-bold">= {total}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Individual Total: <span className="font-semibold text-foreground tabular-nums">{homeIndividual}</span>
                  </p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return (
    <>
      <Card 
        data-testid={`card-match-${match.id}`} 
        className="hover-elevate cursor-pointer"
        onClick={() => setIsOpen(true)}
      >
        <CardContent className="p-4">
          <div className="flex items-center justify-between gap-4 mb-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="w-4 h-4" />
              <span>{format(parseMatchDate(match.matchDate), "MMM d, yyyy")}</span>
            </div>
            {match.isComplete ? (
              <Badge variant="default" className="text-xs">Final</Badge>
            ) : (
              <Badge variant="secondary" className="text-xs">In Progress</Badge>
            )}
          </div>
          
          <div className="space-y-3">
            <div className={`flex items-center justify-between p-2 rounded-md ${homeWon && match.isComplete ? "bg-primary/10" : ""}`}>
              <div className="flex items-center gap-2">
                {homeWon && match.isComplete && <Trophy className="w-4 h-4 text-primary" />}
                <span className={`font-medium ${homeWon && match.isComplete ? "text-primary" : ""}`}>
                  {homeSchool?.name ?? "Unknown"}
                </span>
                <Badge variant="outline" className="text-xs">HOME</Badge>
              </div>
              <span className="text-xl font-bold tabular-nums">{homePoints} pts</span>
            </div>
            
            <div className={`flex items-center justify-between p-2 rounded-md ${awayWon && match.isComplete ? "bg-primary/10" : ""}`}>
              <div className="flex items-center gap-2">
                {awayWon && match.isComplete && <Trophy className="w-4 h-4 text-primary" />}
                <span className={`font-medium ${awayWon && match.isComplete ? "text-primary" : ""}`}>
                  {awaySchool?.name ?? "Unknown"}
                </span>
                <Badge variant="outline" className="text-xs">AWAY</Badge>
              </div>
              <span className="text-xl font-bold tabular-nums">{awayPoints} pts</span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t text-sm">
            <div className="flex gap-4 flex-wrap">
              <div>
                <p className="text-muted-foreground mb-1">Baker</p>
                <p className="font-medium">{homeBaker} vs {awayBaker}</p>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Individual</p>
                <p className="font-medium">{homeIndividual} vs {awayIndividual}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-4">
              <span>Match Details</span>
              <div className="flex items-center gap-2">
                <span className="text-sm font-normal text-muted-foreground">
                  {format(parseMatchDate(match.matchDate), "MMM d, yyyy")}
                </span>
                {match.isComplete ? (
                  <Badge variant="default" className="text-xs">Final</Badge>
                ) : (
                  <Badge variant="secondary" className="text-xs">In Progress</Badge>
                )}
              </div>
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="text-center py-4 bg-muted/30 rounded-lg">
              <div className="flex items-center justify-center gap-6">
                <div className="text-right">
                  <p className={`text-lg font-bold ${homeWon && match.isComplete ? "text-primary" : ""}`}>
                    {homeSchool?.name ?? "Unknown"}
                  </p>
                  <p className="text-xs text-muted-foreground">HOME</p>
                </div>
                <div className="text-3xl font-bold tabular-nums">
                  {homePoints} - {awayPoints}
                </div>
                <div className="text-left">
                  <p className={`text-lg font-bold ${awayWon && match.isComplete ? "text-primary" : ""}`}>
                    {awaySchool?.name ?? "Unknown"}
                  </p>
                  <p className="text-xs text-muted-foreground">AWAY</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">Points</p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <h4 className="font-semibold text-sm">{homeSchool?.abbreviation ?? "HOME"} - Baker Games</h4>
                <div className={`grid gap-2 text-sm ${match.tournamentId ? "grid-cols-4" : "grid-cols-2"}`}>
                  <div className="p-2 bg-muted/50 rounded-md">
                    <p className="text-muted-foreground text-xs">Game 1</p>
                    <p className="font-bold tabular-nums">{match.homeBaker1 ?? 0}</p>
                  </div>
                  <div className="p-2 bg-muted/50 rounded-md">
                    <p className="text-muted-foreground text-xs">Game 2</p>
                    <p className="font-bold tabular-nums">{match.homeBaker2 ?? 0}</p>
                  </div>
                  {match.tournamentId && (
                    <>
                      <div className="p-2 bg-muted/50 rounded-md">
                        <p className="text-muted-foreground text-xs">Game 3</p>
                        <p className="font-bold tabular-nums">{match.homeBaker3 ?? 0}</p>
                      </div>
                      <div className="p-2 bg-muted/50 rounded-md">
                        <p className="text-muted-foreground text-xs">Game 4</p>
                        <p className="font-bold tabular-nums">{match.homeBaker4 ?? 0}</p>
                      </div>
                    </>
                  )}
                </div>
                
                {homeStudentScores.length > 0 && (
                  <>
                    <h4 className="font-semibold text-sm mt-3">{homeSchool?.abbreviation ?? "HOME"} - Individual Scores</h4>
                    <div className="space-y-2">
                      {homeStudentScores.map(score => (
                        <div key={score.id} className="flex items-center justify-between p-2 bg-muted/50 rounded-md text-sm">
                          <span>{getStudentName(score.studentId)}</span>
                          <div className="flex gap-3 tabular-nums">
                            <span>G1: {score.game1 ?? 0}</span>
                            <span>G2: {score.game2 ?? 0}</span>
                            {(score.game3 ?? 0) > 0 && <span>G3: {score.game3 ?? 0}</span>}
                            <span className="font-bold">= {(score.game1 ?? 0) + (score.game2 ?? 0) + (score.game3 ?? 0)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
              
              <div className="space-y-3">
                <h4 className="font-semibold text-sm">{awaySchool?.abbreviation ?? "AWAY"} - Baker Games</h4>
                <div className={`grid gap-2 text-sm ${match.tournamentId ? "grid-cols-4" : "grid-cols-2"}`}>
                  <div className="p-2 bg-muted/50 rounded-md">
                    <p className="text-muted-foreground text-xs">Game 1</p>
                    <p className="font-bold tabular-nums">{match.awayBaker1 ?? 0}</p>
                  </div>
                  <div className="p-2 bg-muted/50 rounded-md">
                    <p className="text-muted-foreground text-xs">Game 2</p>
                    <p className="font-bold tabular-nums">{match.awayBaker2 ?? 0}</p>
                  </div>
                  {match.tournamentId && (
                    <>
                      <div className="p-2 bg-muted/50 rounded-md">
                        <p className="text-muted-foreground text-xs">Game 3</p>
                        <p className="font-bold tabular-nums">{match.awayBaker3 ?? 0}</p>
                      </div>
                      <div className="p-2 bg-muted/50 rounded-md">
                        <p className="text-muted-foreground text-xs">Game 4</p>
                        <p className="font-bold tabular-nums">{match.awayBaker4 ?? 0}</p>
                      </div>
                    </>
                  )}
                </div>
                
                {awayStudentScores.length > 0 && (
                  <>
                    <h4 className="font-semibold text-sm mt-3">{awaySchool?.abbreviation ?? "AWAY"} - Individual Scores</h4>
                    <div className="space-y-2">
                      {awayStudentScores.map(score => (
                        <div key={score.id} className="flex items-center justify-between p-2 bg-muted/50 rounded-md text-sm">
                          <span>{getStudentName(score.studentId)}</span>
                          <div className="flex gap-3 tabular-nums">
                            <span>G1: {score.game1 ?? 0}</span>
                            <span>G2: {score.game2 ?? 0}</span>
                            {(score.game3 ?? 0) > 0 && <span>G3: {score.game3 ?? 0}</span>}
                            <span className="font-bold">= {(score.game1 ?? 0) + (score.game2 ?? 0) + (score.game3 ?? 0)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function MatchesSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i}>
          <CardContent className="p-4">
            <Skeleton className="h-4 w-32 mb-4" />
            <Skeleton className="h-12 w-full mb-2" />
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function HomePage() {
  const { season } = useSeason();

  const { data: allMatches = [], isLoading: matchesLoading } = useQuery<Match[]>({
    queryKey: ["/api/matches"],
  });

  const { data: schools = [], isLoading: schoolsLoading } = useQuery<School[]>({
    queryKey: ["/api/schools"],
  });

  const { data: students = [], isLoading: studentsLoading } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: studentScores = [], isLoading: scoresLoading } = useQuery<StudentScore[]>({
    queryKey: ["/api/student-scores"],
  });

  const isLoading = matchesLoading || schoolsLoading || studentsLoading || scoresLoading;

  const matches = allMatches.filter((m) => !season || m.season === season);

  const filterMatches = (category: string) => {
    return matches.filter((m) => m.category === category);
  };

  const completedMatches = matches.filter((m) => m.isComplete);
  const recentMatches = completedMatches.slice(0, 4);

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-primary-foreground/20 rounded-full flex items-center justify-center">
              <Target className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-bold">Score Tracker</h1>
          </div>
          <p className="text-primary-foreground/80 max-w-2xl">
            Track high school bowling scores across multiple schools. View baker games, 
            individual games, and standings for Boys and Girls Varsity teams.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid gap-4 md:grid-cols-3 mb-8">
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <Trophy className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="text-match-count">{completedMatches.length}</p>
                <p className="text-sm text-muted-foreground">Completed Matches</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <Target className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="text-school-count">{schools.length}</p>
                <p className="text-sm text-muted-foreground">Participating Schools</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="text-category-count">2</p>
                <p className="text-sm text-muted-foreground">Team Categories</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {!isLoading && recentMatches.length > 0 && (
          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Recent Results</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {recentMatches.map((match) => (
                <MatchCard key={match.id} match={match} schools={schools} students={students} studentScores={studentScores} />
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="text-xl font-semibold mb-4">All Matches by Category</h2>
          <Tabs defaultValue="boys_varsity">
            <TabsList className="mb-4 flex-wrap">
              {TEAM_CATEGORIES.map((cat) => (
                <TabsTrigger key={cat.value} value={cat.value} data-testid={`tab-${cat.value}`}>
                  {cat.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {TEAM_CATEGORIES.map((cat) => (
              <TabsContent key={cat.value} value={cat.value}>
                {isLoading ? (
                  <MatchesSkeleton />
                ) : filterMatches(cat.value).length > 0 ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    {filterMatches(cat.value).map((match) => (
                      <MatchCard key={match.id} match={match} schools={schools} students={students} studentScores={studentScores} />
                    ))}
                  </div>
                ) : (
                  <Card>
                    <CardContent className="p-12 text-center">
                      <Target className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                      <CardTitle className="text-lg mb-2">No Matches Yet</CardTitle>
                      <CardDescription>
                        No {cat.label} matches have been recorded yet.
                      </CardDescription>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </section>
      </div>
    </div>
  );
}
