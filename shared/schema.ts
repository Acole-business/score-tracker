import { pgTable, text, varchar, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id", { length: 255 }).primaryKey(),
  email: text("email").notNull().unique(),
  hashedPassword: text("hashed_password"),
  role: text("role").notNull().default("user"),
});

export const schools = pgTable("schools", {
  id: varchar("id", { length: 255 }).primaryKey(),
  name: text("name").notNull(),
  abbreviation: text("abbreviation").notNull(),
  city: text("city"),
});

export type TeamCategory = "boys_varsity" | "girls_varsity";

export const students = pgTable("students", {
  id: varchar("id", { length: 255 }).primaryKey(),
  schoolId: varchar("school_id", { length: 255 }).notNull(),
  name: text("name").notNull(),
  grade: integer("grade"),
  category: text("category").notNull(),
});

export const studentScores = pgTable("student_scores", {
  id: varchar("id", { length: 255 }).primaryKey(),
  matchId: varchar("match_id", { length: 255 }).notNull(),
  studentId: varchar("student_id", { length: 255 }).notNull(),
  game1: integer("game_1").default(0),
  game2: integer("game_2").default(0),
  game3: integer("game_3").default(0),
  total: integer("total").default(0),
});

export const seasons = pgTable("seasons", {
  id: varchar("id", { length: 255 }).primaryKey(),
  label: text("label").notNull().unique(),
  isCurrent: integer("is_current").default(0),
});

export const tournaments = pgTable("tournaments", {
  id: varchar("id", { length: 255 }).primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date"),
  location: text("location"),
  description: text("description"),
  season: text("season"),
});

export const matches = pgTable("matches", {
  id: varchar("id", { length: 255 }).primaryKey(),
  homeSchoolId: varchar("home_school_id", { length: 255 }).notNull(),
  awaySchoolId: varchar("away_school_id", { length: 255 }).notNull(),
  category: text("category").notNull(),
  matchDate: text("match_date").notNull(),
  location: text("location"),
  season: text("season"),
  tournamentId: varchar("tournament_id", { length: 255 }),
  homeBaker1: integer("home_baker_1").default(0),
  homeBaker2: integer("home_baker_2").default(0),
  homeBaker3: integer("home_baker_3").default(0),
  homeBaker4: integer("home_baker_4").default(0),
  awayBaker1: integer("away_baker_1").default(0),
  awayBaker2: integer("away_baker_2").default(0),
  awayBaker3: integer("away_baker_3").default(0),
  awayBaker4: integer("away_baker_4").default(0),
  homeIndividual1: integer("home_individual_1").default(0),
  homeIndividual2: integer("home_individual_2").default(0),
  awayIndividual1: integer("away_individual_1").default(0),
  awayIndividual2: integer("away_individual_2").default(0),
  homeTotal: integer("home_total").default(0),
  awayTotal: integer("away_total").default(0),
  homePoints: integer("home_points").default(0),
  awayPoints: integer("away_points").default(0),
  isComplete: integer("is_complete").default(0),
});

export const insertSeasonSchema = createInsertSchema(seasons).omit({
  id: true,
});

export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  role: true,
});

export const insertSchoolSchema = createInsertSchema(schools).omit({
  id: true,
});

export const insertMatchSchema = createInsertSchema(matches).omit({
  id: true,
});

export const insertStudentSchema = createInsertSchema(students).omit({
  id: true,
});

export const insertStudentScoreSchema = createInsertSchema(studentScores).omit({
  id: true,
});

export const insertTournamentSchema = createInsertSchema(tournaments).omit({
  id: true,
});

export type InsertSeason = z.infer<typeof insertSeasonSchema>;
export type Season = typeof seasons.$inferSelect;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertSchool = z.infer<typeof insertSchoolSchema>;
export type School = typeof schools.$inferSelect;

export type InsertMatch = z.infer<typeof insertMatchSchema>;
export type Match = typeof matches.$inferSelect;

export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Student = typeof students.$inferSelect;

export type InsertStudentScore = z.infer<typeof insertStudentScoreSchema>;
export type StudentScore = typeof studentScores.$inferSelect;

export type InsertTournament = z.infer<typeof insertTournamentSchema>;
export type Tournament = typeof tournaments.$inferSelect;

export const TOURNAMENT_TYPES: { value: string; label: string }[] = [
  { value: "pre_conference", label: "Pre-Conference" },
  { value: "post_conference", label: "Post-Conference" },
  { value: "invitational", label: "Invitational" },
  { value: "regional", label: "Regional" },
  { value: "state", label: "State" },
];

export const ADMIN_EMAILS = [
  "aaron@aaroncole.dev",
  "ccoledj12@gmail.com"
];

export const TEAM_CATEGORIES: { value: TeamCategory; label: string }[] = [
  { value: "boys_varsity", label: "Boys Varsity" },
  { value: "girls_varsity", label: "Girls Varsity" },
];

export function getCurrentSeason(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  if (month >= 7) {
    return `${year}-${year + 1}`;
  }
  return `${year - 1}-${year}`;
}

export function getSeasonOptions(): string[] {
  const current = getCurrentSeason();
  const startYear = parseInt(current.split("-")[0]);
  const seasons: string[] = [];
  for (let y = startYear; y >= 2024; y--) {
    seasons.push(`${y}-${y + 1}`);
  }
  return seasons;
}
