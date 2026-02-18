import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Trophy, Medal, TrendingUp, Users, User, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type Match, type School, type Student, type StudentScore, TEAM_CATEGORIES } from "@shared/schema";

interface TeamStandingRow {
  school: School;
  wins: number;
  losses: number;
  ties: number;
  totalPins: number;
  matchesPlayed: number;
  avgPins: number;
}

interface IndividualStandingRow {
  student: Student;
  school: School | undefined;
  totalPins: number;
  gamesPlayed: number;
  avgPins: number;
  highGame: number;
}

function calculateTeamStandings(
  matches: Match[], 
  schools: School[], 
  students: Student[],
  studentScores: StudentScore[],
  category: string
): TeamStandingRow[] {
  const categoryMatches = matches.filter((m) => m.category === category && m.isComplete);
  
  const standingsMap = new Map<string, TeamStandingRow>();
  
  schools.forEach((school) => {
    standingsMap.set(school.id, {
      school,
      wins: 0,
      losses: 0,
      ties: 0,
      totalPins: 0,
      matchesPlayed: 0,
      avgPins: 0,
    });
  });

  categoryMatches.forEach((match) => {
    const homeStats = standingsMap.get(match.homeSchoolId);
    const awayStats = standingsMap.get(match.awaySchoolId);
    
    const homePoints = match.homePoints ?? 0;
    const awayPoints = match.awayPoints ?? 0;
    
    const matchScores = studentScores.filter(s => s.matchId === match.id);
    const homeStudentIds = new Set(
      students.filter(s => s.schoolId === match.homeSchoolId && s.category === match.category).map(s => s.id)
    );
    const awayStudentIds = new Set(
      students.filter(s => s.schoolId === match.awaySchoolId && s.category === match.category).map(s => s.id)
    );
    
    const homeBaker = (match.homeBaker1 ?? 0) + (match.homeBaker2 ?? 0) + (match.homeBaker3 ?? 0) + (match.homeBaker4 ?? 0);
    const awayBaker = (match.awayBaker1 ?? 0) + (match.awayBaker2 ?? 0) + (match.awayBaker3 ?? 0) + (match.awayBaker4 ?? 0);
    
    const homeIndividual = matchScores
      .filter(s => homeStudentIds.has(s.studentId))
      .reduce((sum, s) => sum + (s.game1 || 0) + (s.game2 || 0) + (s.game3 || 0), 0);
    
    const awayIndividual = matchScores
      .filter(s => awayStudentIds.has(s.studentId))
      .reduce((sum, s) => sum + (s.game1 || 0) + (s.game2 || 0) + (s.game3 || 0), 0);
    
    const homeTotal = homeBaker + homeIndividual;
    const awayTotal = awayBaker + awayIndividual;
    
    if (homeStats) {
      homeStats.matchesPlayed++;
      homeStats.totalPins += homeTotal;
      
      if (homePoints > awayPoints) {
        homeStats.wins++;
      } else if (homePoints < awayPoints) {
        homeStats.losses++;
      } else {
        homeStats.ties++;
      }
    }
    
    if (awayStats) {
      awayStats.matchesPlayed++;
      awayStats.totalPins += awayTotal;
      
      if (awayPoints > homePoints) {
        awayStats.wins++;
      } else if (awayPoints < homePoints) {
        awayStats.losses++;
      } else {
        awayStats.ties++;
      }
    }
  });

  return Array.from(standingsMap.values())
    .filter((s) => s.matchesPlayed > 0)
    .map((s) => ({
      ...s,
      avgPins: s.matchesPlayed > 0 ? Math.round(s.totalPins / s.matchesPlayed) : 0,
    }))
    .sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (a.losses !== b.losses) return a.losses - b.losses;
      return b.totalPins - a.totalPins;
    });
}

function calculateIndividualStandings(
  students: Student[],
  studentScores: StudentScore[],
  schools: School[],
  matches: Match[],
  category: string
): IndividualStandingRow[] {
  const completedMatchIds = new Set(
    matches.filter((m) => m.category === category && m.isComplete).map((m) => m.id)
  );
  
  const categoryStudents = students.filter((s) => s.category === category);
  
  const standingsMap = new Map<string, IndividualStandingRow>();
  
  categoryStudents.forEach((student) => {
    const school = schools.find((s) => s.id === student.schoolId);
    standingsMap.set(student.id, {
      student,
      school,
      totalPins: 0,
      gamesPlayed: 0,
      avgPins: 0,
      highGame: 0,
    });
  });

  studentScores.forEach((score) => {
    if (!completedMatchIds.has(score.matchId)) return;
    
    const stats = standingsMap.get(score.studentId);
    if (!stats) return;
    
    const game1 = score.game1 ?? 0;
    const game2 = score.game2 ?? 0;
    
    if (game1 > 0) {
      stats.gamesPlayed++;
      stats.totalPins += game1;
      if (game1 > stats.highGame) stats.highGame = game1;
    }
    if (game2 > 0) {
      stats.gamesPlayed++;
      stats.totalPins += game2;
      if (game2 > stats.highGame) stats.highGame = game2;
    }
  });

  return Array.from(standingsMap.values())
    .filter((s) => s.gamesPlayed > 0)
    .map((s) => ({
      ...s,
      avgPins: s.gamesPlayed > 0 ? Math.round(s.totalPins / s.gamesPlayed) : 0,
    }))
    .sort((a, b) => b.avgPins - a.avgPins);
}

