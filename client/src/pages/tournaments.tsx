import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Trophy, Calendar, MapPin, Target, Users } from "lucide-react";
import { type Tournament, type Match, type School, type Student, type StudentScore, TOURNAMENT_TYPES, TEAM_CATEGORIES } from "@shared/schema";
import { useSeason } from "@/lib/season";

export default function TournamentsPage() {
  const { season } = useSeason();
  const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);

  const { data: allTournaments = [], isLoading: tournamentsLoading } = useQuery<Tournament[]>({
    queryKey: ["/api/tournaments"],
  });

  const tournaments = allTournaments.filter(t => !season || t.season === season);

  const { data: allMatches = [] } = useQuery<Match[]>({
    queryKey: ["/api/matches"],
  });

  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ["/api/schools"],
  });

  const { data: students = [] } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: studentScores = [] } = useQuery<StudentScore[]>({
    queryKey: ["/api/student-scores"],
  });

  const getTypeLabel = (type: string) => {
    return TOURNAMENT_TYPES.find(t => t.value === type)?.label ?? type;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const getSchoolName = (id: string) => schools.find(s => s.id === id)?.name ?? "Unknown";
  const getSchoolAbbr = (id: string) => schools.find(s => s.id === id)?.abbreviation ?? "???";

  const getTournamentMatches = (tournamentId: string) => {
    return allMatches.filter(m => m.tournamentId === tournamentId);
  };

  const isSelfMatch = (match: Match) => match.homeSchoolId === match.awaySchoolId;

  const calculateTournamentStandings = (tournamentId: string, category: string) => {
    const matches = getTournamentMatches(tournamentId).filter(m => m.category === category && m.isComplete);
    const standings: Record<string, { schoolId: string; points: number; pins: number }> = {};

    matches.forEach(match => {
      const isSelf = isSelfMatch(match);
      const homePoints = match.homePoints ?? 0;
      const awayPoints = match.awayPoints ?? 0;

      const homeBaker = (match.homeBaker1 ?? 0) + (match.homeBaker2 ?? 0) + (match.homeBaker3 ?? 0) + (match.homeBaker4 ?? 0);
      const awayBaker = (match.awayBaker1 ?? 0) + (match.awayBaker2 ?? 0) + (match.awayBaker3 ?? 0) + (match.awayBaker4 ?? 0);
      const homeInd = (match.homeIndividual1 ?? 0) + (match.homeIndividual2 ?? 0);
      const awayInd = (match.awayIndividual1 ?? 0) + (match.awayIndividual2 ?? 0);
      const matchScores = studentScores.filter(s => s.matchId === match.id);
      const homeStudentPins = matchScores.filter(s => {
        const student = students.find(st => st.id === s.studentId);
        return student?.schoolId === match.homeSchoolId;
      }).reduce((sum, s) => sum + (s.game1 ?? 0) + (s.game2 ?? 0) + (s.game3 ?? 0), 0);

      const homePins = homeBaker + homeInd + homeStudentPins;

      if (!standings[match.homeSchoolId]) {
        standings[match.homeSchoolId] = { schoolId: match.homeSchoolId, points: 0, pins: 0 };
      }

      standings[match.homeSchoolId].points += homePoints;
      standings[match.homeSchoolId].pins += homePins;

      if (!isSelf) {
        const awayStudentPins = matchScores.filter(s => {
          const student = students.find(st => st.id === s.studentId);
          return student?.schoolId === match.awaySchoolId;
        }).reduce((sum, s) => sum + (s.game1 ?? 0) + (s.game2 ?? 0) + (s.game3 ?? 0), 0);
        const awayPins = awayBaker + awayInd + awayStudentPins;

        if (!standings[match.awaySchoolId]) {
          standings[match.awaySchoolId] = { schoolId: match.awaySchoolId, points: 0, pins: 0 };
        }
        standings[match.awaySchoolId].points += awayPoints;
        standings[match.awaySchoolId].pins += awayPins;
      }
    });

    return Object.values(standings).sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return b.pins - a.pins;
    });
  };

  const getStudentName = (studentId: string) => {
    return students.find(s => s.id === studentId)?.name ?? "Unknown";
  };

  if (tournamentsLoading) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="max-w-7xl mx-auto">
          <Skeleton className="h-10 w-64 mb-6" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-12 w-12 rounded-full mb-4" />
                  <Skeleton className="h-5 w-32 mb-2" />
                  <Skeleton className="h-4 w-24" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-primary-foreground/20 rounded-full flex items-center justify-center">
              <Trophy className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-bold">Tournaments</h1>
          </div>
          <p className="text-primary-foreground/80 max-w-2xl">
            View tournament brackets, standings, and match results for pre-conference, 
            post-conference, and special events.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {tournaments.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Trophy className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" />
              <CardTitle className="mb-2">No Tournaments Yet</CardTitle>
              <CardDescription>
                No tournaments have been scheduled. Check back later!
              </CardDescription>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {tournaments.map((tournament) => {
              const matchCount = getTournamentMatches(tournament.id).length;
              const completedCount = getTournamentMatches(tournament.id).filter(m => m.isComplete).length;
              
              return (
                <Card 
                  key={tournament.id} 
                  className="cursor-pointer hover-elevate transition-all"
                  onClick={() => setSelectedTournament(tournament)}
                  data-testid={`card-tournament-${tournament.id}`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                        <Trophy className="w-6 h-6 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-lg truncate">{tournament.name}</h3>
                        <Badge variant="secondary" className="mt-1">{getTypeLabel(tournament.type)}</Badge>
                      </div>
                    </div>
                    
                    <div className="space-y-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>
                          {formatDate(tournament.startDate)}
                          {tournament.endDate && ` - ${formatDate(tournament.endDate)}`}
                        </span>
                      </div>
                      {tournament.location && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          <span>{tournament.location}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <Target className="w-4 h-4" />
                        <span>{completedCount}/{matchCount} matches completed</span>
                      </div>
                    </div>
                    
                    {tournament.description && (
                      <p className="mt-3 text-sm text-muted-foreground line-clamp-2">
                        {tournament.description}
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={!!selectedTournament} onOpenChange={() => setSelectedTournament(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedTournament && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  <Trophy className="w-6 h-6 text-primary" />
                  {selectedTournament.name}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-6">
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                  <Badge variant="secondary">{getTypeLabel(selectedTournament.type)}</Badge>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {formatDate(selectedTournament.startDate)}
                    {selectedTournament.endDate && ` - ${formatDate(selectedTournament.endDate)}`}
                  </div>
                  {selectedTournament.location && (
                    <div className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      {selectedTournament.location}
                    </div>
                  )}
                </div>

                {selectedTournament.description && (
                  <p className="text-muted-foreground">{selectedTournament.description}</p>
                )}

                <Tabs defaultValue="boys_varsity">
                  <TabsList className="mb-4">
                    {TEAM_CATEGORIES.map((cat) => (
                      <TabsTrigger key={cat.value} value={cat.value} data-testid={`tab-${cat.value}`}>
                        {cat.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>

                  {TEAM_CATEGORIES.map((cat) => {
                    const standings = calculateTournamentStandings(selectedTournament.id, cat.value);
                    const matches = getTournamentMatches(selectedTournament.id).filter(m => m.category === cat.value);

                    return (
                      <TabsContent key={cat.value} value={cat.value} className="space-y-6">
                        <div>
                          <h3 className="font-semibold mb-3 flex items-center gap-2">
                            <Trophy className="w-4 h-4" />
                            Standings
                          </h3>
                          {standings.length > 0 ? (
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="w-12">#</TableHead>
                                  <TableHead>School</TableHead>
                                  <TableHead className="text-right">Points</TableHead>
                                  <TableHead className="text-right">Total Pins</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {standings.map((team, idx) => (
                                  <TableRow key={team.schoolId} data-testid={`row-standings-${team.schoolId}`}>
                                    <TableCell className="font-medium" data-testid={`text-rank-${team.schoolId}`}>{idx + 1}</TableCell>
                                    <TableCell>
                                      <div className="flex items-center gap-2">
                                        <Badge variant="outline">{getSchoolAbbr(team.schoolId)}</Badge>
                                        <span data-testid={`text-school-${team.schoolId}`}>{getSchoolName(team.schoolId)}</span>
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-right font-semibold" data-testid={`text-points-${team.schoolId}`}>{team.points}</TableCell>
                                    <TableCell className="text-right text-muted-foreground" data-testid={`text-pins-${team.schoolId}`}>{team.pins}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          ) : (
                            <p className="text-muted-foreground text-sm">No completed matches yet.</p>
                          )}
                        </div>

                        <div>
                          <h3 className="font-semibold mb-3 flex items-center gap-2">
                            <Target className="w-4 h-4" />
                            Team Results
                          </h3>
                          {matches.length > 0 ? (
                            <div className="space-y-2">
                              {matches.map((match) => {
                                const homePoints = match.homePoints ?? 0;
                                const isSelf = isSelfMatch(match);
                                const bakerTotal = (match.homeBaker1 ?? 0) + (match.homeBaker2 ?? 0) + (match.homeBaker3 ?? 0) + (match.homeBaker4 ?? 0);
                                const matchStudentPins = studentScores
                                  .filter(s => s.matchId === match.id)
                                  .reduce((sum, s) => sum + (s.game1 ?? 0) + (s.game2 ?? 0) + (s.game3 ?? 0), 0);
                                const totalPins = bakerTotal + matchStudentPins;

                                if (isSelf) {
                                  return (
                                    <Card
                                      key={match.id}
                                      className="cursor-pointer hover-elevate"
                                      onClick={() => setSelectedMatch(match)}
                                      data-testid={`card-match-${match.id}`}
                                    >
                                      <CardContent className="p-4">
                                        <div className="flex items-center justify-between gap-4 flex-wrap">
                                          <div className="flex items-center gap-2">
                                            <Badge variant="outline">{getSchoolAbbr(match.homeSchoolId)}</Badge>
                                            <span className="font-medium">{getSchoolName(match.homeSchoolId)}</span>
                                          </div>
                                          {match.isComplete ? (
                                            <Badge variant="default">Complete</Badge>
                                          ) : (
                                            <Badge variant="secondary">Pending</Badge>
                                          )}
                                        </div>
                                        {match.isComplete && (
                                          <div className="mt-2 flex items-center gap-6 text-sm">
                                            <span className="text-muted-foreground">
                                              Points: <span className="font-semibold text-foreground tabular-nums">{homePoints}</span>
                                            </span>
                                            <span className="text-muted-foreground">
                                              Total Pins: <span className="font-semibold text-foreground tabular-nums">{totalPins}</span>
                                            </span>
                                          </div>
                                        )}
                                      </CardContent>
                                    </Card>
                                  );
                                }

                                const awayPoints = match.awayPoints ?? 0;
                                const homeWon = homePoints > awayPoints;
                                const awayWon = awayPoints > homePoints;
                                const matchDate = new Date(match.matchDate);

                                return (
                                  <Card 
                                    key={match.id} 
                                    className="cursor-pointer hover-elevate"
                                    onClick={() => setSelectedMatch(match)}
                                    data-testid={`card-match-${match.id}`}
                                  >
                                    <CardContent className="p-4">
                                      <div className="flex items-center justify-between gap-4 flex-wrap">
                                        <div className="text-sm text-muted-foreground">
                                          {matchDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                          {match.location && ` • ${match.location}`}
                                        </div>
                                        {match.isComplete ? (
                                          <Badge variant="default">Complete</Badge>
                                        ) : (
                                          <Badge variant="secondary">Scheduled</Badge>
                                        )}
                                      </div>
                                      <div className="mt-2 flex items-center justify-between gap-4">
                                        <div className={`flex-1 ${homeWon && match.isComplete ? "font-semibold text-primary" : ""}`}>
                                          {homeWon && match.isComplete && <Trophy className="w-3 h-3 inline mr-1" />}
                                          {getSchoolName(match.homeSchoolId)}
                                        </div>
                                        <div className="font-bold tabular-nums">
                                          {match.isComplete ? `${homePoints} - ${awayPoints}` : "vs"}
                                        </div>
                                        <div className={`flex-1 text-right ${awayWon && match.isComplete ? "font-semibold text-primary" : ""}`}>
                                          {getSchoolName(match.awaySchoolId)}
                                          {awayWon && match.isComplete && <Trophy className="w-3 h-3 inline ml-1" />}
                                        </div>
                                      </div>
                                    </CardContent>
                                  </Card>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-muted-foreground text-sm">No results for this category yet.</p>
                          )}
                        </div>
                      </TabsContent>
                    );
                  })}
                </Tabs>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!selectedMatch} onOpenChange={() => setSelectedMatch(null)}>
        <DialogContent className="max-w-2xl">
          {selectedMatch && (() => {
            const homeSchool = schools.find(s => s.id === selectedMatch.homeSchoolId);
            const awaySchool = schools.find(s => s.id === selectedMatch.awaySchoolId);
            const homePoints = selectedMatch.homePoints ?? 0;
            const isSelf = isSelfMatch(selectedMatch);

            const matchScores = studentScores.filter(s => s.matchId === selectedMatch.id);
            const homeStudentScores = matchScores.filter(s => {
              const student = students.find(st => st.id === s.studentId);
              return student?.schoolId === selectedMatch.homeSchoolId;
            });

            if (isSelf) {
              const bakerTotal = (selectedMatch.homeBaker1 ?? 0) + (selectedMatch.homeBaker2 ?? 0) +
                (selectedMatch.homeBaker3 ?? 0) + (selectedMatch.homeBaker4 ?? 0);
              const individualTotal = homeStudentScores.reduce(
                (sum, s) => sum + (s.game1 ?? 0) + (s.game2 ?? 0) + (s.game3 ?? 0), 0
              );

              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <Trophy className="w-5 h-5 text-primary" />
                      {homeSchool?.name ?? "Unknown"}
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
                          <p className="text-2xl font-bold tabular-nums">{bakerTotal + individualTotal}</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="font-semibold text-sm">Baker Games</h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                        {[
                          { label: "Game 1", value: selectedMatch.homeBaker1 ?? 0 },
                          { label: "Game 2", value: selectedMatch.homeBaker2 ?? 0 },
                          { label: "Game 3", value: selectedMatch.homeBaker3 ?? 0 },
                          { label: "Game 4", value: selectedMatch.homeBaker4 ?? 0 },
                        ].map(g => (
                          <div key={g.label} className="p-2 bg-muted/50 rounded-md">
                            <span className="text-muted-foreground">{g.label}:</span>
                            <span className="ml-2 font-medium tabular-nums">{g.value}</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Baker Total: <span className="font-semibold text-foreground tabular-nums">{bakerTotal}</span>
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
                          Individual Total: <span className="font-semibold text-foreground tabular-nums">{individualTotal}</span>
                        </p>
                      </div>
                    )}
                  </div>
                </>
              );
            }

            const awayPoints = selectedMatch.awayPoints ?? 0;
            const homeWon = homePoints > awayPoints;
            const awayWon = awayPoints > homePoints;
            const awayStudentScores = matchScores.filter(s => {
              const student = students.find(st => st.id === s.studentId);
              return student?.schoolId === selectedMatch.awaySchoolId;
            });

            return (
              <>
                <DialogHeader>
                  <DialogTitle>
                    {homeSchool?.name} vs {awaySchool?.name}
                  </DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                  <div className="text-center py-4 bg-muted/30 rounded-lg">
                    <div className="flex items-center justify-center gap-6">
                      <div className="text-right">
                        <p className={`text-lg font-bold ${homeWon && selectedMatch.isComplete ? "text-primary" : ""}`}>
                          {homeSchool?.name ?? "Unknown"}
                        </p>
                        <p className="text-xs text-muted-foreground">HOME</p>
                      </div>
                      <div className="text-3xl font-bold tabular-nums">
                        {homePoints} - {awayPoints}
                      </div>
                      <div className="text-left">
                        <p className={`text-lg font-bold ${awayWon && selectedMatch.isComplete ? "text-primary" : ""}`}>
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
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="p-2 bg-muted/50 rounded-md">
                          <span className="text-muted-foreground">Game 1:</span>
                          <span className="ml-2 font-medium">{selectedMatch.homeBaker1 ?? 0}</span>
                        </div>
                        <div className="p-2 bg-muted/50 rounded-md">
                          <span className="text-muted-foreground">Game 2:</span>
                          <span className="ml-2 font-medium">{selectedMatch.homeBaker2 ?? 0}</span>
                        </div>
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
                                  <span className="font-bold">= {(score.game1 ?? 0) + (score.game2 ?? 0)}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>

                    <div className="space-y-3">
                      <h4 className="font-semibold text-sm">{awaySchool?.abbreviation ?? "AWAY"} - Baker Games</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="p-2 bg-muted/50 rounded-md">
                          <span className="text-muted-foreground">Game 1:</span>
                          <span className="ml-2 font-medium">{selectedMatch.awayBaker1 ?? 0}</span>
                        </div>
                        <div className="p-2 bg-muted/50 rounded-md">
                          <span className="text-muted-foreground">Game 2:</span>
                          <span className="ml-2 font-medium">{selectedMatch.awayBaker2 ?? 0}</span>
                        </div>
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
                                  <span className="font-bold">= {(score.game1 ?? 0) + (score.game2 ?? 0)}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
