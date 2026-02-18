import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Plus, Pencil, Trash2, Trophy, Loader2, Calendar, Users, Medal } from "lucide-react";
import { type Match, type School, type Student, type StudentScore, type InsertMatch, type Tournament, TEAM_CATEGORIES, getCurrentSeason, getSeasonOptions } from "@shared/schema";
import { format } from "date-fns";

const defaultMatch: Omit<InsertMatch, "homeSchoolId" | "awaySchoolId" | "category" | "matchDate"> = {
  location: "",
  season: getCurrentSeason(),
  tournamentId: null,
  homeBaker1: 0,
  homeBaker2: 0,
  homeBaker3: 0,
  homeBaker4: 0,
  awayBaker1: 0,
  awayBaker2: 0,
  awayBaker3: 0,
  awayBaker4: 0,
  homeIndividual1: 0,
  homeIndividual2: 0,
  awayIndividual1: 0,
  awayIndividual2: 0,
  homeTotal: 0,
  awayTotal: 0,
  homePoints: 0,
  awayPoints: 0,
  isComplete: 0,
};

interface StudentScoreEntry {
  studentId: string;
  game1: number;
  game2: number;
  game3: number;
}

interface MatchPointChecks {
  bakerGame1: "home" | "away" | null;
  bakerGame2: "home" | "away" | null;
  bakerGame3: "home" | "away" | null;
  bakerGame4: "home" | "away" | null;
}

interface ManualPoints {
  homeStudentPoints: number;
  awayStudentPoints: number;
  homeMatchTotalPoints: number;
  awayMatchTotalPoints: number;
}

