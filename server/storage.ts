import { db } from "./db";
import {
  users, questions, mastery, chatHistory, questionAttempts, masteryChallenge,
  type User, type InsertUser, type Question, type InsertQuestion,
  type Mastery, type ChatMessage, type QuestionAttempt, type InsertQuestionAttempt,
  type MasteryChallenge, type InsertMasteryChallenge
} from "@shared/schema";
import { eq, and, desc, sql } from "drizzle-orm";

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

  // Question Attempts (for mastery tracking)
  recordQuestionAttempt(attempt: InsertQuestionAttempt): Promise<QuestionAttempt>;
  getQuestionAttempts(userId: number, section?: string): Promise<QuestionAttempt[]>;
  
  // Mastery Challenges
  getChallengeQuestions(section: string, limit?: number): Promise<Question[]>;
  submitChallenge(challenge: InsertMasteryChallenge): Promise<MasteryChallenge>;
  getMasteryChallenges(userId: number): Promise<MasteryChallenge[]>;
  getMasteryBadges(userId: number): Promise<{ section: string; earnedAt: Date }[]>;
  
  // Mastery Calculation
  calculateSectionMastery(userId: number, section: string): Promise<{ score: number; status: 'mastered' | 'at_risk' | 'in_progress' }>;
  calculateSubsectionMastery(userId: number, section: string, subsection: string): Promise<{ score: number; isAtRisk: boolean }>;
  getChallengeQuestionsFiltered(section: string, courseType?: string, limit?: number): Promise<Question[]>;
  calculateTrackMastery(userId: number, studyTrack: string): Promise<{ sections: { section: string; score: number; status: string; courseType: string }[]; overallScore: number }>;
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
    const [updated] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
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

  // === QUESTION ATTEMPTS ===
  async recordQuestionAttempt(attempt: InsertQuestionAttempt): Promise<QuestionAttempt> {
    const [recorded] = await db.insert(questionAttempts).values(attempt).returning();
    return recorded;
  }

  async getQuestionAttempts(userId: number, section?: string): Promise<QuestionAttempt[]> {
    if (section) {
      return await db.select().from(questionAttempts)
        .where(and(eq(questionAttempts.userId, userId), eq(questionAttempts.section, section)))
        .orderBy(desc(questionAttempts.attemptedAt));
    }
    return await db.select().from(questionAttempts)
      .where(eq(questionAttempts.userId, userId))
      .orderBy(desc(questionAttempts.attemptedAt));
  }

  // === MASTERY CHALLENGES ===
  async getChallengeQuestions(section: string, limit: number = 10): Promise<Question[]> {
    // Get HARD difficulty questions from this section
    const hardQuestions = await db.select().from(questions)
      .where(and(
        eq(questions.section, section),
        eq(questions.difficulty, 'hard')
      ));
    
    // If not enough hard questions, include medium
    if (hardQuestions.length < limit) {
      const mediumQuestions = await db.select().from(questions)
        .where(and(
          eq(questions.section, section),
          eq(questions.difficulty, 'medium')
        ));
      hardQuestions.push(...mediumQuestions);
    }
    
    // Shuffle and take limit
    const shuffled = hardQuestions.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, limit);
  }

  async submitChallenge(challenge: InsertMasteryChallenge): Promise<MasteryChallenge> {
    const [submitted] = await db.insert(masteryChallenge).values(challenge).returning();
    return submitted;
  }

  async getMasteryChallenges(userId: number): Promise<MasteryChallenge[]> {
    return await db.select().from(masteryChallenge)
      .where(eq(masteryChallenge.userId, userId))
      .orderBy(desc(masteryChallenge.attemptedAt));
  }

  async getMasteryBadges(userId: number): Promise<{ section: string; earnedAt: Date }[]> {
    const challenges = await db.select().from(masteryChallenge)
      .where(and(
        eq(masteryChallenge.userId, userId),
        eq(masteryChallenge.badgeEarned, true)
      ));
    
    return challenges.map(c => ({
      section: c.section,
      earnedAt: c.attemptedAt || new Date()
    }));
  }

  // === MASTERY CALCULATION ===
  async calculateSectionMastery(userId: number, section: string): Promise<{ score: number; status: 'mastered' | 'at_risk' | 'in_progress' }> {
    // Get the most recent attempts for this section
    const attempts = await this.getQuestionAttempts(userId, section);
    
    if (attempts.length === 0) {
      return { score: 0, status: 'in_progress' };
    }

    // Calculate percentage correct from recent attempts
    const correctCount = attempts.filter(a => a.isCorrect).length;
    const score = Math.round((correctCount / attempts.length) * 100);

    // Determine status based on thresholds
    let status: 'mastered' | 'at_risk' | 'in_progress';
    if (score >= 80) {
      status = 'mastered';
    } else if (score < 60) {
      status = 'at_risk';
    } else {
      status = 'in_progress';
    }

    return { score, status };
  }

  async calculateSubsectionMastery(userId: number, section: string, subsection: string): Promise<{ score: number; isAtRisk: boolean }> {
    // Get attempts for this specific subsection
    const attempts = await db.select().from(questionAttempts)
      .where(and(
        eq(questionAttempts.userId, userId),
        eq(questionAttempts.section, section),
        eq(questionAttempts.subsection, subsection)
      ))
      .orderBy(desc(questionAttempts.attemptedAt));
    
    if (attempts.length === 0) {
      return { score: 0, isAtRisk: false };
    }

    const correctCount = attempts.filter(a => a.isCorrect).length;
    const score = Math.round((correctCount / attempts.length) * 100);
    
    // At-risk if score < 65% (per user requirement)
    return { score, isAtRisk: score < 65 };
  }

  // Get challenge questions filtered by course type (national/state)
  // STRICT: Only returns HARD difficulty questions - does NOT fall back to medium
  async getChallengeQuestionsFiltered(section: string, courseType?: string, limit: number = 10): Promise<Question[]> {
    // Build base query for HARD difficulty questions ONLY from this section
    let hardQuestions: Question[];
    
    if (courseType) {
      hardQuestions = await db.select().from(questions)
        .where(and(
          eq(questions.section, section),
          eq(questions.difficulty, 'hard'),
          eq(questions.courseType, courseType)
        ));
    } else {
      hardQuestions = await db.select().from(questions)
        .where(and(
          eq(questions.section, section),
          eq(questions.difficulty, 'hard')
        ));
    }
    
    // STRICT: If not enough hard questions, return empty array (caller must handle)
    // Do NOT fall back to medium difficulty
    if (hardQuestions.length < limit) {
      // Return what we have - caller will check if sufficient
      return hardQuestions;
    }
    
    // Shuffle and take limit
    const shuffled = hardQuestions.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, limit);
  }

  // Calculate mastery separately for National (8 sections) vs Texas (7 sections)
  async calculateTrackMastery(userId: number, studyTrack: string): Promise<{
    sections: { section: string; score: number; status: string; courseType: string }[];
    overallScore: number;
  }> {
    // National sections: I through VIII
    const nationalSections = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
    // Texas state sections (different numbering)
    const texasSections = ['TX-I', 'TX-II', 'TX-III', 'TX-IV', 'TX-V', 'TX-VI', 'TX-VII'];
    
    let sectionsToCheck: string[] = [];
    
    if (studyTrack === 'national_only') {
      sectionsToCheck = nationalSections;
    } else if (studyTrack === 'state_only') {
      sectionsToCheck = texasSections;
    } else {
      // Full exam includes both
      sectionsToCheck = [...nationalSections, ...texasSections];
    }
    
    const sectionResults = await Promise.all(
      sectionsToCheck.map(async (section) => {
        const mastery = await this.calculateSectionMastery(userId, section);
        const courseType = section.startsWith('TX') ? 'state' : 'national';
        return {
          section,
          score: mastery.score,
          status: mastery.status,
          courseType,
        };
      })
    );
    
    const totalScore = sectionResults.reduce((sum, s) => sum + s.score, 0);
    const overallScore = sectionResults.length > 0 
      ? Math.round(totalScore / sectionResults.length) 
      : 0;
    
    return {
      sections: sectionResults,
      overallScore,
    };
  }
}

export const storage = new DatabaseStorage();
