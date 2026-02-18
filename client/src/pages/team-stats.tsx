import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Building2, Trophy, TrendingUp, Target } from "lucide-react";
import { TEAM_CATEGORIES, type Student, type StudentScore, type School, type Match } from "@shared/schema";
import { useSeason } from "@/lib/season";
import { useState, useMemo } from "react";

interface TeamStats {
  school: School;
  wins: number;
  losses: number;
  ties: number;
  totalPoints: number;
  totalPins: number;
  matchesPlayed: number;
  avgPoints: number;
  highPoints: number;
  winPct: number;
}

export default function TeamStatsPage() {
  const { season } = useSeason();
  const [selectedCategory, setSelectedCategory] = useState("boys_varsity");

  const { data: allMatches = [], isLoading: matchesLoading } = useQuery<Match[]>({
    queryKey: ["/api/matches"],
  });

  const matches = useMemo(() => allMatches.filter(m => !season || m.season === season), [allMatches, season]);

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

  const teamStats = useMemo(() => {
    const categoryMatches = matches.filter(m => m.category === selectedCategory && m.isComplete);
    
    const statsMap = new Map<string, TeamStats>();
    
    schools.forEach(school => {
      statsMap.set(school.id, {
        school,
        wins: 0,
        losses: 0,
        ties: 0,
        totalPoints: 0,
        totalPins: 0,
        matchesPlayed: 0,
        avgPoints: 0,
        highPoints: 0,
        winPct: 0,
      });
    });

    categoryMatches.forEach(match => {
      const isSelf = match.homeSchoolId === match.awaySchoolId;
      const homeStats = statsMap.get(match.homeSchoolId);
      
      const homePoints = match.homePoints ?? 0;
      const awayPoints = match.awayPoints ?? 0;
      
      const matchScores = studentScores.filter(s => s.matchId === match.id);
      const homeStudentIds = new Set(
        students.filter(s => s.schoolId === match.homeSchoolId && s.category === match.category).map(s => s.id)
      );
      
      const homeBaker = (match.homeBaker1 ?? 0) + (match.homeBaker2 ?? 0) + (match.homeBaker3 ?? 0) + (match.homeBaker4 ?? 0);
      
      const homeIndividual = matchScores
        .filter(s => homeStudentIds.has(s.studentId))
        .reduce((sum, s) => sum + (s.game1 || 0) + (s.game2 || 0) + (s.game3 || 0), 0);
      
      const homeTotal = homeBaker + homeIndividual;
      
      if (homeStats) {
        homeStats.matchesPlayed++;
        homeStats.totalPoints += homePoints;
        homeStats.totalPins += homeTotal;
        homeStats.highPoints = Math.max(homeStats.highPoints, homePoints);
        
        if (!isSelf) {
          if (homePoints > awayPoints) {
            homeStats.wins++;
          } else if (homePoints < awayPoints) {
            homeStats.losses++;
          } else {
            homeStats.ties++;
          }
        }
      }
      
      if (!isSelf) {
        const awayStats = statsMap.get(match.awaySchoolId);
        const awayStudentIds = new Set(
          students.filter(s => s.schoolId === match.awaySchoolId && s.category === match.category).map(s => s.id)
        );
        const awayBaker = (match.awayBaker1 ?? 0) + (match.awayBaker2 ?? 0) + (match.awayBaker3 ?? 0) + (match.awayBaker4 ?? 0);
        const awayIndividual = matchScores
          .filter(s => awayStudentIds.has(s.studentId))
          .reduce((sum, s) => sum + (s.game1 || 0) + (s.game2 || 0) + (s.game3 || 0), 0);
        const awayTotal = awayBaker + awayIndividual;

        if (awayStats) {
          awayStats.matchesPlayed++;
          awayStats.totalPoints += awayPoints;
          awayStats.totalPins += awayTotal;
          awayStats.highPoints = Math.max(awayStats.highPoints, awayPoints);
          
          if (awayPoints > homePoints) {
            awayStats.wins++;
          } else if (awayPoints < homePoints) {
            awayStats.losses++;
          } else {
            awayStats.ties++;
          }
        }
      }
    });

    return Array.from(statsMap.values())
      .filter(s => s.matchesPlayed > 0)
      .map(s => ({
        ...s,
        avgPoints: s.matchesPlayed > 0 ? Math.round((s.totalPoints / s.matchesPlayed) * 10) / 10 : 0,
        winPct: s.matchesPlayed > 0 ? Math.round((s.wins / s.matchesPlayed) * 100) : 0,
      }))
      .sort((a, b) => {
        if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
        if (b.wins !== a.wins) return b.wins - a.wins;
        return a.losses - b.losses;
      });
  }, [matches, schools, students, studentScores, selectedCategory]);

  const topTeam = teamStats[0];
  const highPointsTeam = teamStats.reduce<TeamStats | null>(
    (best, t) => (!best || t.highPoints > best.highPoints) ? t : best,
    null
  );
  const totalTeams = teamStats.length;

  const getCategoryLabel = (value: string) =>
    TEAM_CATEGORIES.find(c => c.value === value)?.label ?? value;

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-10 h-10 bg-primary-foreground/20 rounded-full flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold">Team Standings</h1>
          </div>
          <p className="text-primary-foreground/80">
            View team records and statistics across all schools
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex items-center gap-4 mb-6 flex-wrap">
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-[180px]" data-testid="select-team-category">
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {TEAM_CATEGORIES.map(cat => (
                <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-4 md:grid-cols-3 mb-6">
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                <Trophy className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Top Team</p>
                <p className="font-bold" data-testid="text-top-team">
                  {topTeam ? `${topTeam.school.name} (${topTeam.wins}-${topTeam.losses})` : "N/A"}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">High Match Points</p>
                <p className="font-bold" data-testid="text-high-points">
                  {highPointsTeam ? `${highPointsTeam.school.abbreviation} (${highPointsTeam.highPoints})` : "N/A"}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                <Target className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Teams Competing</p>
                <p className="font-bold" data-testid="text-total-teams">{totalTeams}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {isLoading ? (
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-[300px] w-full" />
            </CardContent>
          </Card>
        ) : teamStats.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{getCategoryLabel(selectedCategory)} Standings</CardTitle>
              <CardDescription>
                Ranked by total points, then wins
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">Rank</TableHead>
                    <TableHead>School</TableHead>
                    <TableHead className="text-center">Record</TableHead>
                    <TableHead className="text-center">Win %</TableHead>
                    <TableHead className="text-center">Matches</TableHead>
                    <TableHead className="text-center">Avg Pts</TableHead>
                    <TableHead className="text-center">High Pts</TableHead>
                    <TableHead className="text-right">Total Pts</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teamStats.map((stats, idx) => (
                    <TableRow key={stats.school.id} data-testid={`row-team-${stats.school.id}`}>
                      <TableCell className="font-medium">
                        {idx === 0 && <Trophy className="w-4 h-4 text-yellow-500 inline mr-1" />}
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{stats.school.name}</span>
                          <Badge variant="outline">{stats.school.abbreviation}</Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-center font-bold">
                        {stats.wins}-{stats.losses}{stats.ties > 0 ? `-${stats.ties}` : ''}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={stats.winPct >= 50 ? "default" : "secondary"}>
                          {stats.winPct}%
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">{stats.matchesPlayed}</TableCell>
                      <TableCell className="text-center font-medium">{stats.avgPoints}</TableCell>
                      <TableCell className="text-center text-green-600 dark:text-green-400">{stats.highPoints}</TableCell>
                      <TableCell className="text-right tabular-nums">{stats.totalPoints}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-12 text-center">
              <Building2 className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <CardTitle className="text-lg mb-2">No Team Statistics Yet</CardTitle>
              <CardDescription>
                No {getCategoryLabel(selectedCategory)} matches have been completed yet.
              </CardDescription>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
