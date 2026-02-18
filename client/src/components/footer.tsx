import { Target, Mail } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSeason } from "@/lib/season";

export function Footer() {
  const { season, setSeason, seasonOptions } = useSeason();

  return (
    <footer className="border-t bg-muted/30 mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <Target className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-semibold">Score Tracker</span>
            </div>
            <p className="text-sm text-muted-foreground max-w-md">
              High school bowling score tracking. View match results, team
              standings, and individual statistics.
            </p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="w-4 h-4" />
              <a
                href="https://mail.google.com/mail/u/0/?fs=1&tf=cm&source=mailto&su=%20Info&to=Info@mihighschoolbowling.us"
                className="hover:text-foreground transition-colors"
                data-testid="link-contact-email"
              >
                info@mihighschoolbowling.us
              </a>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium" htmlFor="season-select">
              Season
            </label>
            <Select value={season} onValueChange={setSeason}>
              <SelectTrigger
                className="w-[160px]"
                data-testid="select-season"
                id="season-select"
              >
                <SelectValue placeholder="Select season" />
              </SelectTrigger>
              <SelectContent>
                {seasonOptions.map((s) => (
                  <SelectItem
                    key={s}
                    value={s}
                    data-testid={`option-season-${s}`}
                  >
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </footer>
  );
}
