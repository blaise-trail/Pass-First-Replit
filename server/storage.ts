import { db } from "./db";
import {
  users, questions, mastery, chatHistory,
  type User, type InsertUser, type Question, type InsertQuestion,
  type Mastery, type InsertMastery, type ChatMessage
} from "@shared/schema";
import { eq, and } from "drizzle-orm";

export interface IStorage {
  // User
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<InsertUser>): Promise<User>;

  // Questions
  getQuestions(section?: string, limit?: number): Promise<Question[]>;
  getQuestion(id: number): Promise<Question | undefined>;
  createQuestion(question: InsertQuestion): Promise<Question>;
  seedQuestions(questions: InsertQuestion[]): Promise<void>;
  getQuestionStats(): Promise<any>;

  // Mastery
  getMastery(userId: number): Promise<Mastery[]>;
  updateMastery(userId: number, section: string, score: number): Promise<Mastery>;

  // Chat
  addChatMessage(userId: number, role: 'user' | 'assistant', content: string, context?: string): Promise<ChatMessage>;
  getChatHistory(userId: number): Promise<ChatMessage[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async updateUser(id: number, updates: Partial<InsertUser>): Promise<User> {
    const [updated] = await db.update(users).set(updates).where(eq(users.id, id).returning());
    return updated;
  }

  async getQuestions(section?: string, limit: number = 50): Promise<Question[]> {
    let query = db.select().from(questions);
    if (section) {
      query.where(eq(questions.section, section));
    }
    return await query.limit(limit);
  }

  async getQuestion(id: number): Promise<Question | undefined> {
    const [q] = await db.select().from(questions).where(eq(questions.id, id));
    return q;
  }

  async createQuestion(question: InsertQuestion): Promise<Question> {
    const [q] = await db.insert(questions).values(question).returning();
    return q;
  }

  async seedQuestions(qs: InsertQuestion[]): Promise<void> {
    if (qs.length === 0) return;
    // UPSERT in chunks: Insert with conflict handling
    // If sourceId exists, update the question; otherwise insert new
    const chunkSize = 50;
    for (let i = 0; i < qs.length; i += chunkSize) {
      const chunk = qs.slice(i, i + chunkSize);
      await db.insert(questions).values(chunk).onConflictDoUpdate({
        target: questions.sourceId,
        set: {
          section: questions.section,
          subsection: questions.subsection,
          courseType: questions.courseType,
          topic: questions.topic,
          subtopic: questions.subtopic,
          questionText: questions.questionText,
          options: questions.options,
          correctAnswer: questions.correctAnswer,
          explanation: questions.explanation,
          cognitiveLevel: questions.cognitiveLevel,
          difficulty: questions.difficulty,
          caseStudy: questions.caseStudy,
        },
      });
    }
  }

  async getMastery(userId: number): Promise<Mastery[]> {
    return await db.select().from(mastery).where(eq(mastery.userId, userId));
  }

  async updateMastery(userId: number, section: string, score: number): Promise<Mastery> {
    const [existing] = await db.select().from(mastery)
      .where(and(eq(mastery.userId, userId), eq(mastery.section, section)));
    
    if (existing) {
      const [updated] = await db.update(mastery)
        .set({ score, lastActive: new Date() })
        .where(eq(mastery.id, existing.id))
        .returning();
      return updated;
    } else {
      const [newItem] = await db.insert(mastery)
        .values({ userId, section, score })
        .returning();
      return newItem;
    }
  }

  async addChatMessage(userId: number, role: 'user' | 'assistant', content: string, context?: string): Promise<ChatMessage> {
    const [msg] = await db.insert(chatHistory)
      .values({ userId, role, content, context })
      .returning();
    return msg;
  }

  async getChatHistory(userId: number): Promise<ChatMessage[]> {
    return await db.select().from(chatHistory)
      .where(eq(chatHistory.userId, userId))
      .orderBy(chatHistory.timestamp);
  }

  async getQuestionStats() {
    const allQuestions = await db.select().from(questions);
    
    const stats = {
      total: allQuestions.length,
      byCourseType: {} as Record<string, number>,
      bySection: {} as Record<string, number>,
      bySectionAndCourseType: {} as Record<string, Record<string, number>>,
      caseStudyCount: 0,
    };

    allQuestions.forEach((q) => {
      // Count by course type
      const courseType = q.courseType || 'unknown';
      stats.byCourseType[courseType] = (stats.byCourseType[courseType] || 0) + 1;

      // Count by section
      const section = q.section || 'unknown';
      stats.bySection[section] = (stats.bySection[section] || 0) + 1;

      // Count by section and course type
      if (!stats.bySectionAndCourseType[section]) {
        stats.bySectionAndCourseType[section] = {};
      }
      stats.bySectionAndCourseType[section][courseType] = (stats.bySectionAndCourseType[section][courseType] || 0) + 1;

      // Count case studies
      if (q.caseStudy) {
        stats.caseStudyCount++;
      }
    });

    return stats;
  }
}

export const storage = new DatabaseStorage();