function TeamStandingsTable({ standings }: { standings: TeamStandingRow[] }) {
  if (standings.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <Trophy className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
          <CardTitle className="text-lg mb-2">No Team Standings Yet</CardTitle>
          <CardDescription>
            Complete matches will appear in the standings.
          </CardDescription>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">Rank</TableHead>
            <TableHead>School</TableHead>
            <TableHead className="text-center">W</TableHead>
            <TableHead className="text-center">L</TableHead>
            <TableHead className="text-center">T</TableHead>
            <TableHead className="text-center">GP</TableHead>
            <TableHead className="text-right">Total Pins</TableHead>
            <TableHead className="text-right">Avg Pins</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {standings.map((row, index) => (
            <TableRow key={row.school.id} data-testid={`standing-team-row-${row.school.id}`}>
              <TableCell>
                <div className="flex items-center justify-center">
                  {index === 0 && <Medal className="w-5 h-5 text-yellow-500" />}
                  {index === 1 && <Medal className="w-5 h-5 text-gray-400" />}
                  {index === 2 && <Medal className="w-5 h-5 text-amber-600" />}
                  {index > 2 && <span className="text-muted-foreground">{index + 1}</span>}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                    <span className="font-bold text-primary text-xs">
                      {row.school.abbreviation.slice(0, 2)}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium">{row.school.name}</p>
                    {row.school.city && (
                      <p className="text-xs text-muted-foreground">{row.school.city}</p>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell className="text-center font-medium text-green-600 dark:text-green-400">
                {row.wins}
              </TableCell>
              <TableCell className="text-center font-medium text-red-600 dark:text-red-400">
                {row.losses}
              </TableCell>
              <TableCell className="text-center font-medium text-muted-foreground">
                {row.ties}
              </TableCell>
              <TableCell className="text-center">{row.matchesPlayed}</TableCell>
              <TableCell className="text-right font-mono font-medium">{row.totalPins.toLocaleString()}</TableCell>
              <TableCell className="text-right font-mono">{row.avgPins.toLocaleString()}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function IndividualStandingsTable({ standings }: { standings: IndividualStandingRow[] }) {
  if (standings.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <User className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
          <CardTitle className="text-lg mb-2">No Individual Standings Yet</CardTitle>
          <CardDescription>
            Student scores from completed matches will appear here.
          </CardDescription>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">Rank</TableHead>
            <TableHead>Student</TableHead>
            <TableHead>School</TableHead>
            <TableHead className="text-center">Games</TableHead>
            <TableHead className="text-right">Total Pins</TableHead>
            <TableHead className="text-right">Avg</TableHead>
            <TableHead className="text-right">High Game</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {standings.map((row, index) => (
            <TableRow key={row.student.id} data-testid={`standing-individual-row-${row.student.id}`}>
              <TableCell>
                <div className="flex items-center justify-center">
                  {index === 0 && <Medal className="w-5 h-5 text-yellow-500" />}
                  {index === 1 && <Medal className="w-5 h-5 text-gray-400" />}
                  {index === 2 && <Medal className="w-5 h-5 text-amber-600" />}
                  {index > 2 && <span className="text-muted-foreground">{index + 1}</span>}
                </div>
              </TableCell>
              <TableCell>
                <div>
                  <p className="font-medium">{row.student.name}</p>
                  {row.student.grade && (
                    <p className="text-xs text-muted-foreground">Grade {row.student.grade}</p>
                  )}
                </div>
              </TableCell>
              <TableCell>
                {row.school ? (
                  <Badge variant="secondary">{row.school.abbreviation}</Badge>
                ) : (
                  <span className="text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell className="text-center">{row.gamesPlayed}</TableCell>
              <TableCell className="text-right font-mono font-medium">{row.totalPins.toLocaleString()}</TableCell>
              <TableCell className="text-right font-mono font-medium text-primary">{row.avgPins}</TableCell>
              <TableCell className="text-right font-mono">{row.highGame}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

export default function StandingsPage() {
  const [activeCategory, setActiveCategory] = useState("boys_varsity");
  const [activeView, setActiveView] = useState("teams");
  
  const { data: schools = [], isLoading: schoolsLoading } = useQuery<School[]>({
    queryKey: ["/api/schools"],
  });

  const { data: matches = [], isLoading: matchesLoading } = useQuery<Match[]>({
    queryKey: ["/api/matches"],
  });

  const { data: students = [], isLoading: studentsLoading } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: studentScores = [], isLoading: scoresLoading } = useQuery<StudentScore[]>({
    queryKey: ["/api/student-scores"],
  });

  const isLoading = schoolsLoading || matchesLoading || studentsLoading || scoresLoading;
  
  const activeCategoryLabel = TEAM_CATEGORIES.find(c => c.value === activeCategory)?.label ?? "Standings";
  const printDate = new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  return (
    <div className="space-y-6">
      {/* Print Header - Only visible when printing */}
      <div className="hidden print:block print-header">
        <div className="text-center border-b-2 border-black pb-4 mb-6">
          <h1 className="text-3xl font-bold tracking-tight">High School Bowling League</h1>
          <h2 className="text-xl font-semibold mt-2">{activeCategoryLabel} - {activeView === "teams" ? "Team" : "Individual"} Standings</h2>
          <p className="text-sm mt-2">Generated on {printDate}</p>
        </div>
      </div>
      
      <div className="flex items-start justify-between gap-4 flex-wrap print:hidden">
        <div>
          <h1 className="text-2xl font-bold">Standings</h1>
          <p className="text-muted-foreground">
            View team and individual standings by category
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => window.print()}
          data-testid="button-print-standings"
        >
          <Printer className="w-4 h-4 mr-2" />
          Print
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-64" />
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-48 w-full" />
            </CardContent>
          </Card>
        </div>
      ) : (
        <Tabs value={activeCategory} onValueChange={setActiveCategory}>
          <TabsList className="flex-wrap mb-4 print:hidden">
            {TEAM_CATEGORIES.map((cat) => (
              <TabsTrigger key={cat.value} value={cat.value} data-testid={`tab-standings-${cat.value}`}>
                {cat.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {TEAM_CATEGORIES.map((cat) => {
            const teamStandings = calculateTeamStandings(matches, schools, students, studentScores, cat.value);
            const individualStandings = calculateIndividualStandings(students, studentScores, schools, matches, cat.value);
            return (
              <TabsContent key={cat.value} value={cat.value}>
                <Tabs value={activeView} onValueChange={setActiveView}>
                  <TabsList className="mb-4 print:hidden">
                    <TabsTrigger value="teams" data-testid={`tab-${cat.value}-teams`}>
                      <Users className="w-4 h-4 mr-2" />
                      Teams
                    </TabsTrigger>
                    <TabsTrigger value="individuals" data-testid={`tab-${cat.value}-individuals`}>
                      <User className="w-4 h-4 mr-2" />
                      Individuals
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="teams">
                    <div className="space-y-4">
                      <div className="flex items-center gap-4 flex-wrap">
                        <Badge variant="outline" className="text-sm">
                          <TrendingUp className="w-3 h-3 mr-1" />
                          {teamStandings.length} Teams
                        </Badge>
                        <Badge variant="outline" className="text-sm">
                          <Trophy className="w-3 h-3 mr-1" />
                          {matches.filter((m) => m.category === cat.value && m.isComplete).length} Matches
                        </Badge>
                      </div>
                      <TeamStandingsTable standings={teamStandings} />
                    </div>
                  </TabsContent>

                  <TabsContent value="individuals">
                    <div className="space-y-4">
                      <div className="flex items-center gap-4 flex-wrap">
                        <Badge variant="outline" className="text-sm">
                          <User className="w-3 h-3 mr-1" />
                          {individualStandings.length} Bowlers
                        </Badge>
                      </div>
                      
                      {individualStandings.length > 0 && (() => {
                        const highGameLeader = [...individualStandings].sort((a, b) => b.highGame - a.highGame)[0];
                        return (
                          <Card className="bg-gradient-to-r from-yellow-500/10 to-amber-500/10 border-yellow-500/30">
                            <CardContent className="p-4">
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-yellow-500/20 rounded-full flex items-center justify-center">
                                  <Trophy className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
                                </div>
                                <div className="flex-1">
                                  <p className="text-sm text-muted-foreground">High Game Leader</p>
                                  <p className="text-lg font-bold">{highGameLeader.student.name}</p>
                                  <p className="text-sm text-muted-foreground">
                                    {highGameLeader.school?.name ?? "Unknown School"}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="text-3xl font-bold text-yellow-600 dark:text-yellow-400">
                                    {highGameLeader.highGame}
                                  </p>
                                  <p className="text-xs text-muted-foreground">pins</p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })()}

                      <IndividualStandingsTable standings={individualStandings} />
                    </div>
                  </TabsContent>
                </Tabs>
              </TabsContent>
            );
          })}
        </Tabs>
      )}
    </div>
  );
}