export default function ScoresPage() {
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [deletingMatch, setDeletingMatch] = useState<Match | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [studentScoreEntries, setStudentScoreEntries] = useState<StudentScoreEntry[]>([]);
  const [matchPointChecks, setMatchPointChecks] = useState<MatchPointChecks>({
    bakerGame1: null,
    bakerGame2: null,
    bakerGame3: null,
    bakerGame4: null,
  });
  const [manualPoints, setManualPoints] = useState<ManualPoints>({
    homeStudentPoints: 0,
    awayStudentPoints: 0,
    homeMatchTotalPoints: 0,
    awayMatchTotalPoints: 0,
  });
  const [formData, setFormData] = useState<InsertMatch>({
    homeSchoolId: "",
    awaySchoolId: "",
    category: "boys_varsity",
    matchDate: format(new Date(), "yyyy-MM-dd"),
    ...defaultMatch,
  });

  const isTournamentMatch = !!formData.tournamentId && formData.tournamentId !== "none";

  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ["/api/schools"],
  });

  const { data: matches = [], isLoading } = useQuery<Match[]>({
    queryKey: ["/api/matches"],
  });

  const { data: allStudents = [] } = useQuery<Student[]>({
    queryKey: ["/api/students"],
  });

  const { data: allStudentScores = [] } = useQuery<StudentScore[]>({
    queryKey: ["/api/student-scores"],
  });

  const { data: tournaments = [] } = useQuery<Tournament[]>({
    queryKey: ["/api/tournaments"],
  });

  const saveStudentScoresMutation = useMutation({
    mutationFn: async ({ matchId, scores }: { matchId: string; scores: StudentScoreEntry[] }) => {
      const scoresToSave = scores
        .filter(s => s.studentId)
        .map(s => ({
          studentId: s.studentId,
          game1: s.game1,
          game2: s.game2,
          game3: s.game3,
          total: s.game1 + s.game2 + s.game3,
        }));
      await apiRequest("POST", "/api/student-scores/batch", {
        matchId,
        scores: scoresToSave,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/student-scores"] });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertMatch) => {
      const res = await apiRequest("POST", "/api/matches", data);
      return res.json();
    },
    onSuccess: async (match: Match) => {
      if (studentScoreEntries.length > 0) {
        await saveStudentScoresMutation.mutateAsync({ matchId: match.id, scores: studentScoreEntries });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/matches"] });
      setIsAddOpen(false);
      resetForm();
      toast({ title: "Match added successfully" });
    },
    onError: () => {
      toast({ title: "Failed to add match", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertMatch> }) => {
      await apiRequest("PATCH", `/api/matches/${id}`, data);
      return id;
    },
    onSuccess: async (matchId: string) => {
      if (studentScoreEntries.length > 0) {
        await saveStudentScoresMutation.mutateAsync({ matchId, scores: studentScoreEntries });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/matches"] });
      setEditingMatch(null);
      resetForm();
      toast({ title: "Match updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update match", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/matches/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/matches"] });
      setDeletingMatch(null);
      toast({ title: "Match deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete match", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      homeSchoolId: "",
      awaySchoolId: "",
      category: "boys_varsity",
      matchDate: format(new Date(), "yyyy-MM-dd"),
      ...defaultMatch,
    });
    setStudentScoreEntries([]);
    setMatchPointChecks({
      bakerGame1: null,
      bakerGame2: null,
      bakerGame3: null,
      bakerGame4: null,
    });
    setManualPoints({
      homeStudentPoints: 0,
      awayStudentPoints: 0,
      homeMatchTotalPoints: 0,
      awayMatchTotalPoints: 0,
    });
  };

  const prevMatchContextRef = useRef({ homeSchoolId: "", awaySchoolId: "", category: "" });
  
  useEffect(() => {
    const prev = prevMatchContextRef.current;
    const changed = 
      prev.homeSchoolId !== formData.homeSchoolId || 
      prev.awaySchoolId !== formData.awaySchoolId || 
      prev.category !== formData.category;
    
    if (changed && formData.homeSchoolId && formData.awaySchoolId && !editingMatch) {
      initializeStudentScores();
    }
    
    prevMatchContextRef.current = {
      homeSchoolId: formData.homeSchoolId,
      awaySchoolId: formData.awaySchoolId,
      category: formData.category,
    };
  }, [formData.homeSchoolId, formData.awaySchoolId, formData.category, allStudents]);

  const getMatchStudents = () => {
    const homeStudents = allStudents.filter(
      s => s.schoolId === formData.homeSchoolId && s.category === formData.category
    );
    const awayStudents = allStudents.filter(
      s => s.schoolId === formData.awaySchoolId && s.category === formData.category
    );
    return [...homeStudents, ...awayStudents];
  };

  const initializeStudentScores = (matchId?: string) => {
    const matchStudents = getMatchStudents();
    if (matchId) {
      const existingScores = allStudentScores.filter(s => s.matchId === matchId);
      const entries = matchStudents.map(student => {
        const existing = existingScores.find(s => s.studentId === student.id);
        return {
          studentId: student.id,
          game1: existing?.game1 ?? 0,
          game2: existing?.game2 ?? 0,
          game3: existing?.game3 ?? 0,
        };
      });
      setStudentScoreEntries(entries);
    } else {
      setStudentScoreEntries(matchStudents.map(s => ({ studentId: s.id, game1: 0, game2: 0, game3: 0 })));
    }
  };

  const calculateTotals = (data: typeof formData) => {
    const homeBaker = (data.homeBaker1 ?? 0) + (data.homeBaker2 ?? 0) + (data.homeBaker3 ?? 0) + (data.homeBaker4 ?? 0);
    const awayBaker = (data.awayBaker1 ?? 0) + (data.awayBaker2 ?? 0) + (data.awayBaker3 ?? 0) + (data.awayBaker4 ?? 0);
    
    const homeStudentIds = new Set(getHomeStudents().map(s => s.id));
    const awayStudentIds = new Set(getAwayStudents().map(s => s.id));
    
    const homeIndividual = studentScoreEntries
      .filter(e => homeStudentIds.has(e.studentId))
      .reduce((sum, e) => sum + (e.game1 || 0) + (e.game2 || 0) + (e.game3 || 0), 0);
    
    const awayIndividual = studentScoreEntries
      .filter(e => awayStudentIds.has(e.studentId))
      .reduce((sum, e) => sum + (e.game1 || 0) + (e.game2 || 0) + (e.game3 || 0), 0);
    
    const homeTotal = homeBaker + homeIndividual;
    const awayTotal = awayBaker + awayIndividual;
    
    return { homeTotal, awayTotal, homeBaker, awayBaker, homeIndividual, awayIndividual };
  };

  const calculateMatchPoints = (data: typeof formData) => {
    const homeStudentIds = new Set(getHomeStudents().map(s => s.id));
    const awayStudentIds = new Set(getAwayStudents().map(s => s.id));
    
    const homeIndG1 = studentScoreEntries
      .filter(e => homeStudentIds.has(e.studentId))
      .reduce((sum, e) => sum + (e.game1 || 0), 0);
    const awayIndG1 = studentScoreEntries
      .filter(e => awayStudentIds.has(e.studentId))
      .reduce((sum, e) => sum + (e.game1 || 0), 0);
    
    const homeIndG2 = studentScoreEntries
      .filter(e => homeStudentIds.has(e.studentId))
      .reduce((sum, e) => sum + (e.game2 || 0), 0);
    const awayIndG2 = studentScoreEntries
      .filter(e => awayStudentIds.has(e.studentId))
      .reduce((sum, e) => sum + (e.game2 || 0), 0);
    
    const homeIndG3 = studentScoreEntries
      .filter(e => homeStudentIds.has(e.studentId))
      .reduce((sum, e) => sum + (e.game3 || 0), 0);
    const awayIndG3 = studentScoreEntries
      .filter(e => awayStudentIds.has(e.studentId))
      .reduce((sum, e) => sum + (e.game3 || 0), 0);

    const homeBaker1 = data.homeBaker1 ?? 0;
    const awayBaker1 = data.awayBaker1 ?? 0;
    const homeBaker2 = data.homeBaker2 ?? 0;
    const awayBaker2 = data.awayBaker2 ?? 0;
    const homeBaker3 = data.homeBaker3 ?? 0;
    const awayBaker3 = data.awayBaker3 ?? 0;
    const homeBaker4 = data.homeBaker4 ?? 0;
    const awayBaker4 = data.awayBaker4 ?? 0;
    
    const homeBakerTotal = homeBaker1 + homeBaker2 + homeBaker3 + homeBaker4;
    const awayBakerTotal = awayBaker1 + awayBaker2 + awayBaker3 + awayBaker4;
    const homeIndTotal = homeIndG1 + homeIndG2 + homeIndG3;
    const awayIndTotal = awayIndG1 + awayIndG2 + awayIndG3;
    const homeTotal = homeBakerTotal + homeIndTotal;
    const awayTotal = awayBakerTotal + awayIndTotal;

    const points = [
      { label: "Baker Game 1", home: homeBaker1, away: awayBaker1 },
      { label: "Baker Game 2", home: homeBaker2, away: awayBaker2 },
      ...(isTournamentMatch ? [
        { label: "Baker Game 3", home: homeBaker3, away: awayBaker3 },
        { label: "Baker Game 4", home: homeBaker4, away: awayBaker4 },
      ] : []),
      { label: "Baker Total", home: homeBakerTotal, away: awayBakerTotal },
      { label: "Individual Game 1", home: homeIndG1, away: awayIndG1 },
      { label: "Individual Game 2", home: homeIndG2, away: awayIndG2 },
      ...(isTournamentMatch ? [
        { label: "Individual Game 3", home: homeIndG3, away: awayIndG3 },
      ] : []),
      { label: "Individual Total", home: homeIndTotal, away: awayIndTotal },
      { label: "Match Total", home: homeTotal, away: awayTotal },
    ];

    let homePoints = 0;
    let awayPoints = 0;
    points.forEach(p => {
      if (p.home > p.away) homePoints++;
      else if (p.away > p.home) awayPoints++;
    });

    return { points, homePoints, awayPoints };
  };

  const getHomeStudents = () => {
    return allStudents.filter(
      s => s.schoolId === formData.homeSchoolId && s.category === formData.category
    );
  };

  const getAwayStudents = () => {
    return allStudents.filter(
      s => s.schoolId === formData.awaySchoolId && s.category === formData.category
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const totals = calculateTotals(formData);
    
    const bakerHomePoints = (matchPointChecks.bakerGame1 === "home" ? 1 : 0) + (matchPointChecks.bakerGame2 === "home" ? 1 : 0) + (matchPointChecks.bakerGame3 === "home" ? 1 : 0) + (matchPointChecks.bakerGame4 === "home" ? 1 : 0);
    const bakerAwayPoints = (matchPointChecks.bakerGame1 === "away" ? 1 : 0) + (matchPointChecks.bakerGame2 === "away" ? 1 : 0) + (matchPointChecks.bakerGame3 === "away" ? 1 : 0) + (matchPointChecks.bakerGame4 === "away" ? 1 : 0);
    const totalHomePoints = bakerHomePoints + manualPoints.homeStudentPoints + manualPoints.homeMatchTotalPoints;
    const totalAwayPoints = bakerAwayPoints + manualPoints.awayStudentPoints + manualPoints.awayMatchTotalPoints;
    
    const dataWithTotals = { 
      ...formData, 
      ...totals,
      tournamentId: formData.tournamentId === "none" ? null : formData.tournamentId,
      homePoints: totalHomePoints,
      awayPoints: totalAwayPoints,
    };
    
    if (editingMatch) {
      updateMutation.mutate({ id: editingMatch.id, data: dataWithTotals });
    } else {
      createMutation.mutate(dataWithTotals);
    }
  };

  const openEdit = (match: Match) => {
    const newFormData = {
      homeSchoolId: match.homeSchoolId,
      awaySchoolId: match.awaySchoolId,
      category: match.category,
      matchDate: match.matchDate,
      location: match.location ?? "",
      tournamentId: match.tournamentId ?? null,
      season: match.season ?? getCurrentSeason(),
      homeBaker1: match.homeBaker1 ?? 0,
      homeBaker2: match.homeBaker2 ?? 0,
      homeBaker3: match.homeBaker3 ?? 0,
      homeBaker4: match.homeBaker4 ?? 0,
      awayBaker1: match.awayBaker1 ?? 0,
      awayBaker2: match.awayBaker2 ?? 0,
      awayBaker3: match.awayBaker3 ?? 0,
      awayBaker4: match.awayBaker4 ?? 0,
      homeIndividual1: match.homeIndividual1 ?? 0,
      homeIndividual2: match.homeIndividual2 ?? 0,
      awayIndividual1: match.awayIndividual1 ?? 0,
      awayIndividual2: match.awayIndividual2 ?? 0,
      homeTotal: match.homeTotal ?? 0,
      awayTotal: match.awayTotal ?? 0,
      isComplete: match.isComplete ?? 0,
    };
    setFormData(newFormData);
    
    const homeStudents = allStudents.filter(
      s => s.schoolId === match.homeSchoolId && s.category === match.category
    );
    const awayStudents = allStudents.filter(
      s => s.schoolId === match.awaySchoolId && s.category === match.category
    );
    const matchStudents = [...homeStudents, ...awayStudents];
    const existingScores = allStudentScores.filter(s => s.matchId === match.id);
    const entries = matchStudents.map(student => {
      const existing = existingScores.find(s => s.studentId === student.id);
      return {
        studentId: student.id,
        game1: existing?.game1 ?? 0,
        game2: existing?.game2 ?? 0,
        game3: existing?.game3 ?? 0,
      };
    });
    setStudentScoreEntries(entries);
    setEditingMatch(match);
  };

  const updateStudentScore = (studentId: string, field: 'game1' | 'game2' | 'game3', value: number) => {
    setStudentScoreEntries(prev => 
      prev.map(entry => 
        entry.studentId === studentId ? { ...entry, [field]: value } : entry
      )
    );
  };

  const getStudentName = (studentId: string) => {
    return allStudents.find(s => s.id === studentId)?.name ?? "Unknown";
  };

  const getStudentSchool = (studentId: string) => {
    const student = allStudents.find(s => s.id === studentId);
    return schools.find(s => s.id === student?.schoolId)?.abbreviation ?? "";
  };

  const getSchoolName = (id: string) => schools.find((s) => s.id === id)?.name ?? "Unknown";
  const getCategoryLabel = (value: string) => TEAM_CATEGORIES.find((c) => c.value === value)?.label ?? value;

  const getMatchIndividualTotals = (match: Match) => {
    const matchScores = allStudentScores.filter(s => s.matchId === match.id);
    const homeStudentIds = new Set(
      allStudents.filter(s => s.schoolId === match.homeSchoolId && s.category === match.category).map(s => s.id)
    );
    const awayStudentIds = new Set(
      allStudents.filter(s => s.schoolId === match.awaySchoolId && s.category === match.category).map(s => s.id)
    );
    
    const homeIndividual = matchScores
      .filter(s => homeStudentIds.has(s.studentId))
      .reduce((sum, s) => sum + (s.game1 || 0) + (s.game2 || 0) + (s.game3 || 0), 0);
    
    const awayIndividual = matchScores
      .filter(s => awayStudentIds.has(s.studentId))
      .reduce((sum, s) => sum + (s.game1 || 0) + (s.game2 || 0) + (s.game3 || 0), 0);
    
    return { homeIndividual, awayIndividual };
  };

  const filteredMatches = selectedCategory === "all" 
    ? matches 
    : matches.filter((m) => m.category === selectedCategory);

  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const totals = calculateTotals(formData);


  const matchFormContent = (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Home School</Label>
          <Select
            value={formData.homeSchoolId}
            onValueChange={(v) => setFormData((p) => ({ ...p, homeSchoolId: v }))}
          >
            <SelectTrigger data-testid="select-home-school">
              <SelectValue placeholder="Select home school" />
            </SelectTrigger>
            <SelectContent>
              {schools.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Away School</Label>
          <Select
            value={formData.awaySchoolId}
            onValueChange={(v) => setFormData((p) => ({ ...p, awaySchoolId: v }))}
          >
            <SelectTrigger data-testid="select-away-school">
              <SelectValue placeholder="Select away school" />
            </SelectTrigger>
            <SelectContent>
              {schools.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Category</Label>
          <Select
            value={formData.category}
            onValueChange={(v) => setFormData((p) => ({ ...p, category: v }))}
          >
            <SelectTrigger data-testid="select-category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TEAM_CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Match Date</Label>
          <Input
            type="date"
            value={formData.matchDate}
            onChange={(e) => setFormData((p) => ({ ...p, matchDate: e.target.value }))}
            data-testid="input-match-date"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Location (Optional)</Label>
        <Input
          placeholder="Bowling alley name"
          value={formData.location ?? ""}
          onChange={(e) => setFormData((p) => ({ ...p, location: e.target.value }))}
          data-testid="input-location"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Season</Label>
          <Select
            value={formData.season ?? getCurrentSeason()}
            onValueChange={(v) => setFormData((p) => ({ ...p, season: v }))}
          >
            <SelectTrigger data-testid="select-season">
              <SelectValue placeholder="Select season" />
            </SelectTrigger>
            <SelectContent>
              {getSeasonOptions().map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Tournament (Optional)</Label>
          <Select
            value={formData.tournamentId ?? "none"}
            onValueChange={(v) => setFormData((p) => ({ ...p, tournamentId: v === "none" ? null : v }))}
          >
            <SelectTrigger data-testid="select-tournament">
              <SelectValue placeholder="None (Regular Season)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None (Regular Season)</SelectItem>
              {tournaments.map((t) => (
                <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="border rounded-md p-4 space-y-4">
        <h4 className="font-medium flex items-center gap-2">
          <Trophy className="w-4 h-4" />
          Baker Games ({isTournamentMatch ? "4" : "2"} Games)
        </h4>
        <div className="space-y-3">
          <div className="grid grid-cols-[1fr_auto_1fr_auto] gap-2 items-center text-center">
            <div className="text-sm font-medium">{formData.homeSchoolId ? getSchoolName(formData.homeSchoolId) : "Home"}</div>
            <div></div>
            <div className="text-sm font-medium">{formData.awaySchoolId ? getSchoolName(formData.awaySchoolId) : "Away"}</div>
            <div className="text-xs text-muted-foreground">Point</div>
          </div>
          
          <div className="grid grid-cols-[1fr_auto_1fr_auto] gap-2 items-center">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Game 1</Label>
              <Input
                type="number"
                min="0"
                max="300"
                step="1"
                value={formData.homeBaker1 || ""}
                onChange={(e) => setFormData((p) => ({ ...p, homeBaker1: parseInt(e.target.value) || 0 }))}
                className="text-center font-mono text-lg"
                data-testid="input-homeBaker1"
              />
            </div>
            <div className="text-muted-foreground self-end pb-2">vs</div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Game 1</Label>
              <Input
                type="number"
                min="0"
                max="300"
                step="1"
                value={formData.awayBaker1 || ""}
                onChange={(e) => setFormData((p) => ({ ...p, awayBaker1: parseInt(e.target.value) || 0 }))}
                className="text-center font-mono text-lg"
                data-testid="input-awayBaker1"
              />
            </div>
            <div className="flex flex-col gap-1 self-end pb-2">
              <div className="flex items-center gap-1">
                <Checkbox
                  id="bakerGame1-home"
                  checked={matchPointChecks.bakerGame1 === "home"}
                  onCheckedChange={() => setMatchPointChecks(p => ({ ...p, bakerGame1: p.bakerGame1 === "home" ? null : "home" }))}
                  data-testid="checkbox-bakerGame1-home"
                />
                <Label htmlFor="bakerGame1-home" className="text-xs cursor-pointer">H</Label>
              </div>
              <div className="flex items-center gap-1">
                <Checkbox
                  id="bakerGame1-away"
                  checked={matchPointChecks.bakerGame1 === "away"}
                  onCheckedChange={() => setMatchPointChecks(p => ({ ...p, bakerGame1: p.bakerGame1 === "away" ? null : "away" }))}
                  data-testid="checkbox-bakerGame1-away"
                />
                <Label htmlFor="bakerGame1-away" className="text-xs cursor-pointer">A</Label>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr_auto] gap-2 items-center">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Game 2</Label>
              <Input
                type="number"
                min="0"
                max="300"
                step="1"
                value={formData.homeBaker2 || ""}
                onChange={(e) => setFormData((p) => ({ ...p, homeBaker2: parseInt(e.target.value) || 0 }))}
                className="text-center font-mono text-lg"
                data-testid="input-homeBaker2"
              />
            </div>
            <div className="text-muted-foreground self-end pb-2">vs</div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Game 2</Label>
              <Input
                type="number"
                min="0"
                max="300"
                step="1"
                value={formData.awayBaker2 || ""}
                onChange={(e) => setFormData((p) => ({ ...p, awayBaker2: parseInt(e.target.value) || 0 }))}
                className="text-center font-mono text-lg"
                data-testid="input-awayBaker2"
              />
            </div>
            <div className="flex flex-col gap-1 self-end pb-2">
              <div className="flex items-center gap-1">
                <Checkbox
                  id="bakerGame2-home"
                  checked={matchPointChecks.bakerGame2 === "home"}
                  onCheckedChange={() => setMatchPointChecks(p => ({ ...p, bakerGame2: p.bakerGame2 === "home" ? null : "home" }))}
                  data-testid="checkbox-bakerGame2-home"
                />
                <Label htmlFor="bakerGame2-home" className="text-xs cursor-pointer">H</Label>
              </div>
              <div className="flex items-center gap-1">
                <Checkbox
                  id="bakerGame2-away"
                  checked={matchPointChecks.bakerGame2 === "away"}
                  onCheckedChange={() => setMatchPointChecks(p => ({ ...p, bakerGame2: p.bakerGame2 === "away" ? null : "away" }))}
                  data-testid="checkbox-bakerGame2-away"
                />
                <Label htmlFor="bakerGame2-away" className="text-xs cursor-pointer">A</Label>
              </div>
            </div>
          </div>

          {isTournamentMatch && (
            <>
              <div className="grid grid-cols-[1fr_auto_1fr_auto] gap-2 items-center">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Game 3</Label>
                  <Input
                    type="number"
                    min="0"
                    max="300"
                    step="1"
                    value={formData.homeBaker3 || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, homeBaker3: parseInt(e.target.value) || 0 }))}
                    className="text-center font-mono text-lg"
                    data-testid="input-homeBaker3"
                  />
                </div>
                <div className="text-muted-foreground self-end pb-2">vs</div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Game 3</Label>
                  <Input
                    type="number"
                    min="0"
                    max="300"
                    step="1"
                    value={formData.awayBaker3 || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, awayBaker3: parseInt(e.target.value) || 0 }))}
                    className="text-center font-mono text-lg"
                    data-testid="input-awayBaker3"
                  />
                </div>
                <div className="flex flex-col gap-1 self-end pb-2">
                  <div className="flex items-center gap-1">
                    <Checkbox
                      id="bakerGame3-home"
                      checked={matchPointChecks.bakerGame3 === "home"}
                      onCheckedChange={() => setMatchPointChecks(p => ({ ...p, bakerGame3: p.bakerGame3 === "home" ? null : "home" }))}
                      data-testid="checkbox-bakerGame3-home"
                    />
                    <Label htmlFor="bakerGame3-home" className="text-xs cursor-pointer">H</Label>
                  </div>
                  <div className="flex items-center gap-1">
                    <Checkbox
                      id="bakerGame3-away"
                      checked={matchPointChecks.bakerGame3 === "away"}
                      onCheckedChange={() => setMatchPointChecks(p => ({ ...p, bakerGame3: p.bakerGame3 === "away" ? null : "away" }))}
                      data-testid="checkbox-bakerGame3-away"
                    />
                    <Label htmlFor="bakerGame3-away" className="text-xs cursor-pointer">A</Label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr_auto] gap-2 items-center">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Game 4</Label>
                  <Input
                    type="number"
                    min="0"
                    max="300"
                    step="1"
                    value={formData.homeBaker4 || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, homeBaker4: parseInt(e.target.value) || 0 }))}
                    className="text-center font-mono text-lg"
                    data-testid="input-homeBaker4"
                  />
                </div>
                <div className="text-muted-foreground self-end pb-2">vs</div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Game 4</Label>
                  <Input
                    type="number"
                    min="0"
                    max="300"
                    step="1"
                    value={formData.awayBaker4 || ""}
                    onChange={(e) => setFormData((p) => ({ ...p, awayBaker4: parseInt(e.target.value) || 0 }))}
                    className="text-center font-mono text-lg"
                    data-testid="input-awayBaker4"
                  />
                </div>
                <div className="flex flex-col gap-1 self-end pb-2">
                  <div className="flex items-center gap-1">
                    <Checkbox
                      id="bakerGame4-home"
                      checked={matchPointChecks.bakerGame4 === "home"}
                      onCheckedChange={() => setMatchPointChecks(p => ({ ...p, bakerGame4: p.bakerGame4 === "home" ? null : "home" }))}
                      data-testid="checkbox-bakerGame4-home"
                    />
                    <Label htmlFor="bakerGame4-home" className="text-xs cursor-pointer">H</Label>
                  </div>
                  <div className="flex items-center gap-1">
                    <Checkbox
                      id="bakerGame4-away"
                      checked={matchPointChecks.bakerGame4 === "away"}
                      onCheckedChange={() => setMatchPointChecks(p => ({ ...p, bakerGame4: p.bakerGame4 === "away" ? null : "away" }))}
                      data-testid="checkbox-bakerGame4-away"
                    />
                    <Label htmlFor="bakerGame4-away" className="text-xs cursor-pointer">A</Label>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center bg-muted/50 p-2 rounded-md">
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Baker Total</p>
              <p className="text-xl font-bold">{(formData.homeBaker1 || 0) + (formData.homeBaker2 || 0) + (isTournamentMatch ? (formData.homeBaker3 || 0) + (formData.homeBaker4 || 0) : 0)}</p>
            </div>
            <div className="text-muted-foreground">vs</div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Baker Total</p>
              <p className="text-xl font-bold">{(formData.awayBaker1 || 0) + (formData.awayBaker2 || 0) + (isTournamentMatch ? (formData.awayBaker3 || 0) + (formData.awayBaker4 || 0) : 0)}</p>
            </div>
          </div>
        </div>
      </div>

      {formData.homeSchoolId && formData.awaySchoolId && (() => {
        const homeStudents = getHomeStudents();
        const awayStudents = getAwayStudents();
        const homeStudentIds = new Set(homeStudents.map(s => s.id));
        const awayStudentIds = new Set(awayStudents.map(s => s.id));
        const homeIndTotal = studentScoreEntries.filter(e => homeStudentIds.has(e.studentId)).reduce((sum, e) => sum + (e.game1 || 0) + (e.game2 || 0) + (e.game3 || 0), 0);
        const awayIndTotal = studentScoreEntries.filter(e => awayStudentIds.has(e.studentId)).reduce((sum, e) => sum + (e.game1 || 0) + (e.game2 || 0) + (e.game3 || 0), 0);
        
        return (
        <div className="border rounded-md p-4 space-y-4">
          <h4 className="font-medium flex items-center gap-2">
            <Users className="w-4 h-4" />
            Student Scores
          </h4>
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="bg-muted/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  {getSchoolName(formData.homeSchoolId)} Students
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {homeStudents.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-2">
                    No students found. Add students in the Students page.
                  </p>
                ) : (
                  homeStudents.map((student) => {
                    const entry = studentScoreEntries.find(e => e.studentId === student.id) || { studentId: student.id, game1: 0, game2: 0, game3: 0 };
                    return (
                      <div key={student.id} className="flex items-center gap-2 flex-wrap">
                        <div className="flex-1 min-w-[100px]">
                          <p className="font-medium text-sm">{student.name}</p>
                          {student.grade && <p className="text-xs text-muted-foreground">Grade {student.grade}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            min="0"
                            max="300"
                            step="1"
                            value={entry.game1 || ""}
                            onChange={(e) => updateStudentScore(student.id, 'game1', parseInt(e.target.value) || 0)}
                            className="w-16 text-center text-sm"
                            placeholder="G1"
                            data-testid={`input-student-game1-${student.id}`}
                          />
                          <Input
                            type="number"
                            min="0"
                            max="300"
                            step="1"
                            value={entry.game2 || ""}
                            onChange={(e) => updateStudentScore(student.id, 'game2', parseInt(e.target.value) || 0)}
                            className="w-16 text-center text-sm"
                            placeholder="G2"
                            data-testid={`input-student-game2-${student.id}`}
                          />
                          {isTournamentMatch && (
                            <Input
                              type="number"
                              min="0"
                              max="300"
                              step="1"
                              value={entry.game3 || ""}
                              onChange={(e) => updateStudentScore(student.id, 'game3', parseInt(e.target.value) || 0)}
                              className="w-16 text-center text-sm"
                              placeholder="G3"
                              data-testid={`input-student-game3-${student.id}`}
                            />
                          )}
                          <div className="w-14 h-9 flex items-center justify-center bg-muted rounded-md text-sm font-medium">
                            {entry.game1 + entry.game2 + (isTournamentMatch ? entry.game3 : 0)}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  {getSchoolName(formData.awaySchoolId)} Students
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {awayStudents.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-2">
                    No students found. Add students in the Students page.
                  </p>
                ) : (
                  awayStudents.map((student) => {
                    const entry = studentScoreEntries.find(e => e.studentId === student.id) || { studentId: student.id, game1: 0, game2: 0, game3: 0 };
                    return (
                      <div key={student.id} className="flex items-center gap-2 flex-wrap">
                        <div className="flex-1 min-w-[100px]">
                          <p className="font-medium text-sm">{student.name}</p>
                          {student.grade && <p className="text-xs text-muted-foreground">Grade {student.grade}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            min="0"
                            max="300"
                            step="1"
                            value={entry.game1 || ""}
                            onChange={(e) => updateStudentScore(student.id, 'game1', parseInt(e.target.value) || 0)}
                            className="w-16 text-center text-sm"
                            placeholder="G1"
                            data-testid={`input-student-game1-${student.id}`}
                          />
                          <Input
                            type="number"
                            min="0"
                            max="300"
                            step="1"
                            value={entry.game2 || ""}
                            onChange={(e) => updateStudentScore(student.id, 'game2', parseInt(e.target.value) || 0)}
                            className="w-16 text-center text-sm"
                            placeholder="G2"
                            data-testid={`input-student-game2-${student.id}`}
                          />
                          {isTournamentMatch && (
                            <Input
                              type="number"
                              min="0"
                              max="300"
                              step="1"
                              value={entry.game3 || ""}
                              onChange={(e) => updateStudentScore(student.id, 'game3', parseInt(e.target.value) || 0)}
                              className="w-16 text-center text-sm"
                              placeholder="G3"
                              data-testid={`input-student-game3-${student.id}`}
                            />
                          )}
                          <div className="w-14 h-9 flex items-center justify-center bg-muted rounded-md text-sm font-medium">
                            {entry.game1 + entry.game2 + (isTournamentMatch ? entry.game3 : 0)}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>
          
          <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center bg-muted/50 p-2 rounded-md">
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Individual Total</p>
              <p className="text-xl font-bold">{homeIndTotal}</p>
            </div>
            <div className="text-muted-foreground">vs</div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Individual Total</p>
              <p className="text-xl font-bold">{awayIndTotal}</p>
            </div>
          </div>
          
          <div className="flex items-center justify-center gap-4 pt-2 border-t">
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">Home Student Points</p>
              <Input
                type="number"
                min="0"
                step="1"
                value={manualPoints.homeStudentPoints || ""}
                onChange={(e) => setManualPoints(p => ({ ...p, homeStudentPoints: parseInt(e.target.value) || 0 }))}
                className="w-20 text-center font-bold"
                data-testid="input-home-student-points"
              />
            </div>
            <div className="text-lg font-bold text-muted-foreground">-</div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-1">Away Student Points</p>
              <Input
                type="number"
                min="0"
                step="1"
                value={manualPoints.awayStudentPoints || ""}
                onChange={(e) => setManualPoints(p => ({ ...p, awayStudentPoints: parseInt(e.target.value) || 0 }))}
                className="w-20 text-center font-bold"
                data-testid="input-away-student-points"
              />
            </div>
          </div>
        </div>
        );
      })()}

      {formData.homeSchoolId && formData.awaySchoolId && (() => {
        const homeName = getSchoolName(formData.homeSchoolId);
        const awayName = getSchoolName(formData.awaySchoolId);
        const bakerHomePoints = (matchPointChecks.bakerGame1 === "home" ? 1 : 0) + (matchPointChecks.bakerGame2 === "home" ? 1 : 0) + (matchPointChecks.bakerGame3 === "home" ? 1 : 0) + (matchPointChecks.bakerGame4 === "home" ? 1 : 0);
        const bakerAwayPoints = (matchPointChecks.bakerGame1 === "away" ? 1 : 0) + (matchPointChecks.bakerGame2 === "away" ? 1 : 0) + (matchPointChecks.bakerGame3 === "away" ? 1 : 0) + (matchPointChecks.bakerGame4 === "away" ? 1 : 0);
        const totalHomePoints = bakerHomePoints + manualPoints.homeStudentPoints + manualPoints.homeMatchTotalPoints;
        const totalAwayPoints = bakerAwayPoints + manualPoints.awayStudentPoints + manualPoints.awayMatchTotalPoints;

        return (
          <div className="border rounded-md p-4 space-y-4">
            <h4 className="font-medium flex items-center gap-2">
              <Medal className="w-4 h-4" />
              Match Total Points
            </h4>
            <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center bg-primary/10 p-3 rounded-md">
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Match Total Score</p>
                <p className="text-2xl font-bold">{totals.homeTotal}</p>
              </div>
              <div className="text-muted-foreground font-bold">vs</div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground">Match Total Score</p>
                <p className="text-2xl font-bold">{totals.awayTotal}</p>
              </div>
            </div>
            
            <div className="flex items-center justify-center gap-4 pt-2 border-t">
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1">Home Match Total Points</p>
                <Input
                  type="number"
                  min="0"
                  step="1"
                  value={manualPoints.homeMatchTotalPoints || ""}
                  onChange={(e) => setManualPoints(p => ({ ...p, homeMatchTotalPoints: parseInt(e.target.value) || 0 }))}
                  className="w-20 text-center font-bold"
                  data-testid="input-home-match-total-points"
                />
              </div>
              <div className="text-lg font-bold text-muted-foreground">-</div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1">Away Match Total Points</p>
                <Input
                  type="number"
                  min="0"
                  step="1"
                  value={manualPoints.awayMatchTotalPoints || ""}
                  onChange={(e) => setManualPoints(p => ({ ...p, awayMatchTotalPoints: parseInt(e.target.value) || 0 }))}
                  className="w-20 text-center font-bold"
                  data-testid="input-away-match-total-points"
                />
              </div>
            </div>
            
            <div className="flex items-center justify-center gap-6 pt-2 border-t bg-muted/30 p-3 rounded-md">
              <div className="text-center">
                <p className="text-xs text-muted-foreground">{homeName}</p>
                <p className="text-2xl font-bold text-primary">{totalHomePoints}</p>
                <p className="text-xs text-muted-foreground">Overall Points</p>
              </div>
              <div className="text-lg font-bold text-muted-foreground">-</div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground">{awayName}</p>
                <p className="text-2xl font-bold text-primary">{totalAwayPoints}</p>
                <p className="text-xs text-muted-foreground">Overall Points</p>
              </div>
            </div>
          </div>
        );
      })()}

      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="p-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-8">
              <div>
                <p className="text-sm text-muted-foreground">Home Total</p>
                <p className="text-2xl font-bold text-primary" data-testid="text-home-total">{totals.homeTotal}</p>
                <p className="text-xs text-muted-foreground">
                  Baker: {totals.homeBaker} | Individual: {totals.homeIndividual}
                </p>
              </div>
              <div className="text-2xl font-bold text-muted-foreground">vs</div>
              <div>
                <p className="text-sm text-muted-foreground">Away Total</p>
                <p className="text-2xl font-bold text-primary" data-testid="text-away-total">{totals.awayTotal}</p>
                <p className="text-xs text-muted-foreground">
                  Baker: {totals.awayBaker} | Individual: {totals.awayIndividual}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="complete"
                checked={formData.isComplete === 1}
                onCheckedChange={(c) => setFormData((p) => ({ ...p, isComplete: c ? 1 : 0 }))}
                data-testid="switch-complete"
              />
              <Label htmlFor="complete">Mark as Final</Label>
            </div>
          </div>
        </CardContent>
      </Card>

      <DialogFooter>
        <Button type="submit" disabled={isSubmitting || !formData.homeSchoolId || !formData.awaySchoolId} data-testid="button-submit-match">
          {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {editingMatch ? "Save Changes" : "Add Match"}
        </Button>
      </DialogFooter>
    </form>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Score Entry</h1>
          <p className="text-muted-foreground">
            Record and manage match scores
          </p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-match" onClick={resetForm} disabled={schools.length < 2}>
              <Plus className="w-4 h-4 mr-2" />
              Add Match
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Match</DialogTitle>
              <DialogDescription>
                Enter scores for baker and individual games.
              </DialogDescription>
            </DialogHeader>
            {matchFormContent}
          </DialogContent>
        </Dialog>
      </div>

      {schools.length < 2 && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-destructive">
              You need at least 2 schools to record matches. Please add schools first.
            </p>
          </CardContent>
        </Card>
      )}

      <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="all">All</TabsTrigger>
          {TEAM_CATEGORIES.map((cat) => (
            <TabsTrigger key={cat.value} value={cat.value}>
              {cat.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={selectedCategory} className="mt-4">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredMatches.length > 0 ? (
            <div className="space-y-4">
              {filteredMatches.map((match) => (
                <Card key={match.id} data-testid={`card-match-${match.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline">{getCategoryLabel(match.category)}</Badge>
                          <span className="text-sm text-muted-foreground flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {format(match.matchDate.includes("T") ? new Date(match.matchDate) : new Date(match.matchDate + "T12:00:00"), "MMM d, yyyy")}
                          </span>
                          {match.isComplete ? (
                            <Badge>Final</Badge>
                          ) : (
                            <Badge variant="secondary">In Progress</Badge>
                          )}
                        </div>
                        {(() => {
                          const indTotals = getMatchIndividualTotals(match);
                          const homeBaker = (match.homeBaker1 ?? 0) + (match.homeBaker2 ?? 0) + (match.homeBaker3 ?? 0) + (match.homeBaker4 ?? 0);
                          const awayBaker = (match.awayBaker1 ?? 0) + (match.awayBaker2 ?? 0) + (match.awayBaker3 ?? 0) + (match.awayBaker4 ?? 0);
                          const homeTotal = homeBaker + indTotals.homeIndividual;
                          const awayTotal = awayBaker + indTotals.awayIndividual;
                          return (
                            <>
                              <div className="flex items-center gap-4">
                                <div className="flex-1">
                                  <p className="font-medium">{getSchoolName(match.homeSchoolId)}</p>
                                  <p className="text-xs text-muted-foreground">HOME</p>
                                </div>
                                <div className="text-center">
                                  <p className="text-2xl font-bold tabular-nums">
                                    {homeTotal} - {awayTotal}
                                  </p>
                                </div>
                                <div className="flex-1 text-right">
                                  <p className="font-medium">{getSchoolName(match.awaySchoolId)}</p>
                                  <p className="text-xs text-muted-foreground">AWAY</p>
                                </div>
                              </div>
                              <div className="mt-2 text-xs text-muted-foreground">
                                Baker: {homeBaker} vs {awayBaker} | 
                                Individual: {indTotals.homeIndividual} vs {indTotals.awayIndividual}
                              </div>
                            </>
                          );
                        })()}
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(match)}
                          data-testid={`button-edit-match-${match.id}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeletingMatch(match)}
                          data-testid={`button-delete-match-${match.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <Trophy className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" />
                <CardTitle className="mb-2">No Matches Recorded</CardTitle>
                <CardDescription>
                  {selectedCategory === "all" 
                    ? "Add your first match to start tracking scores."
                    : `No ${getCategoryLabel(selectedCategory)} matches recorded yet.`}
                </CardDescription>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={!!editingMatch} onOpenChange={() => setEditingMatch(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Match</DialogTitle>
            <DialogDescription>
              Update match scores and details.
            </DialogDescription>
          </DialogHeader>
          {matchFormContent}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deletingMatch} onOpenChange={() => setDeletingMatch(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Match?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this match? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingMatch && deleteMutation.mutate(deletingMatch.id)}
              className="bg-destructive text-destructive-foreground"
            >
              {deleteMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
