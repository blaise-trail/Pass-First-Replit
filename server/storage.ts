import { db } from "./db";
import {
  users, questions, mastery, chatHistory, questionAttempts, masteryChallenge,
  spacedRepetition, topicPatterns, weeklyAccuracy, subtopicDifficulty,
  type User, type InsertUser, type Question, type InsertQuestion,
  type Mastery, type ChatMessage, type QuestionAttempt, type InsertQuestionAttempt,
  type MasteryChallenge, type InsertMasteryChallenge, type MasteryStatus,
  type TopicPattern, type WeeklyAccuracy, type SubtopicDifficulty,
  SPACED_REPETITION_INTERVALS
} from "@shared/schema";
import { eq, and, desc, sql, gte, lte, isNull } from "drizzle-orm";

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
  
  // Mastery Calculation (New thresholds: mastered/proficient/developing/needs_attention)
  calculateSectionMastery(userId: number, section: string): Promise<{ score: number; status: MasteryStatus }>;
  calculateSubsectionMastery(userId: number, section: string, subsection: string): Promise<{ score: number; isAtRisk: boolean }>;
  getChallengeQuestionsFiltered(section: string, courseType?: string, limit?: number): Promise<Question[]>;
  calculateTrackMastery(userId: number, studyTrack: string): Promise<{ sections: { section: string; score: number; status: string; courseType: string }[]; overallScore: number }>;
  
  // Spaced Repetition
  getNextReviewDate(userId: number, questionId: number, isCorrect: boolean, confidence: number): Promise<Date>;
  getDueReviewQuestions(userId: number): Promise<Question[]>;
  
  // Watchdog - Trend Detection
  checkDeclineTrend(userId: number): Promise<{ hasDecliningTrend: boolean; dropPercent: number }>;
  updateWeeklyAccuracy(userId: number): Promise<void>;
  
  // Pattern Analysis for Socratic Mentor
  getTopicPattern(userId: number, topic: string): Promise<TopicPattern | undefined>;
  updateTopicPattern(userId: number, topic: string, isCorrect: boolean, selectedAnswer?: string): Promise<TopicPattern>;
  getFrequentlyMissedTopics(userId: number, minMisses?: number): Promise<TopicPattern[]>;
  
  // True Question Mastery (consecutive_correct >= 2)
  getTrueMasteredQuestionCount(userId: number): Promise<number>;
  
  // Update spaced repetition and check if question just became mastered (consecutive went 1 -> 2)
  updateSpacedRepetitionAndCheckMastery(userId: number, questionId: number, isCorrect: boolean): Promise<boolean>;
  
  // Activity History - Get question count per day for last 7 days
  getLast7DaysActivity(userId: number): Promise<{ date: string; count: number }[]>;
  
  // Daily Challenge - Get random questions (limit 5 for daily)
  getDailyChallengeQuestions(userId: number, limit?: number): Promise<Question[]>;
  
  // Trophies
  unlockTrophy(userId: number, trophyId: string): Promise<User>;
  
  // Adaptive Difficulty (Invisible Hand)
  getSubtopicDifficulty(userId: number, section: string, subsection?: string): Promise<SubtopicDifficulty | undefined>;
  updateSubtopicDifficulty(userId: number, section: string, subsection: string | null, isCorrect: boolean): Promise<{ newLevel: number; triggerHint: boolean }>;
  getQuestionsWithDifficulty(section: string, difficultyLevel: number, limit?: number): Promise<Question[]>;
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

  async unlockTrophy(userId: number, trophyId: string): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");
    
    // Handle null or invalid trophies safely
    let currentTrophies: Record<string, string> = {};
    if (user.trophies && typeof user.trophies === 'object') {
      currentTrophies = user.trophies as Record<string, string>;
    }
    
    // Only add if not already earned
    if (!currentTrophies[trophyId]) {
      currentTrophies[trophyId] = new Date().toISOString();
    }
    
    const [updated] = await db.update(users)
      .set({ trophies: currentTrophies })
      .where(eq(users.id, userId))
      .returning();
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

  // === MASTERY CALCULATION (New Thresholds) ===
  // Mastered: ≥90%, Proficient: 75-89%, Developing: 60-74%, Needs Attention: <60%
  async calculateSectionMastery(userId: number, section: string): Promise<{ score: number; status: 'mastered' | 'proficient' | 'developing' | 'needs_attention' }> {
    // Get the most recent attempts for this section
    const attempts = await this.getQuestionAttempts(userId, section);
    
    if (attempts.length === 0) {
      return { score: 0, status: 'needs_attention' };
    }

    // Calculate percentage correct from recent attempts
    const correctCount = attempts.filter(a => a.isCorrect).length;
    const score = Math.round((correctCount / attempts.length) * 100);

    // New mastery thresholds per user requirement
    let status: 'mastered' | 'proficient' | 'developing' | 'needs_attention';
    if (score >= 90) {
      status = 'mastered';
    } else if (score >= 75) {
      status = 'proficient';
    } else if (score >= 60) {
      status = 'developing';
    } else {
      status = 'needs_attention';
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

  // === SPACED REPETITION ===
  // Intervals: 0->3d, 1->7d, 2->14d, 3->30d, 4->60d, 5->90d, 6+->180d
  // If confidence <=2, force 1-day review
  async getNextReviewDate(userId: number, questionId: number, isCorrect: boolean, confidence: number): Promise<Date> {
    // Get current repetition record
    const [existing] = await db.select().from(spacedRepetition)
      .where(and(
        eq(spacedRepetition.userId, userId),
        eq(spacedRepetition.questionId, questionId)
      ));
    
    let level = existing?.repetitionLevel || 0;
    let consecutive = existing?.consecutiveCorrect || 0;
    
    if (isCorrect) {
      level = Math.min(level + 1, 6);
      consecutive++;
    } else {
      // Reset on wrong answer
      level = 0;
      consecutive = 0;
    }
    
    // Calculate next review date
    let daysUntilReview: number;
    
    // Low confidence override - force 1-day review
    if (confidence <= 2) {
      daysUntilReview = 1;
    } else {
      daysUntilReview = SPACED_REPETITION_INTERVALS[Math.min(level, 6)] || 180;
    }
    
    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + daysUntilReview);
    
    // Update or insert record
    if (existing) {
      await db.update(spacedRepetition)
        .set({
          repetitionLevel: level,
          nextReviewDate: nextReview,
          lastReviewDate: new Date(),
          consecutiveCorrect: consecutive,
        })
        .where(eq(spacedRepetition.id, existing.id));
    } else {
      await db.insert(spacedRepetition).values({
        userId,
        questionId,
        repetitionLevel: level,
        nextReviewDate: nextReview,
        lastReviewDate: new Date(),
        consecutiveCorrect: consecutive,
      });
    }
    
    return nextReview;
  }

  async getDueReviewQuestions(userId: number): Promise<Question[]> {
    const now = new Date();
    const dueItems = await db.select().from(spacedRepetition)
      .where(and(
        eq(spacedRepetition.userId, userId),
        lte(spacedRepetition.nextReviewDate, now)
      ));
    
    if (dueItems.length === 0) return [];
    
    const questionIds = dueItems.map(item => item.questionId);
    const dueQuestions = await Promise.all(
      questionIds.map(id => this.getQuestion(id))
    );
    
    return dueQuestions.filter((q): q is Question => q !== undefined);
  }

  // === WATCHDOG - TREND DETECTION ===
  // Alert if accuracy drops >10% in a week
  async checkDeclineTrend(userId: number): Promise<{ hasDecliningTrend: boolean; dropPercent: number }> {
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    // Get last week's accuracy
    const lastWeekAttempts = await db.select().from(questionAttempts)
      .where(and(
        eq(questionAttempts.userId, userId),
        gte(questionAttempts.attemptedAt, oneWeekAgo)
      ));
    
    // Get previous week's accuracy
    const prevWeekAttempts = await db.select().from(questionAttempts)
      .where(and(
        eq(questionAttempts.userId, userId),
        gte(questionAttempts.attemptedAt, twoWeeksAgo),
        lte(questionAttempts.attemptedAt, oneWeekAgo)
      ));
    
    if (prevWeekAttempts.length < 5 || lastWeekAttempts.length < 5) {
      // Not enough data
      return { hasDecliningTrend: false, dropPercent: 0 };
    }
    
    const prevAccuracy = (prevWeekAttempts.filter(a => a.isCorrect).length / prevWeekAttempts.length) * 100;
    const lastAccuracy = (lastWeekAttempts.filter(a => a.isCorrect).length / lastWeekAttempts.length) * 100;
    
    const dropPercent = Math.round(prevAccuracy - lastAccuracy);
    
    return {
      hasDecliningTrend: dropPercent > 10,
      dropPercent,
    };
  }

  async updateWeeklyAccuracy(userId: number): Promise<void> {
    const weekStart = new Date();
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Start of current week
    
    // Get all attempts this week
    const attempts = await db.select().from(questionAttempts)
      .where(and(
        eq(questionAttempts.userId, userId),
        gte(questionAttempts.attemptedAt, weekStart)
      ));
    
    const totalAttempts = attempts.length;
    const correctAttempts = attempts.filter(a => a.isCorrect).length;
    const accuracyPercent = totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;
    
    // Upsert weekly record
    const [existing] = await db.select().from(weeklyAccuracy)
      .where(and(
        eq(weeklyAccuracy.userId, userId),
        eq(weeklyAccuracy.weekStart, weekStart)
      ));
    
    if (existing) {
      await db.update(weeklyAccuracy)
        .set({ totalAttempts, correctAttempts, accuracyPercent })
        .where(eq(weeklyAccuracy.id, existing.id));
    } else {
      await db.insert(weeklyAccuracy).values({
        userId,
        weekStart,
        totalAttempts,
        correctAttempts,
        accuracyPercent,
      });
    }
  }

  // === PATTERN ANALYSIS FOR SOCRATIC MENTOR ===
  async getTopicPattern(userId: number, topic: string): Promise<TopicPattern | undefined> {
    const [pattern] = await db.select().from(topicPatterns)
      .where(and(
        eq(topicPatterns.userId, userId),
        eq(topicPatterns.topic, topic)
      ));
    return pattern;
  }

  async updateTopicPattern(userId: number, topic: string, isCorrect: boolean, selectedAnswer?: string): Promise<TopicPattern> {
    const existing = await this.getTopicPattern(userId, topic);
    
    if (existing) {
      const updates: Partial<TopicPattern> = {};
      
      if (isCorrect) {
        updates.hitCount = (existing.hitCount || 0) + 1;
      } else {
        updates.missCount = (existing.missCount || 0) + 1;
        updates.lastMissedAt = new Date();
        
        // Track common mistakes
        if (selectedAnswer) {
          const mistakes = (existing.commonMistakes as { answer: string; count: number }[]) || [];
          const idx = mistakes.findIndex(m => m.answer === selectedAnswer);
          if (idx >= 0) {
            mistakes[idx].count++;
          } else {
            mistakes.push({ answer: selectedAnswer, count: 1 });
          }
          updates.commonMistakes = mistakes;
        }
      }
      
      const [updated] = await db.update(topicPatterns)
        .set(updates)
        .where(eq(topicPatterns.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(topicPatterns).values({
        userId,
        topic,
        hitCount: isCorrect ? 1 : 0,
        missCount: isCorrect ? 0 : 1,
        lastMissedAt: isCorrect ? undefined : new Date(),
        commonMistakes: selectedAnswer && !isCorrect ? [{ answer: selectedAnswer, count: 1 }] : [],
      }).returning();
      return created;
    }
  }

  async getFrequentlyMissedTopics(userId: number, minMisses: number = 3): Promise<TopicPattern[]> {
    const patterns = await db.select().from(topicPatterns)
      .where(and(
        eq(topicPatterns.userId, userId),
        gte(topicPatterns.missCount, minMisses)
      ))
      .orderBy(desc(topicPatterns.missCount));
    return patterns;
  }

  // === TRUE QUESTION MASTERY ===
  // Count individual questions where consecutive_correct >= 2
  // This represents questions the user has truly mastered through repeated correct answers
  async getTrueMasteredQuestionCount(userId: number): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(spacedRepetition)
      .where(and(
        eq(spacedRepetition.userId, userId),
        gte(spacedRepetition.consecutiveCorrect, 2)
      ));
    // Coerce to number since SQL count() may return string in some drivers
    return Number(result[0]?.count) || 0;
  }
  
  // Update spaced repetition tracking and check if question just became mastered
  // Returns true if consecutive_correct went from 1 to 2 (just achieved mastery)
  // This function reuses the same logic as getNextReviewDate with default confidence=3
  async updateSpacedRepetitionAndCheckMastery(userId: number, questionId: number, isCorrect: boolean): Promise<boolean> {
    // Get current repetition record
    const [existing] = await db.select().from(spacedRepetition)
      .where(and(
        eq(spacedRepetition.userId, userId),
        eq(spacedRepetition.questionId, questionId)
      ));
    
    const previousConsecutive = existing?.consecutiveCorrect || 0;
    let level = existing?.repetitionLevel || 0;
    let consecutive = previousConsecutive;
    
    if (isCorrect) {
      level = Math.min(level + 1, 6);
      consecutive++;
    } else {
      // Reset on wrong answer (same as getNextReviewDate)
      level = 0;
      consecutive = 0;
    }
    
    // Calculate next review date using same intervals as getNextReviewDate
    // Default confidence = 3 for challenge mode (no confidence override)
    const daysUntilReview = SPACED_REPETITION_INTERVALS[Math.min(level, 6)] || 3;
    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + daysUntilReview);
    
    if (existing) {
      await db.update(spacedRepetition)
        .set({
          repetitionLevel: level,
          nextReviewDate: nextReview,
          lastReviewDate: new Date(),
          consecutiveCorrect: consecutive,
        })
        .where(eq(spacedRepetition.id, existing.id));
    } else {
      await db.insert(spacedRepetition).values({
        userId,
        questionId,
        repetitionLevel: level,
        nextReviewDate: nextReview,
        lastReviewDate: new Date(),
        consecutiveCorrect: consecutive,
      });
    }
    
    // Return true if question just achieved mastery (went from 1 to 2 consecutive correct)
    return previousConsecutive === 1 && consecutive === 2;
  }
  
  // === ACTIVITY HISTORY - LAST 7 DAYS ===
  async getLast7DaysActivity(userId: number): Promise<{ date: string; count: number }[]> {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6); // Include today
    sevenDaysAgo.setHours(0, 0, 0, 0);
    
    // Get all attempts in last 7 days
    const attempts = await db.select().from(questionAttempts)
      .where(and(
        eq(questionAttempts.userId, userId),
        gte(questionAttempts.attemptedAt, sevenDaysAgo)
      ));
    
    // Group by date
    const activityByDate = new Map<string, number>();
    
    // Initialize all 7 days with 0
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i)); // Go from 6 days ago to today
      const dateStr = date.toISOString().split('T')[0];
      activityByDate.set(dateStr, 0);
    }
    
    // Count attempts per day
    attempts.forEach(attempt => {
      if (attempt.attemptedAt) {
        const dateStr = new Date(attempt.attemptedAt).toISOString().split('T')[0];
        activityByDate.set(dateStr, (activityByDate.get(dateStr) || 0) + 1);
      }
    });
    
    // Convert to array sorted by date
    return Array.from(activityByDate.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, count]) => ({ date, count }));
  }
  
  // === DAILY CHALLENGE - RANDOM QUESTIONS WITH WEAKNESS BOOST ===
  async getDailyChallengeQuestions(userId: number, limit: number = 5): Promise<Question[]> {
    // Get user to check their track
    const user = await this.getUser(userId);
    
    // Get all questions
    const allQuestions = await db.select().from(questions);
    
    // Filter based on user's track
    let filteredQuestions = allQuestions.filter(q => {
      // Filter Section VII for salesperson track
      if (user?.track === 'salesperson' && q.section === 'VII') return false;
      
      // Filter based on study track
      if (user?.studyTrack === 'national_only' && q.courseType === 'state') return false;
      if (user?.studyTrack === 'state_only' && q.courseType === 'national') return false;
      
      return true;
    });
    
    // === WEAKNESS BOOST LOGIC ===
    // Get user's section mastery scores
    const studyTrack = user?.studyTrack || 'full';
    const trackMastery = await this.calculateTrackMastery(userId, studyTrack);
    
    // Find weak sections (below 30% readiness)
    const weakSections = new Set<string>();
    trackMastery.sections.forEach(s => {
      if (s.score < 30) {
        weakSections.add(s.section);
      }
    });
    
    // If there are weak sections, boost their weight (3x more likely to appear)
    const WEAK_SECTION_WEIGHT = 3;
    
    // Create weighted array - weak section questions appear multiple times
    let weightedQuestions: typeof filteredQuestions = [];
    filteredQuestions.forEach(q => {
      if (q.section && weakSections.has(q.section)) {
        // Add weak section questions multiple times for higher weight
        for (let i = 0; i < WEAK_SECTION_WEIGHT; i++) {
          weightedQuestions.push(q);
        }
      } else {
        weightedQuestions.push(q);
      }
    });
    
    // Shuffle weighted array and select unique questions
    const shuffled = weightedQuestions.sort(() => Math.random() - 0.5);
    
    // Take unique questions up to limit
    const selectedIds = new Set<number>();
    const result: Question[] = [];
    for (const q of shuffled) {
      if (!selectedIds.has(q.id)) {
        selectedIds.add(q.id);
        result.push(q);
        if (result.length >= limit) break;
      }
    }
    
    return result;
  }

  // === ADAPTIVE DIFFICULTY (Invisible Hand) ===
  
  async getSubtopicDifficulty(userId: number, section: string, subsection?: string): Promise<SubtopicDifficulty | undefined> {
    // Explicitly handle null vs non-null subsection to avoid matching wrong records
    const conditions = subsection 
      ? and(
          eq(subtopicDifficulty.userId, userId),
          eq(subtopicDifficulty.section, section),
          eq(subtopicDifficulty.subsection, subsection)
        )
      : and(
          eq(subtopicDifficulty.userId, userId),
          eq(subtopicDifficulty.section, section),
          isNull(subtopicDifficulty.subsection)
        );
    
    const [result] = await db.select()
      .from(subtopicDifficulty)
      .where(conditions);
    
    return result;
  }

  async updateSubtopicDifficulty(
    userId: number, 
    section: string, 
    subsection: string | null, 
    isCorrect: boolean
  ): Promise<{ newLevel: number; triggerHint: boolean }> {
    // Get or create the difficulty record
    let record = await this.getSubtopicDifficulty(userId, section, subsection || undefined);
    
    if (!record) {
      // Create new record with default level 1
      const [newRecord] = await db.insert(subtopicDifficulty).values({
        userId,
        section,
        subsection,
        difficultyLevel: 1,
        consecutiveCorrect: 0,
        consecutiveWrong: 0,
      }).returning();
      record = newRecord;
    }
    
    let newLevel = record.difficultyLevel || 1;
    let triggerHint = false;
    let consecutiveCorrect = record.consecutiveCorrect || 0;
    let consecutiveWrong = record.consecutiveWrong || 0;
    
    if (isCorrect) {
      consecutiveCorrect++;
      consecutiveWrong = 0;
      
      // Streak Up: 3 consecutive correct = level up (max 3)
      if (consecutiveCorrect >= 3 && newLevel < 3) {
        newLevel++;
        consecutiveCorrect = 0; // Reset streak after level up
      }
    } else {
      consecutiveWrong++;
      consecutiveCorrect = 0;
      
      // Safety Net: 2 consecutive wrong = level down + trigger hint
      if (consecutiveWrong >= 2 && newLevel > 1) {
        newLevel--;
        consecutiveWrong = 0; // Reset streak after level down
        triggerHint = true;
      } else if (consecutiveWrong >= 2) {
        // Already at level 1, still trigger hint
        triggerHint = true;
        consecutiveWrong = 0;
      }
    }
    
    // Update the record
    await db.update(subtopicDifficulty)
      .set({
        difficultyLevel: newLevel,
        consecutiveCorrect,
        consecutiveWrong,
        lastUpdated: new Date(),
      })
      .where(eq(subtopicDifficulty.id, record.id));
    
    return { newLevel, triggerHint };
  }

  async getQuestionsWithDifficulty(section: string, difficultyLevel: number, limit: number = 10): Promise<Question[]> {
    // Map difficulty level to cognitive levels
    // Level 1 = knowledge, Level 2 = application, Level 3 = analysis
    const cognitiveMap: Record<number, string[]> = {
      1: ['knowledge'],
      2: ['knowledge', 'application'],
      3: ['application', 'analysis'],
    };
    
    const targetCognitive = cognitiveMap[difficultyLevel] || ['knowledge', 'application'];
    
    // Get questions from the section, prioritizing by cognitive level
    const allQuestions = await db.select()
      .from(questions)
      .where(eq(questions.section, section));
    
    // Sort by cognitive level match and shuffle within groups
    const sorted = allQuestions.sort((a, b) => {
      const aMatch = targetCognitive.includes(a.cognitiveLevel || 'knowledge') ? 1 : 0;
      const bMatch = targetCognitive.includes(b.cognitiveLevel || 'knowledge') ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch; // Prioritize matching cognitive level
      return Math.random() - 0.5; // Random within group
    });
    
    return sorted.slice(0, limit);
  }
}

export const storage = new DatabaseStorage();
