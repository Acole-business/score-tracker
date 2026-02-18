import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { AdminLayout } from "./layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Plus, Star, Trash2, Calendar } from "lucide-react";
import type { Season } from "@shared/schema";

export default function SeasonsPage() {
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [deletingSeason, setDeletingSeason] = useState<Season | null>(null);
  const [startYear, setStartYear] = useState(new Date().getFullYear().toString());

  const { data: seasons = [], isLoading } = useQuery<Season[]>({
    queryKey: ["/api/seasons"],
  });

  const { data: allMatches = [] } = useQuery<{ season: string | null }[]>({
    queryKey: ["/api/matches"],
  });

  const createMutation = useMutation({
    mutationFn: (data: { label: string }) => apiRequest("POST", "/api/seasons", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/seasons"] });
      setIsAddOpen(false);
      setStartYear(new Date().getFullYear().toString());
      toast({ title: "Season created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create season", variant: "destructive" });
    },
  });

  const setCurrentMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/seasons/${id}/set-current`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/seasons"] });
      toast({ title: "Active season updated" });
    },
    onError: () => {
      toast({ title: "Failed to update active season", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/seasons/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/seasons"] });
      setDeletingSeason(null);
      toast({ title: "Season deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete season", variant: "destructive" });
    },
  });

  const handleCreate = () => {
    const year = parseInt(startYear);
    if (isNaN(year) || year < 2000 || year > 2100) {
      toast({ title: "Please enter a valid year between 2000 and 2100", variant: "destructive" });
      return;
    }
    const label = `${year}-${year + 1}`;
    if (seasons.some((s) => s.label === label)) {
      toast({ title: `Season ${label} already exists`, variant: "destructive" });
      return;
    }
    createMutation.mutate({ label });
  };

  const getMatchCount = (seasonLabel: string) => {
    return allMatches.filter((m) => m.season === seasonLabel).length;
  };

  const sortedSeasons = [...seasons].sort((a, b) => b.label.localeCompare(a.label));

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-seasons-title">Seasons</h1>
            <p className="text-muted-foreground">Create and manage bowling seasons. Each season keeps its own scores, standings, and tournament data.</p>
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-season">
                <Plus className="w-4 h-4 mr-2" />
                Add Season
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Season</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label htmlFor="start-year">Starting Year</Label>
                  <Input
                    id="start-year"
                    type="number"
                    value={startYear}
                    onChange={(e) => setStartYear(e.target.value)}
                    placeholder="e.g. 2026"
                    min={2000}
                    max={2100}
                    data-testid="input-start-year"
                  />
                  <p className="text-sm text-muted-foreground">
                    The season will be labeled <strong>{startYear}-{parseInt(startYear) + 1 || ""}</strong>
                  </p>
                </div>
                <Button
                  onClick={handleCreate}
                  disabled={createMutation.isPending}
                  className="w-full"
                  data-testid="button-confirm-add-season"
                >
                  {createMutation.isPending ? "Creating..." : "Create Season"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading seasons...</div>
        ) : sortedSeasons.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No seasons created yet. Add your first season to get started.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sortedSeasons.map((season) => {
              const matchCount = getMatchCount(season.label);
              const isCurrent = season.isCurrent === 1;
              return (
                <Card key={season.id} data-testid={`card-season-${season.label}`}>
                  <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                    <CardTitle className="text-lg flex items-center gap-2 flex-wrap">
                      {season.label}
                      {isCurrent && (
                        <Badge variant="default" data-testid={`badge-current-${season.label}`}>
                          <Star className="w-3 h-3 mr-1" />
                          Active
                        </Badge>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4" data-testid={`text-match-count-${season.label}`}>
                      {matchCount} match{matchCount !== 1 ? "es" : ""} recorded
                    </p>
                    <div className="flex gap-2 flex-wrap">
                      {!isCurrent && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentMutation.mutate(season.id)}
                          disabled={setCurrentMutation.isPending}
                          data-testid={`button-set-active-${season.label}`}
                        >
                          <Star className="w-3 h-3 mr-1" />
                          Set Active
                        </Button>
                      )}
                      {matchCount === 0 && !isCurrent && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeletingSeason(season)}
                          data-testid={`button-delete-season-${season.label}`}
                        >
                          <Trash2 className="w-3 h-3 mr-1" />
                          Delete
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <AlertDialog open={!!deletingSeason} onOpenChange={() => setDeletingSeason(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Season</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the {deletingSeason?.label} season? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingSeason && deleteMutation.mutate(deletingSeason.id)}
              data-testid="button-confirm-delete"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
