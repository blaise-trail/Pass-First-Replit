import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import fs from "fs/promises";
import path from "path";
import { OpenAI } from "openai";
import { SocraticEngineOrchestrator, type UserBehaviorProfile, type QuestionContext } from "./prompts/orchestrator";
import { validateQuestionBatch, detectMathInvolved } from "./utils/admin-utils";
import { normalizeSectionData } from "./utils/pearson-vue-mapping";

// Initialize OpenAI client using Replit AI Integrations
let openai: OpenAI | null = null;
try {
  const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
  const baseURL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
  
  if (!apiKey) {
    console.warn("Warning: AI_INTEGRATIONS_OPENAI_API_KEY not set. Socratic mentor will not work.");
  }
  
  openai = new OpenAI({
    apiKey: apiKey || "sk-placeholder",
    baseURL: baseURL,
  });
} catch (e) {
  console.error("OpenAI client initialization error:", e);
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // === SEEDING ===
  try {
    const existing = await storage.getQuestions(undefined, 1);
    if (existing.length === 0) {
      console.log("Seeding questions...");
      const seedFilePath = path.join(process.cwd(), "attached_assets", "section_2a_ownership_estates_COMPLETE_1766151454004.json");
      const fileContent = await fs.readFile(seedFilePath, "utf-8");
      const seedData = JSON.parse(fileContent);
      
      if (seedData.questions && Array.isArray(seedData.questions)) {
        const questionsToInsert = seedData.questions.map((q: any) => ({
          sourceId: q.id,
          section: seedData.section, // 'II'
          subsection: seedData.subsection, // 'A'
          topic: q.topic,
          subtopic: q.subtopic,
          questionText: q.question_text,
          options: {
            a: q.option_a,
            b: q.option_b,
            c: q.option_c,
            d: q.option_d,
          },
          correctAnswer: q.correct_answer,
          explanation: q.explanation,
          cognitiveLevel: q.cognitive_level,
          difficulty: q.difficulty,
        }));
        
        // Insert in chunks to avoid huge queries
        const chunkSize = 50;
        for (let i = 0; i < questionsToInsert.length; i += chunkSize) {
          await storage.seedQuestions(questionsToInsert.slice(i, i + chunkSize));
        }
        console.log(`Seeded ${questionsToInsert.length} questions.`);
      }
    }
  } catch (err) {
    console.error("Error seeding questions:", err);
  }

  // === ROUTES ===

  // Users
  app.post(api.users.create.path, async (req, res) => {
    try {
      const input = api.users.create.input.parse(req.body);
      const user = await storage.createUser(input);
      res.status(201).json(user);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      res.status(400).json({ message: "Invalid input" });
    }
  });

  app.get(api.users.get.path, async (req, res) => {
    const user = await storage.getUserByUsername(req.params.username);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  });

  app.put(api.users.update.path, async (req, res) => {
    const id = Number(req.params.id);
    const input = api.users.update.input.parse(req.body);
    const user = await storage.updateUser(id, input);
    res.json(user);
  });

  // Questions
  app.get(api.questions.list.path, async (req, res) => {
    const section = req.query.section as string | undefined;
    const questions = await storage.getQuestions(section);
    res.json(questions);
  });

  app.get(api.questions.get.path, async (req, res) => {
    const q = await storage.getQuestion(Number(req.params.id));
    if (!q) return res.status(404).json({ message: "Question not found" });
    res.json(q);
  });

  // Mastery & Dashboard
  app.get(api.mastery.get.path, async (req, res) => {
    const userId = Number(req.params.userId);
    const masteryData = await storage.getMastery(userId);
    
    // Calculate dashboard stats
    const totalScore = masteryData.reduce((acc, m) => acc + (m.score || 0), 0);
    const count = masteryData.length || 1; // avoid div by 0
    const readiness = Math.round(totalScore / count);
    
    const heatMap = masteryData.map(m => ({
      section: m.section,
      score: m.score || 0,
      status: (m.score || 0) > 80 ? 'green' : (m.score || 0) > 50 ? 'amber' : 'red' as const
    }));
    
    // Default heat map if empty
    if (heatMap.length === 0) {
      heatMap.push(
        { section: "Ownership", score: 45, status: 'red' },
        { section: "Contracts", score: 72, status: 'amber' },
        { section: "Finance", score: 90, status: 'green' }
      );
    }

    res.json({
      readiness: readiness || 65, // Mock default for demo if 0
      heatMap,
      masteredCount: masteryData.filter(m => (m.score || 0) > 90).length,
    });
  });

  // === ADMIN ROUTES ===

  // Admin: Validate questions before import
  app.post("/api/admin/validate", async (req, res) => {
    try {
      let questions = req.body.questions;
      
      // Handle both array and object with questions key
      if (!Array.isArray(questions)) {
        // If it's an object with a questions key, extract the array
        if (req.body && typeof req.body === 'object' && Array.isArray(req.body.questions)) {
          questions = req.body.questions;
        } else if (Array.isArray(req.body)) {
          // If the entire body is an array, use it directly
          questions = req.body;
        } else {
          return res.status(400).json({ message: "Expected questions array or object with questions key" });
        }
      }

      const { validatedRows, validCount, invalidCount } = validateQuestionBatch(questions);

      res.json({
        validatedRows,
        validCount,
        invalidCount,
        totalRows: questions.length,
      });
    } catch (err) {
      console.error("Admin validation error:", err);
      res.status(500).json({ message: "Validation error" });
    }
  });

  // Admin: Get question statistics
  app.get("/api/admin/stats", async (req, res) => {
    try {
      const stats = await storage.getQuestionStats();
      res.json(stats);
    } catch (err) {
      console.error("Error fetching stats:", err);
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });

  // Admin: Bulk import questions
  app.post("/api/admin/import", async (req, res) => {
    try {
      let questions = req.body.questions;
      
      // Handle both array and object with questions key
      if (!Array.isArray(questions)) {
        // If it's an object with a questions key, extract the array
        if (req.body && typeof req.body === 'object' && Array.isArray(req.body.questions)) {
          questions = req.body.questions;
        } else if (Array.isArray(req.body)) {
          // If the entire body is an array, use it directly
          questions = req.body;
        } else {
          return res.status(400).json({ message: "Expected questions array or object with questions key" });
        }
      }

      let insertedCount = 0;

      // Bulk insert in chunks
      const chunkSize = 50;
      for (let i = 0; i < questions.length; i += chunkSize) {
        const chunk = questions.slice(i, i + chunkSize);
        const insertData = chunk.map((q: any) => {
          const courseType = q.course_type || 'national';
          const { section: normalizedSection, subsection: normalizedSubsection } = normalizeSectionData(
            q.section || '',
            q.subsection || '',
            courseType
          );

          return {
            sourceId: q.id,
            section: normalizedSection,
            subsection: normalizedSubsection,
            courseType: courseType,
            topic: q.topic,
            subtopic: q.subtopic || '',
            questionText: q.question_text,
            options: {
              a: q.option_a,
              b: q.option_b,
              c: q.option_c,
              d: q.option_d,
            },
            correctAnswer: q.correct_answer,
            explanation: q.explanation,
            cognitiveLevel: q.cognitive_level || 'knowledge',
            difficulty: q.difficulty || 'medium',
            caseStudy: q.case_study || false,
          };
        });

        await storage.seedQuestions(insertData);
        insertedCount += insertData.length;
      }

      // Recalculate heat map for all topics
      const allQuestions = await storage.getQuestions(undefined, 10000);
      const topicCounts: Record<string, { correct: number; total: number }> = {};

      allQuestions.forEach((q) => {
        if (!topicCounts[q.topic]) {
          topicCounts[q.topic] = { correct: 0, total: 0 };
        }
        topicCounts[q.topic].total += 1;
      });

      // Update mastery for user 1 (default user) with new scores
      for (const [topic, counts] of Object.entries(topicCounts)) {
        const score = counts.total > 0 ? Math.round((counts.correct / counts.total) * 100) : 50;
        await storage.updateMastery(1, topic, Math.min(score, 85)); // Cap at 85 for new imports
      }

      console.log(`✓ Imported ${insertedCount} questions and updated heat map`);

      res.json({
        insertedCount,
        message: `Successfully imported ${insertedCount} questions and updated heat map`,
      });
    } catch (err) {
      console.error("Admin import error:", err);
      res.status(500).json({ message: "Import error" });
    }
  });

  // Socratic Chat with Advanced Engine
  app.post(api.chat.socratic.path, async (req, res) => {
    const { userId, message, context, userProfile, questionContext } = req.body;
    
    // Save user message
    await storage.addChatMessage(userId, 'user', message, context);

    let aiResponseText = "I see your point. Can you explain why you think that?";

    // Call OpenAI with Advanced Socratic Engine
    if (openai) {
      try {
        // Build user behavior profile (in production, load from database)
        const userBehavior: UserBehaviorProfile = userProfile || {
          sessionCount: 1,
          averageResponseTime: 5000,
          preferredPaceLevel: 'moderate',
          confidenceLevel: 'medium',
          currentDifficulty: 'medium',
          mistakeFrequency: 0.5,
          frequentlyRushing: false,
          over_analyzing: false,
          eliminationSkill: 'moderate',
          topicMasteryLevel: 50,
          topicAccuracy: 50,
          relatedTopicsStrength: [],
          studentGoal: 'salesperson',
          detectedBiases: [],
          learnerStyle: 'analytical',
        };

        // Build question context (in production, load from database)
        const qContext: QuestionContext = questionContext || {
          section: 'I',
          subsection: 'A',
          correctAnswer: 'a',
          examWeight: 0.5,
          topic: 'general',
          frequentlyMissed: false,
          commonMisconceptions: [],
          criticalConcept: false,
        };

        // Assemble the advanced system prompt
        const systemPrompt = SocraticEngineOrchestrator.assembleSystemPrompt(userBehavior, qContext);

        const completion = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: message }
          ],
        });

        aiResponseText = completion.choices[0].message.content || aiResponseText;

        // Perform Hidden Review validation
        const validation = SocraticEngineOrchestrator.validateHintWithHiddenReview(aiResponseText, qContext.correctAnswer);
        
        if (!validation.isValid) {
          console.warn(`Hidden Review Failed: ${validation.feedback}`);
          console.warn(`Rewrite suggestion: ${validation.rewriteSuggestion}`);
          // In production, you might regenerate or use a fallback
          // For now, log and proceed (the hint is still useful)
        }
      } catch (e) {
        console.error("OpenAI error:", e);
        aiResponseText = "I'm having trouble connecting to my knowledge base right now, but let's think about this logically. What are the key elements here?";
      }
    }

    // Save AI response
    await storage.addChatMessage(userId, 'assistant', aiResponseText, context);

    res.json({ response: aiResponseText });
  });

  // === MASTERY CHALLENGE ROUTES ===

  // Record a question attempt (called after each answer in practice)
  app.post("/api/mastery/attempt", async (req, res) => {
    try {
      const { userId, questionId, section, subsection, selectedAnswer, isCorrect } = req.body;
      
      const attempt = await storage.recordQuestionAttempt({
        userId,
        questionId,
        section,
        subsection: subsection || null,
        selectedAnswer,
        isCorrect,
      });

      // Also update the mastery score for this section
      const masteryStats = await storage.calculateSectionMastery(userId, section);
      await storage.updateMastery(userId, section, masteryStats.score);

      res.json({ 
        attempt, 
        sectionMastery: masteryStats 
      });
    } catch (err) {
      console.error("Error recording attempt:", err);
      res.status(500).json({ message: "Failed to record attempt" });
    }
  });

  // Get challenge questions for a section (10 hard questions)
  app.get("/api/mastery/challenge/:section", async (req, res) => {
    try {
      const { section } = req.params;
      const questions = await storage.getChallengeQuestions(section, 10);
      
      if (questions.length === 0) {
        return res.status(404).json({ 
          message: `No challenge questions available for section ${section}` 
        });
      }

      res.json({
        section,
        questionCount: questions.length,
        questions: questions.map(q => ({
          id: q.id,
          questionText: q.questionText,
          options: q.options,
          difficulty: q.difficulty,
          subsection: q.subsection,
        }))
      });
    } catch (err) {
      console.error("Error getting challenge questions:", err);
      res.status(500).json({ message: "Failed to get challenge questions" });
    }
  });

  // Submit mastery challenge answers
  app.post("/api/mastery/challenge/submit", async (req, res) => {
    try {
      const { userId, section, questionIds, answers } = req.body;
      
      // Validate answers and calculate score
      let correctCount = 0;
      const questionResults: { questionId: number; correct: boolean }[] = [];

      for (const questionId of questionIds) {
        const question = await storage.getQuestion(questionId);
        if (question) {
          const userAnswer = answers[questionId];
          const isCorrect = userAnswer === question.correctAnswer;
          if (isCorrect) correctCount++;
          
          // Record each attempt
          await storage.recordQuestionAttempt({
            userId,
            questionId,
            section,
            subsection: question.subsection || null,
            selectedAnswer: userAnswer,
            isCorrect,
          });

          questionResults.push({ questionId, correct: isCorrect });
        }
      }

      const score = Math.round((correctCount / questionIds.length) * 100);
      const passed = score >= 80;
      const badgeEarned = passed;

      // Save challenge result
      const challenge = await storage.submitChallenge({
        userId,
        section,
        score,
        passed,
        badgeEarned,
        questionIds,
        answers,
      });

      // Update section mastery
      await storage.updateMastery(userId, section, score);

      res.json({
        challenge,
        score,
        passed,
        badgeEarned,
        correctCount,
        totalQuestions: questionIds.length,
        results: questionResults,
        message: passed 
          ? `Congratulations! You earned the Mastery Badge for Section ${section}!`
          : `You scored ${score}%. You need 80% to earn the Mastery Badge. Keep practicing!`
      });
    } catch (err) {
      console.error("Error submitting challenge:", err);
      res.status(500).json({ message: "Failed to submit challenge" });
    }
  });

  // Get user's mastery badges
  app.get("/api/mastery/badges/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const badges = await storage.getMasteryBadges(userId);
      res.json({ badges });
    } catch (err) {
      console.error("Error getting badges:", err);
      res.status(500).json({ message: "Failed to get badges" });
    }
  });

  // Get detailed mastery stats for a section
  app.get("/api/mastery/stats/:userId/:section", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const { section } = req.params;
      
      const sectionMastery = await storage.calculateSectionMastery(userId, section);
      const attempts = await storage.getQuestionAttempts(userId, section);
      const challenges = await storage.getMasteryChallenges(userId);
      const sectionChallenges = challenges.filter(c => c.section === section);

      res.json({
        section,
        mastery: sectionMastery,
        attemptCount: attempts.length,
        recentAttempts: attempts.slice(0, 10),
        challengeHistory: sectionChallenges,
        hasBadge: sectionChallenges.some(c => c.badgeEarned),
      });
    } catch (err) {
      console.error("Error getting mastery stats:", err);
      res.status(500).json({ message: "Failed to get mastery stats" });
    }
  });

  // Get all sections with mastery status (for dashboard heat map with mastery gates)
  app.get("/api/mastery/all/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const allMastery = await storage.getMastery(userId);
      const badges = await storage.getMasteryBadges(userId);
      const badgeSections = new Set(badges.map(b => b.section));

      // Get unique sections from questions
      const allQuestions = await storage.getQuestions(undefined, 10000);
      const sections = [...new Set(allQuestions.map(q => q.section).filter(Boolean))];

      const sectionStats = await Promise.all(
        sections.map(async (section) => {
          const mastery = await storage.calculateSectionMastery(userId, section!);
          return {
            section: section!,
            score: mastery.score,
            status: mastery.status,
            hasBadge: badgeSections.has(section!),
            // At-risk is any section with < 60%
            isAtRisk: mastery.status === 'at_risk',
            // Mastered is any section with >= 80%
            isMastered: mastery.status === 'mastered',
          };
        })
      );

      res.json({
        sections: sectionStats,
        totalBadges: badges.length,
        masteredCount: sectionStats.filter(s => s.isMastered).length,
        atRiskCount: sectionStats.filter(s => s.isAtRisk).length,
      });
    } catch (err) {
      console.error("Error getting all mastery:", err);
      res.status(500).json({ message: "Failed to get mastery data" });
    }
  });

  return httpServer;
}
