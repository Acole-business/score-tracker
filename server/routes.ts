import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertSchoolSchema, insertMatchSchema, insertStudentSchema, insertStudentScoreSchema, insertTournamentSchema, insertSeasonSchema } from "@shared/schema";
import bcrypt from "bcrypt";

function getAdminCredentials(): Array<{ email: string; password: string }> {
  const credentials: Array<{ email: string; password: string }> = [];
  
  const admin1Email = process.env.ADMIN_1_EMAIL;
  const admin1Password = process.env.ADMIN_1_PASSWORD;
  if (admin1Email && admin1Password) {
    credentials.push({ email: admin1Email, password: admin1Password });
  }
  
  const admin2Email = process.env.ADMIN_2_EMAIL;
  const admin2Password = process.env.ADMIN_2_PASSWORD;
  if (admin2Email && admin2Password) {
    credentials.push({ email: admin2Email, password: admin2Password });
  }
  
  const admin3Email = process.env.ADMIN_3_EMAIL;
  const admin3Password = process.env.ADMIN_3_PASSWORD;
  if (admin3Email && admin3Password) {
    credentials.push({ email: admin3Email, password: admin3Password });
  }
  
  return credentials;
}

async function seedAdminUsers() {
  const adminCredentials = getAdminCredentials();
  
  if (adminCredentials.length === 0) {
    console.log("No admin credentials configured in environment variables");
    return;
  }
  
  for (const cred of adminCredentials) {
    const normalizedEmail = cred.email.toLowerCase().trim();
    const hashedPassword = await bcrypt.hash(cred.password, 10);
    const existing = await storage.getUserByEmail(normalizedEmail);
    if (!existing) {
      await storage.createUser({ email: normalizedEmail, role: "admin" });
      const user = await storage.getUserByEmail(normalizedEmail);
      if (user) {
        await storage.updateUser(user.id, { hashedPassword });
      }
    } else {
      await storage.updateUser(existing.id, { hashedPassword, role: "admin" });
    }
  }
  console.log("Admin users seeded successfully");
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session?.user?.isAdmin) {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

async function backfillSeasons() {
  try {
    const allSeasons = await storage.getSeasons();
    const currentSeason = allSeasons.find((s) => s.isCurrent === 1);
    if (!currentSeason) return;

    const allMatches = await storage.getMatches();
    for (const match of allMatches) {
      if (!match.season) {
        await storage.updateMatch(match.id, { season: currentSeason.label });
      }
    }

    const allTournaments = await storage.getTournaments();
    for (const tournament of allTournaments) {
      if (!tournament.season) {
        await storage.updateTournament(tournament.id, { season: currentSeason.label });
      }
    }

    const unassignedMatches = allMatches.filter((m) => !m.season).length;
    const unassignedTournaments = allTournaments.filter((t) => !t.season).length;
    if (unassignedMatches > 0 || unassignedTournaments > 0) {
      console.log(`Backfilled seasons: ${unassignedMatches} matches, ${unassignedTournaments} tournaments assigned to ${currentSeason.label}`);
    }
  } catch (error) {
    console.error("Error backfilling seasons:", error);
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  await seedAdminUsers();
  await backfillSeasons();
  
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required" });
      }
      const normalizedEmail = email.toLowerCase().trim();
      
      const user = await storage.getUserByEmail(normalizedEmail);
      if (!user || !user.hashedPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      
      const passwordValid = await bcrypt.compare(password, user.hashedPassword);
      if (!passwordValid) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      
      const isAdmin = user.role === "admin";
      req.session.user = { email: normalizedEmail, isAdmin };
      res.json({ email: normalizedEmail, isAdmin });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  app.get("/api/auth/me", (req, res) => {
    if (req.session.user) {
      res.json(req.session.user);
    } else {
      res.status(401).json({ error: "Not authenticated" });
    }
  });

  app.get("/api/schools", async (req, res) => {
    try {
      const schools = await storage.getSchools();
      res.json(schools);
    } catch (error) {
      console.error("Error fetching schools:", error);
      res.status(500).json({ error: "Failed to fetch schools" });
    }
  });

  app.get("/api/schools/:id", async (req, res) => {
    try {
      const school = await storage.getSchool(req.params.id);
      if (!school) {
        return res.status(404).json({ error: "School not found" });
      }
      res.json(school);
    } catch (error) {
      console.error("Error fetching school:", error);
      res.status(500).json({ error: "Failed to fetch school" });
    }
  });

  app.post("/api/schools", requireAdmin, async (req, res) => {
    try {
      const parsed = insertSchoolSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid school data", details: parsed.error });
      }
      const school = await storage.createSchool(parsed.data);
      res.status(201).json(school);
    } catch (error) {
      console.error("Error creating school:", error);
      res.status(500).json({ error: "Failed to create school" });
    }
  });

  app.patch("/api/schools/:id", requireAdmin, async (req, res) => {
    try {
      const school = await storage.updateSchool(req.params.id, req.body);
      if (!school) {
        return res.status(404).json({ error: "School not found" });
      }
      res.json(school);
    } catch (error) {
      console.error("Error updating school:", error);
      res.status(500).json({ error: "Failed to update school" });
    }
  });

  app.delete("/api/schools/:id", requireAdmin, async (req, res) => {
    try {
      await storage.deleteSchool(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting school:", error);
      res.status(500).json({ error: "Failed to delete school" });
    }
  });

  app.get("/api/matches", async (req, res) => {
    try {
      const matches = await storage.getMatches();
      res.json(matches);
    } catch (error) {
      console.error("Error fetching matches:", error);
      res.status(500).json({ error: "Failed to fetch matches" });
    }
  });

  app.get("/api/matches/:id", async (req, res) => {
    try {
      const match = await storage.getMatch(req.params.id);
      if (!match) {
        return res.status(404).json({ error: "Match not found" });
      }
      res.json(match);
    } catch (error) {
      console.error("Error fetching match:", error);
      res.status(500).json({ error: "Failed to fetch match" });
    }
  });

  app.post("/api/matches", requireAdmin, async (req, res) => {
    try {
      const parsed = insertMatchSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid match data", details: parsed.error });
      }
      const match = await storage.createMatch(parsed.data);
      res.status(201).json(match);
    } catch (error) {
      console.error("Error creating match:", error);
      res.status(500).json({ error: "Failed to create match" });
    }
  });

  app.patch("/api/matches/:id", requireAdmin, async (req, res) => {
    try {
      const match = await storage.updateMatch(req.params.id, req.body);
      if (!match) {
        return res.status(404).json({ error: "Match not found" });
      }
      res.json(match);
    } catch (error) {
      console.error("Error updating match:", error);
      res.status(500).json({ error: "Failed to update match" });
    }
  });

  app.delete("/api/matches/:id", requireAdmin, async (req, res) => {
    try {
      await storage.deleteMatch(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting match:", error);
      res.status(500).json({ error: "Failed to delete match" });
    }
  });

  app.get("/api/students", async (req, res) => {
    try {
      const students = await storage.getStudents();
      res.json(students);
    } catch (error) {
      console.error("Error fetching students:", error);
      res.status(500).json({ error: "Failed to fetch students" });
    }
  });

  app.get("/api/students/school/:schoolId", async (req, res) => {
    try {
      const students = await storage.getStudentsBySchool(req.params.schoolId);
      res.json(students);
    } catch (error) {
      console.error("Error fetching students:", error);
      res.status(500).json({ error: "Failed to fetch students" });
    }
  });

  app.get("/api/students/:id", async (req, res) => {
    try {
      const student = await storage.getStudent(req.params.id);
      if (!student) {
        return res.status(404).json({ error: "Student not found" });
      }
      res.json(student);
    } catch (error) {
      console.error("Error fetching student:", error);
      res.status(500).json({ error: "Failed to fetch student" });
    }
  });

  app.post("/api/students", requireAdmin, async (req, res) => {
    try {
      const parsed = insertStudentSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid student data", details: parsed.error });
      }
      const student = await storage.createStudent(parsed.data);
      res.status(201).json(student);
    } catch (error) {
      console.error("Error creating student:", error);
      res.status(500).json({ error: "Failed to create student" });
    }
  });

  app.patch("/api/students/:id", requireAdmin, async (req, res) => {
    try {
      const student = await storage.updateStudent(req.params.id, req.body);
      if (!student) {
        return res.status(404).json({ error: "Student not found" });
      }
      res.json(student);
    } catch (error) {
      console.error("Error updating student:", error);
      res.status(500).json({ error: "Failed to update student" });
    }
  });

  app.delete("/api/students/:id", requireAdmin, async (req, res) => {
    try {
      await storage.deleteStudent(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting student:", error);
      res.status(500).json({ error: "Failed to delete student" });
    }
  });

  app.get("/api/student-scores", async (req, res) => {
    try {
      const scores = await storage.getStudentScores();
      res.json(scores);
    } catch (error) {
      console.error("Error fetching student scores:", error);
      res.status(500).json({ error: "Failed to fetch student scores" });
    }
  });

  app.get("/api/student-scores/match/:matchId", async (req, res) => {
    try {
      const scores = await storage.getStudentScoresByMatch(req.params.matchId);
      res.json(scores);
    } catch (error) {
      console.error("Error fetching student scores:", error);
      res.status(500).json({ error: "Failed to fetch student scores" });
    }
  });

  app.get("/api/student-scores/student/:studentId", async (req, res) => {
    try {
      const scores = await storage.getStudentScoresByStudent(req.params.studentId);
      res.json(scores);
    } catch (error) {
      console.error("Error fetching student scores:", error);
      res.status(500).json({ error: "Failed to fetch student scores" });
    }
  });

  app.post("/api/student-scores", requireAdmin, async (req, res) => {
    try {
      const parsed = insertStudentScoreSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid score data", details: parsed.error });
      }
      const score = await storage.createStudentScore(parsed.data);
      res.status(201).json(score);
    } catch (error) {
      console.error("Error creating student score:", error);
      res.status(500).json({ error: "Failed to create student score" });
    }
  });

  app.post("/api/student-scores/batch", requireAdmin, async (req, res) => {
    try {
      const { matchId, scores } = req.body;
      await storage.deleteStudentScoresByMatch(matchId);
      const createdScores = [];
      for (const scoreData of scores) {
        const parsed = insertStudentScoreSchema.safeParse({ ...scoreData, matchId });
        if (parsed.success) {
          const score = await storage.createStudentScore(parsed.data);
          createdScores.push(score);
        }
      }
      res.status(201).json(createdScores);
    } catch (error) {
      console.error("Error batch creating student scores:", error);
      res.status(500).json({ error: "Failed to create student scores" });
    }
  });

  app.patch("/api/student-scores/:id", requireAdmin, async (req, res) => {
    try {
      const score = await storage.updateStudentScore(req.params.id, req.body);
      if (!score) {
        return res.status(404).json({ error: "Score not found" });
      }
      res.json(score);
    } catch (error) {
      console.error("Error updating student score:", error);
      res.status(500).json({ error: "Failed to update student score" });
    }
  });

  app.delete("/api/student-scores/:id", requireAdmin, async (req, res) => {
    try {
      await storage.deleteStudentScore(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting student score:", error);
      res.status(500).json({ error: "Failed to delete student score" });
    }
  });

  app.get("/api/tournaments", async (req, res) => {
    try {
      const tournaments = await storage.getTournaments();
      res.json(tournaments);
    } catch (error) {
      console.error("Error fetching tournaments:", error);
      res.status(500).json({ error: "Failed to fetch tournaments" });
    }
  });

  app.get("/api/tournaments/:id", async (req, res) => {
    try {
      const tournament = await storage.getTournament(req.params.id);
      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }
      res.json(tournament);
    } catch (error) {
      console.error("Error fetching tournament:", error);
      res.status(500).json({ error: "Failed to fetch tournament" });
    }
  });

  app.get("/api/tournaments/:id/matches", async (req, res) => {
    try {
      const matches = await storage.getMatchesByTournament(req.params.id);
      res.json(matches);
    } catch (error) {
      console.error("Error fetching tournament matches:", error);
      res.status(500).json({ error: "Failed to fetch tournament matches" });
    }
  });

  app.post("/api/tournaments", requireAdmin, async (req, res) => {
    try {
      const parsed = insertTournamentSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid tournament data", details: parsed.error });
      }
      const tournament = await storage.createTournament(parsed.data);
      res.status(201).json(tournament);
    } catch (error) {
      console.error("Error creating tournament:", error);
      res.status(500).json({ error: "Failed to create tournament" });
    }
  });

  app.patch("/api/tournaments/:id", requireAdmin, async (req, res) => {
    try {
      const tournament = await storage.updateTournament(req.params.id, req.body);
      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }
      res.json(tournament);
    } catch (error) {
      console.error("Error updating tournament:", error);
      res.status(500).json({ error: "Failed to update tournament" });
    }
  });

  app.delete("/api/tournaments/:id", requireAdmin, async (req, res) => {
    try {
      await storage.deleteTournament(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting tournament:", error);
      res.status(500).json({ error: "Failed to delete tournament" });
    }
  });

  app.get("/api/seasons", async (req, res) => {
    try {
      const allSeasons = await storage.getSeasons();
      res.json(allSeasons);
    } catch (error) {
      console.error("Error fetching seasons:", error);
      res.status(500).json({ error: "Failed to fetch seasons" });
    }
  });

  app.post("/api/seasons", requireAdmin, async (req, res) => {
    try {
      const parsed = insertSeasonSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid season data", details: parsed.error });
      }
      const season = await storage.createSeason(parsed.data);
      res.status(201).json(season);
    } catch (error) {
      console.error("Error creating season:", error);
      res.status(500).json({ error: "Failed to create season" });
    }
  });

  app.patch("/api/seasons/:id", requireAdmin, async (req, res) => {
    try {
      const { label } = req.body;
      if (!label || typeof label !== "string") {
        return res.status(400).json({ error: "Invalid season data: label is required" });
      }
      const season = await storage.updateSeason(req.params.id, { label });
      if (!season) {
        return res.status(404).json({ error: "Season not found" });
      }
      res.json(season);
    } catch (error) {
      console.error("Error updating season:", error);
      res.status(500).json({ error: "Failed to update season" });
    }
  });

  app.post("/api/seasons/:id/set-current", requireAdmin, async (req, res) => {
    try {
      const season = await storage.setCurrentSeason(req.params.id);
      if (!season) {
        return res.status(404).json({ error: "Season not found" });
      }
      res.json(season);
    } catch (error) {
      console.error("Error setting current season:", error);
      res.status(500).json({ error: "Failed to set current season" });
    }
  });

  app.delete("/api/seasons/:id", requireAdmin, async (req, res) => {
    try {
      const season = await storage.getSeason(req.params.id);
      if (!season) {
        return res.status(404).json({ error: "Season not found" });
      }
      if (season.isCurrent === 1) {
        return res.status(400).json({ error: "Cannot delete the active season" });
      }
      const allMatches = await storage.getMatches();
      const hasMatches = allMatches.some((m) => m.season === season.label);
      if (hasMatches) {
        return res.status(400).json({ error: "Cannot delete a season that has matches. Remove all matches first." });
      }
      await storage.deleteSeason(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting season:", error);
      res.status(500).json({ error: "Failed to delete season" });
    }
  });

  return httpServer;
}
