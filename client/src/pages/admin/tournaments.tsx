import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Plus, Pencil, Trash2, Trophy, Loader2, Calendar, MapPin } from "lucide-react";
import { type Tournament, type InsertTournament, TOURNAMENT_TYPES, getCurrentSeason, getSeasonOptions } from "@shared/schema";

export default function TournamentsPage() {
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingTournament, setEditingTournament] = useState<Tournament | null>(null);
  const [deletingTournament, setDeletingTournament] = useState<Tournament | null>(null);
  const [formData, setFormData] = useState<InsertTournament>({
    name: "",
    type: "pre_conference",
    startDate: "",
    endDate: "",
    location: "",
    description: "",
    season: getCurrentSeason(),
  });

  const { data: tournaments = [], isLoading } = useQuery<Tournament[]>({
    queryKey: ["/api/tournaments"],
  });

  const createMutation = useMutation({
    mutationFn: (data: InsertTournament) => apiRequest("POST", "/api/tournaments", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments"] });
      setIsAddOpen(false);
      resetForm();
      toast({ title: "Tournament created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create tournament", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: InsertTournament }) =>
      apiRequest("PATCH", `/api/tournaments/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments"] });
      setEditingTournament(null);
      resetForm();
      toast({ title: "Tournament updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update tournament", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/tournaments/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tournaments"] });
      setDeletingTournament(null);
      toast({ title: "Tournament deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete tournament", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      type: "pre_conference",
      startDate: "",
      endDate: "",
      location: "",
      description: "",
      season: getCurrentSeason(),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const submitData = {
      ...formData,
      startDate: formData.startDate + "T12:00:00",
      endDate: formData.endDate ? formData.endDate + "T12:00:00" : null,
    };
    if (editingTournament) {
      updateMutation.mutate({ id: editingTournament.id, data: submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const openEdit = (tournament: Tournament) => {
    setFormData({
      name: tournament.name,
      type: tournament.type,
      startDate: tournament.startDate?.split("T")[0] ?? "",
      endDate: tournament.endDate?.split("T")[0] ?? "",
      location: tournament.location ?? "",
      description: tournament.description ?? "",
      season: tournament.season ?? getCurrentSeason(),
    });
    setEditingTournament(tournament);
  };

  const getTypeLabel = (type: string) => {
    return TOURNAMENT_TYPES.find(t => t.value === type)?.label ?? type;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const TournamentForm = ({ isEdit = false }: { isEdit?: boolean }) => (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={isEdit ? "edit-name" : "name"}>Tournament Name</Label>
        <Input
          id={isEdit ? "edit-name" : "name"}
          placeholder="Pre-Conference Tournament 2024"
          value={formData.name}
          onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
          data-testid="input-tournament-name"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={isEdit ? "edit-type" : "type"}>Tournament Type</Label>
        <Select
          value={formData.type}
          onValueChange={(value) => setFormData((p) => ({ ...p, type: value }))}
        >
          <SelectTrigger data-testid="select-tournament-type">
            <SelectValue placeholder="Select type" />
          </SelectTrigger>
          <SelectContent>
            {TOURNAMENT_TYPES.map((type) => (
              <SelectItem key={type.value} value={type.value}>
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Season</Label>
        <Select
          value={formData.season ?? getCurrentSeason()}
          onValueChange={(v) => setFormData((p) => ({ ...p, season: v }))}
        >
          <SelectTrigger data-testid="select-tournament-season">
            <SelectValue placeholder="Select season" />
          </SelectTrigger>
          <SelectContent>
            {getSeasonOptions().map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor={isEdit ? "edit-start" : "start"}>Start Date</Label>
          <Input
            id={isEdit ? "edit-start" : "start"}
            type="date"
            value={formData.startDate}
            onChange={(e) => setFormData((p) => ({ ...p, startDate: e.target.value }))}
            data-testid="input-tournament-start"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={isEdit ? "edit-end" : "end"}>End Date (Optional)</Label>
          <Input
            id={isEdit ? "edit-end" : "end"}
            type="date"
            value={formData.endDate ?? ""}
            onChange={(e) => setFormData((p) => ({ ...p, endDate: e.target.value }))}
            data-testid="input-tournament-end"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor={isEdit ? "edit-location" : "location"}>Location (Optional)</Label>
        <Input
          id={isEdit ? "edit-location" : "location"}
          placeholder="Main Street Lanes"
          value={formData.location ?? ""}
          onChange={(e) => setFormData((p) => ({ ...p, location: e.target.value }))}
          data-testid="input-tournament-location"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={isEdit ? "edit-desc" : "desc"}>Description (Optional)</Label>
        <Textarea
          id={isEdit ? "edit-desc" : "desc"}
          placeholder="Tournament details and notes..."
          value={formData.description ?? ""}
          onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
          data-testid="input-tournament-description"
          rows={3}
        />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={isSubmitting} data-testid="button-submit-tournament">
          {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {isEdit ? "Save Changes" : "Create Tournament"}
        </Button>
      </DialogFooter>
    </form>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Tournaments</h1>
          <p className="text-muted-foreground">
            Manage bowling tournaments
          </p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-tournament" onClick={resetForm}>
              <Plus className="w-4 h-4 mr-2" />
              Add Tournament
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Tournament</DialogTitle>
              <DialogDescription>
                Add a new tournament to track matches and standings.
              </DialogDescription>
            </DialogHeader>
            <TournamentForm />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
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
      ) : tournaments.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tournaments.map((tournament) => (
            <Card key={tournament.id} data-testid={`card-tournament-${tournament.id}`}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                    <Trophy className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(tournament)}
                      data-testid={`button-edit-${tournament.id}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeletingTournament(tournament)}
                      data-testid={`button-delete-${tournament.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <h3 className="font-semibold text-lg mb-2">{tournament.name}</h3>
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <Badge variant="secondary">{getTypeLabel(tournament.type)}</Badge>
                </div>
                <div className="space-y-1 text-sm text-muted-foreground">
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
                </div>
                {tournament.description && (
                  <p className="mt-3 text-sm text-muted-foreground line-clamp-2">
                    {tournament.description}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <Trophy className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" />
            <CardTitle className="mb-2">No Tournaments Yet</CardTitle>
            <CardDescription className="mb-4">
              Create your first tournament to start tracking matches and standings.
            </CardDescription>
            <Button onClick={() => setIsAddOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Tournament
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={!!editingTournament} onOpenChange={() => setEditingTournament(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Tournament</DialogTitle>
            <DialogDescription>
              Update tournament information.
            </DialogDescription>
          </DialogHeader>
          <TournamentForm isEdit />
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deletingTournament} onOpenChange={() => setDeletingTournament(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Tournament?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingTournament?.name}"? This will not delete any matches associated with this tournament, but they will no longer be linked.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingTournament && deleteMutation.mutate(deletingTournament.id)}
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
