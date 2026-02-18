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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Users, Trophy, TrendingUp, Calendar } from "lucide-react";
import { TEAM_CATEGORIES, type Student, type StudentScore, type School, type Match, type Tournament } from "@shared/schema";
import { useSeason } from "@/lib/season";
import { useState, useMemo } from "react";

interface StudentStats {
  student: Student;
  schoolName: string;
  schoolAbbr: string;
  gameCount: number;
  totalPins: number;
  avgScore: number;
  highGame: number;
  lowGame: number;
}

export default function StudentsStatsPage() {
  const { season } = useSeason();
  const [selectedCategory, setSelectedCategory] = useState("boys_varsity");
  const [selectedSchool, setSelectedSchool] = useState("all");
  const [selectedStudent, setSelectedStudent] = useState<StudentStats | null>(null);

  const { data: students = [], isLoading: studentsLoading } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: scores = [], isLoading: scoresLoading } = useQuery<StudentScore[]>({
    queryKey: ["/api/student-scores"],
  });

  const { data: schools = [], isLoading: schoolsLoading } = useQuery<School[]>({
    queryKey: ["/api/schools"],
  });

  const { data: allMatches = [] } = useQuery<Match[]>({
    queryKey: ["/api/matches"],
  });

  const isLoading = studentsLoading || scoresLoading || schoolsLoading;

  const matches = useMemo(() => allMatches.filter(m => !season || m.season === season), [allMatches, season]);

  const studentStats = useMemo(() => {
    const completedMatchIds = new Set(matches.filter(m => m.isComplete).map(m => m.id));
    
    return students
      .filter(student => student.category === selectedCategory)
      .filter(student => selectedSchool === "all" || student.schoolId === selectedSchool)
      .map(student => {
        const school = schools.find(s => s.id === student.schoolId);
        const studentScores = scores.filter(
          s => s.studentId === student.id && completedMatchIds.has(s.matchId)
        );
        
        const allGames = studentScores.flatMap(s => [s.game1 ?? 0, s.game2 ?? 0, s.game3 ?? 0]).filter(g => g > 0);
        const totalPins = allGames.reduce((sum, g) => sum + g, 0);
        const avgScore = allGames.length > 0 ? Math.round(totalPins / allGames.length) : 0;
        const highGame = allGames.length > 0 ? Math.max(...allGames) : 0;
        const lowGame = allGames.length > 0 ? Math.min(...allGames) : 0;

        return {
          student,
          schoolName: school?.name ?? "Unknown",
          schoolAbbr: school?.abbreviation ?? "UNK",
          gameCount: allGames.length,
          totalPins,
          avgScore,
          highGame,
          lowGame,
        } as StudentStats;
      })
      .filter(stats => stats.gameCount > 0)
      .sort((a, b) => b.avgScore - a.avgScore);
  }, [students, scores, schools, matches, selectedCategory, selectedSchool]);

  const categorySchools = useMemo(() => {
    const categoryStudentSchoolIds = new Set(
      students.filter(s => s.category === selectedCategory).map(s => s.schoolId)
    );
    return schools.filter(s => categoryStudentSchoolIds.has(s.id));
  }, [students, schools, selectedCategory]);

  const { data: tournaments = [] } = useQuery<Tournament[]>({
    queryKey: ["/api/tournaments"],
  });

  const studentGameHistory = useMemo(() => {
    if (!selectedStudent) return [];
    
    const completedMatches = matches.filter(m => m.isComplete);
    const studentScores = scores.filter(s => s.studentId === selectedStudent.student.id);
    
    return studentScores
      .map(score => {
        const match = completedMatches.find(m => m.id === score.matchId);
        if (!match) return null;
        
        const isTournament = match.homeSchoolId === match.awaySchoolId;
        const homeSchool = schools.find(s => s.id === match.homeSchoolId);
        const awaySchool = schools.find(s => s.id === match.awaySchoolId);
        const isHome = match.homeSchoolId === selectedStudent.student.schoolId;
        const opponent = isHome ? awaySchool : homeSchool;
        const tournament = match.tournamentId ? tournaments.find(t => t.id === match.tournamentId) : null;
        
        return {
          matchId: match.id,
          date: match.matchDate,
          opponent: isTournament ? (tournament?.name ?? "Tournament") : (opponent?.name ?? "Unknown"),
          opponentAbbr: isTournament ? "TRN" : (opponent?.abbreviation ?? "UNK"),
          game1: score.game1 ?? 0,
          game2: score.game2 ?? 0,
          game3: score.game3 ?? 0,
          total: (score.game1 ?? 0) + (score.game2 ?? 0) + (score.game3 ?? 0),
          location: match.location,
          tournamentId: match.tournamentId,
          isTournament,
        };
      })
      .filter((g): g is NonNullable<typeof g> => g !== null)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [selectedStudent, matches, scores, schools, tournaments]);

  const topScorer = studentStats[0];
  const highGameStudent = studentStats.reduce<StudentStats | null>(
    (best, s) => (!best || s.highGame > best.highGame) ? s : best, 
    null
  );
  const totalStudents = studentStats.length;

  const getCategoryLabel = (value: string) => 
    TEAM_CATEGORIES.find(c => c.value === value)?.label ?? value;

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4 mb-2">
            <div className="w-10 h-10 bg-primary-foreground/20 rounded-full flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold">Student Statistics</h1>
          </div>
          <p className="text-primary-foreground/80">
            View individual bowling scores and statistics for all students
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex items-center gap-4 mb-6 flex-wrap">
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-[180px]" data-testid="select-stats-category">
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {TEAM_CATEGORIES.map(cat => (
                <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedSchool} onValueChange={setSelectedSchool}>
            <SelectTrigger className="w-[200px]" data-testid="select-stats-school">
              <SelectValue placeholder="All Schools" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Schools</SelectItem>
              {categorySchools.map(school => (
                <SelectItem key={school.id} value={school.id}>{school.name}</SelectItem>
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
                <p className="text-xs text-muted-foreground">Top Average</p>
                <p className="font-bold" data-testid="text-top-scorer">
                  {topScorer ? `${topScorer.student.name} (${topScorer.avgScore})` : "N/A"}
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
                <p className="text-xs text-muted-foreground">High Game</p>
                <p className="font-bold" data-testid="text-high-game">
                  {highGameStudent ? `${highGameStudent.student.name} (${highGameStudent.highGame})` : "N/A"}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Students with Scores</p>
                <p className="font-bold" data-testid="text-total-students">{totalStudents}</p>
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
        ) : studentStats.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{getCategoryLabel(selectedCategory)} Leaderboard</CardTitle>
              <CardDescription>
                Ranked by average score across completed matches
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">Rank</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>School</TableHead>
                    <TableHead className="text-center">Grade</TableHead>
                    <TableHead className="text-center">Games</TableHead>
                    <TableHead className="text-center">Average</TableHead>
                    <TableHead className="text-center">High</TableHead>
                    <TableHead className="text-center">Low</TableHead>
                    <TableHead className="text-right">Total Pins</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {studentStats.map((stats, idx) => (
                    <TableRow key={stats.student.id} data-testid={`row-student-${stats.student.id}`}>
                      <TableCell className="font-medium">
                        {idx === 0 && <Trophy className="w-4 h-4 text-yellow-500 inline mr-1" />}
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <button
                          className="font-medium text-left hover:text-primary hover:underline cursor-pointer"
                          onClick={() => setSelectedStudent(stats)}
                          data-testid={`button-student-${stats.student.id}`}
                        >
                          {stats.student.name}
                        </button>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{stats.schoolAbbr}</Badge>
                      </TableCell>
                      <TableCell className="text-center">{stats.student.grade}</TableCell>
                      <TableCell className="text-center">{stats.gameCount}</TableCell>
                      <TableCell className="text-center font-bold">{stats.avgScore}</TableCell>
                      <TableCell className="text-center text-green-600 dark:text-green-400">{stats.highGame}</TableCell>
                      <TableCell className="text-center text-muted-foreground">{stats.lowGame}</TableCell>
                      <TableCell className="text-right tabular-nums">{stats.totalPins}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-12 text-center">
              <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <CardTitle className="text-lg mb-2">No Student Scores Yet</CardTitle>
              <CardDescription>
                {selectedSchool !== "all" 
                  ? "No scores recorded for students from this school in this category."
                  : `No ${getCategoryLabel(selectedCategory)} student scores have been recorded yet.`}
              </CardDescription>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={!!selectedStudent} onOpenChange={(open) => !open && setSelectedStudent(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              {selectedStudent?.student.name}
            </DialogTitle>
            <DialogDescription>
              {selectedStudent?.schoolName} - Grade {selectedStudent?.student.grade ?? "N/A"}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 md:grid-cols-4 mb-4">
            <div className="text-center p-3 bg-muted rounded-md">
              <p className="text-xs text-muted-foreground">Games</p>
              <p className="text-xl font-bold" data-testid="text-detail-games">{selectedStudent?.gameCount}</p>
            </div>
            <div className="text-center p-3 bg-muted rounded-md">
              <p className="text-xs text-muted-foreground">Average</p>
              <p className="text-xl font-bold" data-testid="text-detail-avg">{selectedStudent?.avgScore}</p>
            </div>
            <div className="text-center p-3 bg-muted rounded-md">
              <p className="text-xs text-muted-foreground">High Game</p>
              <p className="text-xl font-bold text-green-600 dark:text-green-400" data-testid="text-detail-high">{selectedStudent?.highGame}</p>
            </div>
            <div className="text-center p-3 bg-muted rounded-md">
              <p className="text-xs text-muted-foreground">Total Pins</p>
              <p className="text-xl font-bold" data-testid="text-detail-total">{selectedStudent?.totalPins}</p>
            </div>
          </div>

          {studentGameHistory.length > 0 ? (
            (() => {
              const hasGame3 = studentGameHistory.some(g => g.game3 > 0);
              return (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>vs</TableHead>
                      <TableHead className="text-center">G1</TableHead>
                      <TableHead className="text-center">G2</TableHead>
                      {hasGame3 && <TableHead className="text-center">G3</TableHead>}
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {studentGameHistory.map((game) => {
                      const safeDate = game.date.includes("T") ? game.date : game.date + "T12:00:00";
                      return (
                      <TableRow key={game.matchId} data-testid={`row-game-${game.matchId}`}>
                        <TableCell className="flex items-center gap-2">
                          <Calendar className="w-3 h-3 text-muted-foreground" />
                          {new Date(safeDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </TableCell>
                        <TableCell>
                          {game.isTournament ? (
                            <Badge variant="secondary">
                              <Trophy className="w-3 h-3 mr-1" />
                              {game.opponent}
                            </Badge>
                          ) : (
                            <Badge variant="outline">{game.opponentAbbr}</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-center tabular-nums">{game.game1}</TableCell>
                        <TableCell className="text-center tabular-nums">{game.game2}</TableCell>
                        {hasGame3 && <TableCell className="text-center tabular-nums">{game.game3}</TableCell>}
                        <TableCell className="text-right font-medium tabular-nums">{game.total}</TableCell>
                      </TableRow>
                    );
                    })}
                  </TableBody>
                </Table>
              );
            })()
          ) : (
            <p className="text-center text-muted-foreground py-4">No game history available.</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
