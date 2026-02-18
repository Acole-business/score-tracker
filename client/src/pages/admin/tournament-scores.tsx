import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Trophy, Loader2, ChevronDown, ChevronRight, Save, Users } from "lucide-react";
import {
  type Match,
  type School,
  type Student,
  type StudentScore,
  type InsertMatch,
  type Tournament,
  TEAM_CATEGORIES,
  TOURNAMENT_TYPES,
} from "@shared/schema";

interface TeamScoreData {
  schoolId: string;
  matchId: string | null;
  baker1: number;
  baker2: number;
  baker3: number;
  baker4: number;
  totalPoints: number;
  studentScores: { studentId: string; game1: number; game2: number; game3: number }[];
  isComplete: number;
}

export default function TournamentScoresPage() {
  const { toast } = useToast();
  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("boys_varsity");
  const [teamData, setTeamData] = useState<Record<string, TeamScoreData>>({});
  const [expandedTeams, setExpandedTeams] = useState<Set<string>>(new Set());
  const [savingTeam, setSavingTeam] = useState<string | null>(null);

  const { data: tournaments = [], isLoading: tournamentsLoading } = useQuery<Tournament[]>({
    queryKey: ["/api/tournaments"],
  });

  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ["/api/schools"],
  });

  const { data: allStudents = [] } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: allMatches = [] } = useQuery<Match[]>({
    queryKey: ["/api/matches"],
  });

  const { data: allStudentScores = [] } = useQuery<StudentScore[]>({
    queryKey: ["/api/student-scores"],
  });

  const selectedTournament = tournaments.find(t => t.id === selectedTournamentId);

  const tournamentMatches = allMatches.filter(
    m => m.tournamentId === selectedTournamentId && m.category === selectedCategory
  );

  const categoryStudents = allStudents.filter(s => s.category === selectedCategory);

  const getSchoolName = (id: string) => schools.find(s => s.id === id)?.name ?? "Unknown";
  const getSchoolAbbr = (id: string) => schools.find(s => s.id === id)?.abbreviation ?? "???";

  useEffect(() => {
    if (!selectedTournamentId || !selectedCategory || schools.length === 0) {
      setTeamData({});
      return;
    }

    const newTeamData: Record<string, TeamScoreData> = {};

    schools.forEach(school => {
      const existingMatch = tournamentMatches.find(
        m => m.homeSchoolId === school.id && m.awaySchoolId === school.id
      );

      const matchStudentScores = existingMatch
        ? allStudentScores.filter(ss => ss.matchId === existingMatch.id)
        : [];

      const schoolStudents = categoryStudents.filter(s => s.schoolId === school.id);

      const studentScoreEntries = schoolStudents.map(student => {
        const existing = matchStudentScores.find(ss => ss.studentId === student.id);
        return {
          studentId: student.id,
          game1: existing?.game1 ?? 0,
          game2: existing?.game2 ?? 0,
          game3: existing?.game3 ?? 0,
        };
      });

      newTeamData[school.id] = {
        schoolId: school.id,
        matchId: existingMatch?.id ?? null,
        baker1: existingMatch?.homeBaker1 ?? 0,
        baker2: existingMatch?.homeBaker2 ?? 0,
        baker3: existingMatch?.homeBaker3 ?? 0,
        baker4: existingMatch?.homeBaker4 ?? 0,
        totalPoints: existingMatch?.homePoints ?? 0,
        studentScores: studentScoreEntries,
        isComplete: existingMatch?.isComplete ?? 0,
      };
    });

    setTeamData(newTeamData);
  }, [selectedTournamentId, selectedCategory, schools, allMatches, allStudentScores, allStudents]);

  const toggleTeam = (schoolId: string) => {
    setExpandedTeams(prev => {
      const next = new Set(prev);
      if (next.has(schoolId)) {
        next.delete(schoolId);
      } else {
        next.add(schoolId);
      }
      return next;
    });
  };

  const updateBaker = (schoolId: string, field: "baker1" | "baker2" | "baker3" | "baker4", value: number) => {
    setTeamData(prev => ({
      ...prev,
      [schoolId]: { ...prev[schoolId], [field]: value },
    }));
  };

  const updateTotalPoints = (schoolId: string, value: number) => {
    setTeamData(prev => ({
      ...prev,
      [schoolId]: { ...prev[schoolId], totalPoints: value },
    }));
  };

  const updateStudentScore = (schoolId: string, studentId: string, field: "game1" | "game2" | "game3", value: number) => {
    setTeamData(prev => ({
      ...prev,
      [schoolId]: {
        ...prev[schoolId],
        studentScores: prev[schoolId].studentScores.map(s =>
          s.studentId === studentId ? { ...s, [field]: value } : s
        ),
      },
    }));
  };

  const getStudentName = (id: string) => allStudents.find(s => s.id === id)?.name ?? "Unknown";

  const calculateTeamTotal = (data: TeamScoreData) => {
    const bakerTotal = data.baker1 + data.baker2 + data.baker3 + data.baker4;
    const individualTotal = data.studentScores.reduce(
      (sum, s) => sum + s.game1 + s.game2 + s.game3, 0
    );
    return bakerTotal + individualTotal;
  };

  const createMatchMutation = useMutation({
    mutationFn: async (data: InsertMatch) => {
      const res = await apiRequest("POST", "/api/matches", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/matches"] });
    },
  });

  const updateMatchMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertMatch> }) => {
      await apiRequest("PATCH", `/api/matches/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/matches"] });
    },
  });

  const saveStudentScoresMutation = useMutation({
    mutationFn: async ({ matchId, scores }: { matchId: string; scores: { studentId: string; game1: number; game2: number; game3: number }[] }) => {
      const scoresToSave = scores
        .filter(s => s.studentId)
        .map(s => ({
          studentId: s.studentId,
          game1: s.game1,
          game2: s.game2,
          game3: s.game3,
          total: s.game1 + s.game2 + s.game3,
        }));
      await apiRequest("POST", "/api/student-scores/batch", { matchId, scores: scoresToSave });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student-scores"] });
    },
  });

  const saveTeam = async (schoolId: string, showToast = true): Promise<boolean> => {
    const data = teamData[schoolId];
    if (!data) return false;

    setSavingTeam(schoolId);
    try {
      const bakerTotal = data.baker1 + data.baker2 + data.baker3 + data.baker4;
      const individualTotal = data.studentScores.reduce(
        (sum, s) => sum + s.game1 + s.game2 + s.game3, 0
      );

      const matchData: InsertMatch = {
        homeSchoolId: schoolId,
        awaySchoolId: schoolId,
        category: selectedCategory,
        matchDate: selectedTournament?.startDate ?? new Date().toISOString(),
        location: selectedTournament?.location ?? "",
        season: selectedTournament?.season ?? null,
        tournamentId: selectedTournamentId,
        homeBaker1: data.baker1,
        homeBaker2: data.baker2,
        homeBaker3: data.baker3,
        homeBaker4: data.baker4,
        awayBaker1: 0,
        awayBaker2: 0,
        awayBaker3: 0,
        awayBaker4: 0,
        homeIndividual1: 0,
        homeIndividual2: 0,
        awayIndividual1: 0,
        awayIndividual2: 0,
        homeTotal: bakerTotal + individualTotal,
        awayTotal: 0,
        homePoints: data.totalPoints,
        awayPoints: 0,
        isComplete: data.isComplete,
      };

      let matchId = data.matchId;

      if (!matchId) {
        const existingMatch = allMatches.find(
          m => m.tournamentId === selectedTournamentId &&
               m.homeSchoolId === schoolId &&
               m.awaySchoolId === schoolId &&
               m.category === selectedCategory
        );
        if (existingMatch) {
          matchId = existingMatch.id;
          setTeamData(prev => ({
            ...prev,
            [schoolId]: { ...prev[schoolId], matchId },
          }));
        }
      }

      if (matchId) {
        await updateMatchMutation.mutateAsync({ id: matchId, data: matchData });
      } else {
        const match = await createMatchMutation.mutateAsync(matchData);
        matchId = match.id;
        setTeamData(prev => ({
          ...prev,
          [schoolId]: { ...prev[schoolId], matchId },
        }));
      }

      if (matchId && data.studentScores.length > 0) {
        await saveStudentScoresMutation.mutateAsync({
          matchId,
          scores: data.studentScores,
        });
      }

      if (showToast) {
        toast({ title: `${getSchoolName(schoolId)} scores saved` });
      }
      return true;
    } catch {
      if (showToast) {
        toast({ title: `Failed to save ${getSchoolName(schoolId)} scores`, variant: "destructive" });
      }
      return false;
    } finally {
      setSavingTeam(null);
    }
  };

  const [isSavingAll, setIsSavingAll] = useState(false);

  const saveAllTeams = async () => {
    const teamsWithScores = Object.keys(teamData).filter(schoolId => {
      const data = teamData[schoolId];
      return data.baker1 > 0 || data.baker2 > 0 || data.baker3 > 0 || data.baker4 > 0 ||
        data.studentScores.some(s => s.game1 > 0 || s.game2 > 0 || s.game3 > 0) ||
        data.totalPoints > 0;
    });

    if (teamsWithScores.length === 0) {
      toast({ title: "No teams have scores to save" });
      return;
    }

    setIsSavingAll(true);
    let savedCount = 0;
    let failedCount = 0;

    for (const schoolId of teamsWithScores) {
      const success = await saveTeam(schoolId, false);
      if (success) savedCount++;
      else failedCount++;
    }

    setIsSavingAll(false);

    if (failedCount === 0) {
      toast({ title: `All ${savedCount} team scores saved successfully` });
    } else {
      toast({
        title: `Saved ${savedCount} teams, ${failedCount} failed`,
        variant: "destructive",
      });
    }
  };

  const getTypeLabel = (type: string) =>
    TOURNAMENT_TYPES.find(t => t.value === type)?.label ?? type;

  const hasScores = (data: TeamScoreData) =>
    data.baker1 > 0 || data.baker2 > 0 || data.baker3 > 0 || data.baker4 > 0 ||
    data.studentScores.some(s => s.game1 > 0 || s.game2 > 0 || s.game3 > 0) ||
    data.totalPoints > 0;

  if (tournamentsLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-tournament-scores-title">Tournament Scores</h1>
        <p className="text-muted-foreground">Enter scores for all teams in a tournament</p>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Tournament</Label>
              <Select value={selectedTournamentId} onValueChange={setSelectedTournamentId}>
                <SelectTrigger data-testid="select-tournament">
                  <SelectValue placeholder="Select a tournament" />
                </SelectTrigger>
                <SelectContent>
                  {tournaments.map(t => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name} ({getTypeLabel(t.type)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger data-testid="select-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TEAM_CATEGORIES.map(cat => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {!selectedTournamentId ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Trophy className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" />
            <p className="text-muted-foreground">Select a tournament above to begin entering scores.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <h2 className="text-lg font-semibold" data-testid="text-selected-tournament">
              {selectedTournament?.name} - {TEAM_CATEGORIES.find(c => c.value === selectedCategory)?.label}
            </h2>
            <Button onClick={saveAllTeams} disabled={isSavingAll} data-testid="button-save-all">
              {isSavingAll ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Save All Teams
            </Button>
          </div>

          <div className="space-y-3">
            {schools.map(school => {
              const data = teamData[school.id];
              if (!data) return null;
              const isExpanded = expandedTeams.has(school.id);
              const isSaving = savingTeam === school.id;
              const teamStudents = categoryStudents.filter(s => s.schoolId === school.id);
              const total = calculateTeamTotal(data);
              const scored = hasScores(data);

              return (
                <Card key={school.id} data-testid={`card-team-${school.id}`}>
                  <Collapsible open={isExpanded} onOpenChange={() => toggleTeam(school.id)}>
                    <CollapsibleTrigger asChild>
                      <CardHeader className="cursor-pointer p-4">
                        <div className="flex items-center justify-between gap-4 flex-wrap">
                          <div className="flex items-center gap-3">
                            {isExpanded ? (
                              <ChevronDown className="w-5 h-5 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="w-5 h-5 text-muted-foreground" />
                            )}
                            <CardTitle className="text-base">{school.name}</CardTitle>
                            <Badge variant="secondary">{school.abbreviation}</Badge>
                            {scored && <Badge variant="outline">Has Scores</Badge>}
                          </div>
                          <div className="flex items-center gap-4 flex-wrap">
                            <div className="text-sm text-muted-foreground">
                              Total Pins: <span className="font-semibold text-foreground tabular-nums">{total}</span>
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Points: <span className="font-semibold text-foreground tabular-nums">{data.totalPoints}</span>
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <CardContent className="px-4 pb-4 space-y-5">
                        <div className="space-y-3">
                          <h4 className="font-medium text-sm flex items-center gap-2">
                            <Trophy className="w-4 h-4" />
                            Baker Games
                          </h4>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {(["baker1", "baker2", "baker3", "baker4"] as const).map((field, i) => (
                              <div key={field} className="space-y-1">
                                <Label className="text-xs text-muted-foreground">Game {i + 1}</Label>
                                <Input
                                  type="number"
                                  min={0}
                                  max={300}
                                  value={data[field] || ""}
                                  onChange={e => updateBaker(school.id, field, parseInt(e.target.value) || 0)}
                                  data-testid={`input-baker-${i + 1}-${school.id}`}
                                  className="tabular-nums"
                                />
                              </div>
                            ))}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            Baker Total: <span className="font-semibold text-foreground tabular-nums">{data.baker1 + data.baker2 + data.baker3 + data.baker4}</span>
                          </div>
                        </div>

                        {teamStudents.length > 0 && (
                          <div className="space-y-3">
                            <h4 className="font-medium text-sm flex items-center gap-2">
                              <Users className="w-4 h-4" />
                              Individual Scores ({teamStudents.length} bowlers)
                            </h4>
                            <div className="border rounded-md overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="border-b bg-muted/50">
                                    <th className="text-left p-2 font-medium">Bowler</th>
                                    <th className="text-center p-2 font-medium">Game 1</th>
                                    <th className="text-center p-2 font-medium">Game 2</th>
                                    <th className="text-center p-2 font-medium">Game 3</th>
                                    <th className="text-center p-2 font-medium">Total</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {data.studentScores.map(score => {
                                    const studentTotal = score.game1 + score.game2 + score.game3;
                                    return (
                                      <tr key={score.studentId} className="border-b last:border-0">
                                        <td className="p-2 font-medium">{getStudentName(score.studentId)}</td>
                                        <td className="p-2">
                                          <Input
                                            type="number"
                                            min={0}
                                            max={300}
                                            value={score.game1 || ""}
                                            onChange={e => updateStudentScore(school.id, score.studentId, "game1", parseInt(e.target.value) || 0)}
                                            data-testid={`input-game1-${score.studentId}`}
                                            className="w-20 mx-auto tabular-nums"
                                          />
                                        </td>
                                        <td className="p-2">
                                          <Input
                                            type="number"
                                            min={0}
                                            max={300}
                                            value={score.game2 || ""}
                                            onChange={e => updateStudentScore(school.id, score.studentId, "game2", parseInt(e.target.value) || 0)}
                                            data-testid={`input-game2-${score.studentId}`}
                                            className="w-20 mx-auto tabular-nums"
                                          />
                                        </td>
                                        <td className="p-2">
                                          <Input
                                            type="number"
                                            min={0}
                                            max={300}
                                            value={score.game3 || ""}
                                            onChange={e => updateStudentScore(school.id, score.studentId, "game3", parseInt(e.target.value) || 0)}
                                            data-testid={`input-game3-${score.studentId}`}
                                            className="w-20 mx-auto tabular-nums"
                                          />
                                        </td>
                                        <td className="p-2 text-center font-semibold tabular-nums">{studentTotal}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                                <tfoot>
                                  <tr className="bg-muted/50">
                                    <td className="p-2 font-semibold">Individual Total</td>
                                    <td className="p-2 text-center font-semibold tabular-nums">
                                      {data.studentScores.reduce((sum, s) => sum + s.game1, 0)}
                                    </td>
                                    <td className="p-2 text-center font-semibold tabular-nums">
                                      {data.studentScores.reduce((sum, s) => sum + s.game2, 0)}
                                    </td>
                                    <td className="p-2 text-center font-semibold tabular-nums">
                                      {data.studentScores.reduce((sum, s) => sum + s.game3, 0)}
                                    </td>
                                    <td className="p-2 text-center font-semibold tabular-nums">
                                      {data.studentScores.reduce((sum, s) => sum + s.game1 + s.game2 + s.game3, 0)}
                                    </td>
                                  </tr>
                                </tfoot>
                              </table>
                            </div>
                          </div>
                        )}

                        <div className="flex items-end justify-between gap-4 flex-wrap border-t pt-4">
                          <div className="space-y-1">
                            <Label className="text-sm font-medium">Total Points Earned</Label>
                            <Input
                              type="number"
                              min={0}
                              value={data.totalPoints || ""}
                              onChange={e => updateTotalPoints(school.id, parseInt(e.target.value) || 0)}
                              data-testid={`input-total-points-${school.id}`}
                              className="w-32 tabular-nums"
                            />
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-sm text-muted-foreground">
                              Grand Total: <span className="font-bold text-foreground tabular-nums text-lg">{total}</span> pins
                            </div>
                            <Button
                              onClick={() => saveTeam(school.id)}
                              disabled={isSaving}
                              data-testid={`button-save-${school.id}`}
                            >
                              {isSaving ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              ) : (
                                <Save className="w-4 h-4 mr-2" />
                              )}
                              Save
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Collapsible>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
