import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  displayName: text("display_name"),
  track: text("track").default("salesperson"), // 'salesperson' | 'broker'
  studyTrack: text("study_track").default("full_exam"), // 'full_exam' | 'national_only' | 'state_only'
  learningStyle: text("learning_style"), // 'analyst', 'visionary', 'rapid-fire'
  // Learning Style Discovery Quiz results
  learnerType: text("learner_type"), // 'visual' | 'auditory' | 'kinesthetic'
  learnerHurdle: text("learner_hurdle"), // 'terms' | 'math' | 'timelines'
  learnerMethod: text("learner_method"), // 'metaphors' | 'logic' | 'repetition'
  onboardingComplete: boolean("onboarding_complete").default(false),
  examDate: timestamp("exam_date"),
  baselineConfidence: jsonb("baseline_confidence"), // { law: 5, ethics: 8, ... }
  trophies: jsonb("trophies").default('{}'), // { "human-calculator": "2024-12-24T00:00:00Z", ... }
  createdAt: timestamp("created_at").defaultNow(),
});

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  sourceId: text("source_id").unique(), // e.g., 'nat_166' - UNIQUE to prevent duplicates
  section: text("section"), // e.g., 'II' (Pearson Section)
  subsection: text("subsection"), // e.g., 'A'
  courseType: text("course_type"), // 'national' | 'state'
  topic: text("topic"),
  subtopic: text("subtopic"),
  questionText: text("question_text").notNull(),
  options: jsonb("options").notNull(), // { a: "...", b: "...", c: "...", d: "..." }
  correctAnswer: text("correct_answer").notNull(), // 'a', 'b', 'c', 'd'
  explanation: text("explanation"),
  cognitiveLevel: text("cognitive_level"), // 'knowledge', 'application', 'analysis'
  difficulty: text("difficulty"),
  caseStudy: boolean("case_study").default(false),
});

export const mastery = pgTable("mastery", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(), // FK to users.id
  section: text("section").notNull(),
  subsection: text("subsection"),
  score: integer("score").default(0), // 0-100
  lastActive: timestamp("last_active").defaultNow(),
});

export const chatHistory = pgTable("chat_history", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(), // FK to users.id
  role: text("role").notNull(), // 'user' | 'assistant'
  content: text("content").notNull(),
  context: text("context"), // e.g., related question ID
  timestamp: timestamp("timestamp").defaultNow(),
});

// Track each question attempt for mastery calculation
export const questionAttempts = pgTable("question_attempts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  questionId: integer("question_id").notNull(),
  section: text("section").notNull(),
  subsection: text("subsection"),
  topic: text("topic"), // Track topic for pattern analysis
  selectedAnswer: text("selected_answer").notNull(),
  isCorrect: boolean("is_correct").notNull(),
  confidence: integer("confidence"), // 1-5 scale for spaced repetition
  attemptedAt: timestamp("attempted_at").defaultNow(),
});

// Spaced repetition scheduling for questions
export const spacedRepetition = pgTable("spaced_repetition", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  questionId: integer("question_id").notNull(),
  topic: text("topic"),
  repetitionLevel: integer("repetition_level").default(0), // 0-6+ levels
  nextReviewDate: timestamp("next_review_date").notNull(),
  lastReviewDate: timestamp("last_review_date"),
  consecutiveCorrect: integer("consecutive_correct").default(0),
});

// Track topic-level pattern analysis for Socratic mentor
export const topicPatterns = pgTable("topic_patterns", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  topic: text("topic").notNull(),
  missCount: integer("miss_count").default(0),
  hitCount: integer("hit_count").default(0),
  lastMissedAt: timestamp("last_missed_at"),
  commonMistakes: jsonb("common_mistakes"), // Array of { selectedAnswer, count }
});

// Weekly accuracy snapshots for Watchdog trend detection
export const weeklyAccuracy = pgTable("weekly_accuracy", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  weekStart: timestamp("week_start").notNull(),
  totalAttempts: integer("total_attempts").default(0),
  correctAttempts: integer("correct_attempts").default(0),
  accuracyPercent: integer("accuracy_percent").default(0),
});

// Adaptive difficulty tracking per subtopic (Levels 1-3)
export const subtopicDifficulty = pgTable("subtopic_difficulty", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  section: text("section").notNull(),
  subsection: text("subsection"),
  subtopic: text("subtopic"),
  difficultyLevel: integer("difficulty_level").default(1), // 1-3
  consecutiveCorrect: integer("consecutive_correct").default(0),
  consecutiveWrong: integer("consecutive_wrong").default(0),
  lastUpdated: timestamp("last_updated").defaultNow(),
});

