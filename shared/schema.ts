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
  examDate: timestamp("exam_date"),
  baselineConfidence: jsonb("baseline_confidence"), // { law: 5, ethics: 8, ... }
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

// === RELATIONS ===
export const usersRelations = relations(users, ({ many }) => ({
  mastery: many(mastery),
  chats: many(chatHistory),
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

// === EXPLICIT API CONTRACT TYPES ===
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Question = typeof questions.$inferSelect;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;

export type Mastery = typeof mastery.$inferSelect;
export type ChatMessage = typeof chatHistory.$inferSelect;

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
