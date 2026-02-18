import { 
  users, schools, matches, students, studentScores, tournaments, seasons,
  type User, type InsertUser,
  type School, type InsertSchool,
  type Match, type InsertMatch,
  type Student, type InsertStudent,
  type StudentScore, type InsertStudentScore,
  type Tournament, type InsertTournament,
  type Season, type InsertSeason
} from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<InsertUser & { hashedPassword: string }>): Promise<User | undefined>;
  
  getSchools(): Promise<School[]>;
  getSchool(id: string): Promise<School | undefined>;
  createSchool(school: InsertSchool): Promise<School>;
  updateSchool(id: string, school: Partial<InsertSchool>): Promise<School | undefined>;
  deleteSchool(id: string): Promise<boolean>;
  
  getMatches(): Promise<Match[]>;
  getMatch(id: string): Promise<Match | undefined>;
  createMatch(match: InsertMatch): Promise<Match>;
  updateMatch(id: string, match: Partial<InsertMatch>): Promise<Match | undefined>;
  deleteMatch(id: string): Promise<boolean>;

  getStudents(): Promise<Student[]>;
  getStudentsBySchool(schoolId: string): Promise<Student[]>;
  getStudent(id: string): Promise<Student | undefined>;
  createStudent(student: InsertStudent): Promise<Student>;
  updateStudent(id: string, student: Partial<InsertStudent>): Promise<Student | undefined>;
  deleteStudent(id: string): Promise<boolean>;

  getStudentScores(): Promise<StudentScore[]>;
  getStudentScoresByMatch(matchId: string): Promise<StudentScore[]>;
  getStudentScoresByStudent(studentId: string): Promise<StudentScore[]>;
  createStudentScore(score: InsertStudentScore): Promise<StudentScore>;
  updateStudentScore(id: string, score: Partial<InsertStudentScore>): Promise<StudentScore | undefined>;
  deleteStudentScore(id: string): Promise<boolean>;
  deleteStudentScoresByMatch(matchId: string): Promise<boolean>;

  getTournaments(): Promise<Tournament[]>;
  getTournament(id: string): Promise<Tournament | undefined>;
  createTournament(tournament: InsertTournament): Promise<Tournament>;
  updateTournament(id: string, tournament: Partial<InsertTournament>): Promise<Tournament | undefined>;
  deleteTournament(id: string): Promise<boolean>;
  getMatchesByTournament(tournamentId: string): Promise<Match[]>;

  getSeasons(): Promise<Season[]>;
  getSeason(id: string): Promise<Season | undefined>;
  createSeason(season: InsertSeason): Promise<Season>;
  updateSeason(id: string, season: Partial<InsertSeason>): Promise<Season | undefined>;
  deleteSeason(id: string): Promise<boolean>;
  setCurrentSeason(id: string): Promise<Season | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const [user] = await db
      .insert(users)
      .values({ id, ...insertUser })
      .returning();
    return user;
  }

  async updateUser(id: string, data: Partial<InsertUser & { hashedPassword: string }>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set(data)
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async getSchools(): Promise<School[]> {
    return db.select().from(schools);
  }

  async getSchool(id: string): Promise<School | undefined> {
    const [school] = await db.select().from(schools).where(eq(schools.id, id));
    return school || undefined;
  }

  async createSchool(insertSchool: InsertSchool): Promise<School> {
    const id = randomUUID();
    const [school] = await db
      .insert(schools)
      .values({ id, ...insertSchool })
      .returning();
    return school;
  }

  async updateSchool(id: string, data: Partial<InsertSchool>): Promise<School | undefined> {
    const [school] = await db
      .update(schools)
      .set(data)
      .where(eq(schools.id, id))
      .returning();
    return school || undefined;
  }

  async deleteSchool(id: string): Promise<boolean> {
    const result = await db.delete(schools).where(eq(schools.id, id));
    return true;
  }

  async getMatches(): Promise<Match[]> {
    return db.select().from(matches);
  }

  async getMatch(id: string): Promise<Match | undefined> {
    const [match] = await db.select().from(matches).where(eq(matches.id, id));
    return match || undefined;
  }

  async createMatch(insertMatch: InsertMatch): Promise<Match> {
    const id = randomUUID();
    const [match] = await db
      .insert(matches)
      .values({ id, ...insertMatch })
      .returning();
    return match;
  }

  async updateMatch(id: string, data: Partial<InsertMatch>): Promise<Match | undefined> {
    const [match] = await db
      .update(matches)
      .set(data)
      .where(eq(matches.id, id))
      .returning();
    return match || undefined;
  }

  async deleteMatch(id: string): Promise<boolean> {
    await db.delete(matches).where(eq(matches.id, id));
    return true;
  }

  async getStudents(): Promise<Student[]> {
    return db.select().from(students);
  }

  async getStudentsBySchool(schoolId: string): Promise<Student[]> {
    return db.select().from(students).where(eq(students.schoolId, schoolId));
  }

  async getStudent(id: string): Promise<Student | undefined> {
    const [student] = await db.select().from(students).where(eq(students.id, id));
    return student || undefined;
  }

  async createStudent(insertStudent: InsertStudent): Promise<Student> {
    const id = randomUUID();
    const [student] = await db
      .insert(students)
      .values({ id, ...insertStudent })
      .returning();
    return student;
  }

  async updateStudent(id: string, data: Partial<InsertStudent>): Promise<Student | undefined> {
    const [student] = await db
      .update(students)
      .set(data)
      .where(eq(students.id, id))
      .returning();
    return student || undefined;
  }

  async deleteStudent(id: string): Promise<boolean> {
    await db.delete(students).where(eq(students.id, id));
    return true;
  }

  async getStudentScores(): Promise<StudentScore[]> {
    return db.select().from(studentScores);
  }

  async getStudentScoresByMatch(matchId: string): Promise<StudentScore[]> {
    return db.select().from(studentScores).where(eq(studentScores.matchId, matchId));
  }

  async getStudentScoresByStudent(studentId: string): Promise<StudentScore[]> {
    return db.select().from(studentScores).where(eq(studentScores.studentId, studentId));
  }

  async createStudentScore(insertScore: InsertStudentScore): Promise<StudentScore> {
    const id = randomUUID();
    const [score] = await db
      .insert(studentScores)
      .values({ id, ...insertScore })
      .returning();
    return score;
  }

  async updateStudentScore(id: string, data: Partial<InsertStudentScore>): Promise<StudentScore | undefined> {
    const [score] = await db
      .update(studentScores)
      .set(data)
      .where(eq(studentScores.id, id))
      .returning();
    return score || undefined;
  }

  async deleteStudentScore(id: string): Promise<boolean> {
    await db.delete(studentScores).where(eq(studentScores.id, id));
    return true;
  }

  async deleteStudentScoresByMatch(matchId: string): Promise<boolean> {
    await db.delete(studentScores).where(eq(studentScores.matchId, matchId));
    return true;
  }

  async getTournaments(): Promise<Tournament[]> {
    return db.select().from(tournaments);
  }

  async getTournament(id: string): Promise<Tournament | undefined> {
    const [tournament] = await db.select().from(tournaments).where(eq(tournaments.id, id));
    return tournament || undefined;
  }

  async createTournament(insertTournament: InsertTournament): Promise<Tournament> {
    const id = randomUUID();
    const [tournament] = await db
      .insert(tournaments)
      .values({ id, ...insertTournament })
      .returning();
    return tournament;
  }

  async updateTournament(id: string, data: Partial<InsertTournament>): Promise<Tournament | undefined> {
    const [tournament] = await db
      .update(tournaments)
      .set(data)
      .where(eq(tournaments.id, id))
      .returning();
    return tournament || undefined;
  }

  async deleteTournament(id: string): Promise<boolean> {
    await db.delete(tournaments).where(eq(tournaments.id, id));
    return true;
  }

  async getMatchesByTournament(tournamentId: string): Promise<Match[]> {
    return db.select().from(matches).where(eq(matches.tournamentId, tournamentId));
  }

  async getSeasons(): Promise<Season[]> {
    return db.select().from(seasons);
  }

  async getSeason(id: string): Promise<Season | undefined> {
    const [season] = await db.select().from(seasons).where(eq(seasons.id, id));
    return season || undefined;
  }

  async createSeason(insertSeason: InsertSeason): Promise<Season> {
    const id = randomUUID();
    const [season] = await db
      .insert(seasons)
      .values({ id, ...insertSeason })
      .returning();
    return season;
  }

  async updateSeason(id: string, data: Partial<InsertSeason>): Promise<Season | undefined> {
    const [season] = await db
      .update(seasons)
      .set(data)
      .where(eq(seasons.id, id))
      .returning();
    return season || undefined;
  }

  async deleteSeason(id: string): Promise<boolean> {
    await db.delete(seasons).where(eq(seasons.id, id));
    return true;
  }

  async setCurrentSeason(id: string): Promise<Season | undefined> {
    await db.update(seasons).set({ isCurrent: 0 });
    const [season] = await db
      .update(seasons)
      .set({ isCurrent: 1 })
      .where(eq(seasons.id, id))
      .returning();
    return season || undefined;
  }
}

export const storage = new DatabaseStorage();