// Track mastery challenges and badges
export const masteryChallenge = pgTable("mastery_challenge", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  section: text("section").notNull(),
  score: integer("score").notNull(), // percentage 0-100
  passed: boolean("passed").notNull().default(false), // >= 80%
  badgeEarned: boolean("badge_earned").notNull().default(false),
  questionIds: jsonb("question_ids").notNull(), // array of question IDs used
  answers: jsonb("answers"), // { questionId: selectedAnswer }
  attemptedAt: timestamp("attempted_at").defaultNow(),
});

// === RELATIONS ===
export const usersRelations = relations(users, ({ many }) => ({
  mastery: many(mastery),
  chats: many(chatHistory),
  questionAttempts: many(questionAttempts),
  masteryChallenges: many(masteryChallenge),
}));

export const questionAttemptsRelations = relations(questionAttempts, ({ one }) => ({
  user: one(users, {
    fields: [questionAttempts.userId],
    references: [users.id],
  }),
  question: one(questions, {
    fields: [questionAttempts.questionId],
    references: [questions.id],
  }),
}));

export const masteryChallengeRelations = relations(masteryChallenge, ({ one }) => ({
  user: one(users, {
    fields: [masteryChallenge.userId],
    references: [users.id],
  }),
}));

export const masteryRelations = relations(mastery, ({ one }) => ({
  user: one(users, {
    fields: [mastery.userId],
    references: [users.id],
  }),
}));

export const chatHistoryRelations = relations(chatHistory, ({ one }) => ({
  user: one(users, {
    fields: [chatHistory.userId],
    references: [users.id],
  }),
}));

// === BASE SCHEMAS ===
export const insertUserSchema = createInsertSchema(users)
  .omit({ id: true, createdAt: true })
  .extend({
    examDate: z.string().or(z.date()).nullable().optional()
      .transform(val => val ? (typeof val === 'string' ? new Date(val) : val) : undefined),
  });
export const insertQuestionSchema = createInsertSchema(questions).omit({ id: true });
export const insertMasterySchema = createInsertSchema(mastery).omit({ id: true, lastActive: true });
export const insertChatSchema = createInsertSchema(chatHistory).omit({ id: true, timestamp: true });
export const insertQuestionAttemptSchema = createInsertSchema(questionAttempts).omit({ id: true, attemptedAt: true });
export const insertMasteryChallengeSchema = createInsertSchema(masteryChallenge).omit({ id: true, attemptedAt: true });
export const insertSpacedRepetitionSchema = createInsertSchema(spacedRepetition).omit({ id: true });
export const insertTopicPatternSchema = createInsertSchema(topicPatterns).omit({ id: true });
export const insertWeeklyAccuracySchema = createInsertSchema(weeklyAccuracy).omit({ id: true });
export const insertSubtopicDifficultySchema = createInsertSchema(subtopicDifficulty).omit({ id: true, lastUpdated: true });

// === EXPLICIT API CONTRACT TYPES ===
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Question = typeof questions.$inferSelect;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;

export type Mastery = typeof mastery.$inferSelect;
export type ChatMessage = typeof chatHistory.$inferSelect;
export type QuestionAttempt = typeof questionAttempts.$inferSelect;
export type InsertQuestionAttempt = z.infer<typeof insertQuestionAttemptSchema>;
export type MasteryChallenge = typeof masteryChallenge.$inferSelect;
export type InsertMasteryChallenge = z.infer<typeof insertMasteryChallengeSchema>;
export type SpacedRepetition = typeof spacedRepetition.$inferSelect;
export type InsertSpacedRepetition = z.infer<typeof insertSpacedRepetitionSchema>;
export type TopicPattern = typeof topicPatterns.$inferSelect;
export type InsertTopicPattern = z.infer<typeof insertTopicPatternSchema>;
export type WeeklyAccuracy = typeof weeklyAccuracy.$inferSelect;
export type SubtopicDifficulty = typeof subtopicDifficulty.$inferSelect;
export type InsertSubtopicDifficulty = z.infer<typeof insertSubtopicDifficultySchema>;

// Mastery status types with new thresholds
export type MasteryStatus = 'mastered' | 'proficient' | 'developing' | 'needs_attention';

// Spaced repetition interval map (days)
export const SPACED_REPETITION_INTERVALS: Record<number, number> = {
  0: 3,   // First review: 3 days
  1: 7,   // Second: 1 week
  2: 14,  // Third: 2 weeks
  3: 30,  // Fourth: 1 month
  4: 60,  // Fifth: 2 months
  5: 90,  // Sixth: 3 months
  6: 180, // 6+ months
};

export type CreateUserRequest = InsertUser;
export type UpdateUserRequest = Partial<InsertUser>;

export type ChatRequest = {
  userId: number;
  message: string;
  context?: string; // e.g. question ID
};

export type ChatResponse = {
  response: string;
  history: ChatMessage[];
};

export type DashboardStats = {
  readiness: number; // 0-100
  heatMap: { section: string; score: number; status: 'green' | 'amber' | 'red' }[];
  masteredCount: number;
};
