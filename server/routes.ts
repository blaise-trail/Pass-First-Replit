import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import fs from "fs/promises";
import path from "path";
import { SocraticEngineOrchestrator, type UserBehaviorProfile, type QuestionContext } from "./prompts/orchestrator";
import { validateQuestionBatch, detectMathInvolved } from "./utils/admin-utils";
import { normalizeSectionData } from "./utils/pearson-vue-mapping";
import { generateSocraticResponse, generateInitialReasoningPrompt } from "./socratic/gemini-mentor";
import { orchestrateSocraticHelp } from "./socratic/orchestrator";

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

  // PATCH endpoint for partial user updates (e.g., exam date, learning style)
  const patchUserSchema = z.object({
    examDate: z.string().optional().refine(
      (val) => !val || !isNaN(Date.parse(val)),
      { message: "Invalid date format" }
    ),
    displayName: z.string().optional(),
    track: z.enum(["salesperson", "broker"]).optional(),
    studyTrack: z.enum(["national_only", "state_only", "full_exam"]).optional(),
    learningStyle: z.string().optional(),
    // Learning Style Discovery Quiz fields
    learnerType: z.enum(["visual", "auditory", "kinesthetic"]).optional(),
    learnerHurdle: z.enum(["terms", "math", "timelines"]).optional(),
    learnerMethod: z.enum(["metaphors", "logic", "repetition"]).optional(),
    onboardingComplete: z.boolean().optional(),
  });

  app.patch("/api/users/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid user ID" });
      }
      
      const parsed = patchUserSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          message: parsed.error.errors[0]?.message || "Invalid input",
          field: parsed.error.errors[0]?.path.join('.')
        });
      }
      
      const updates: Record<string, unknown> = {};
      
      // Handle examDate update (convert to Date object)
      if (parsed.data.examDate) {
        updates.examDate = new Date(parsed.data.examDate);
      }
      
      // Handle other validated updates
      if (parsed.data.displayName !== undefined) updates.displayName = parsed.data.displayName;
      if (parsed.data.track !== undefined) updates.track = parsed.data.track;
      if (parsed.data.studyTrack !== undefined) updates.studyTrack = parsed.data.studyTrack;
      if (parsed.data.learningStyle !== undefined) updates.learningStyle = parsed.data.learningStyle;
      // Learning Style Discovery Quiz fields
      if (parsed.data.learnerType !== undefined) updates.learnerType = parsed.data.learnerType;
      if (parsed.data.learnerHurdle !== undefined) updates.learnerHurdle = parsed.data.learnerHurdle;
      if (parsed.data.learnerMethod !== undefined) updates.learnerMethod = parsed.data.learnerMethod;
      if (parsed.data.onboardingComplete !== undefined) updates.onboardingComplete = parsed.data.onboardingComplete;
      
      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: "No valid fields to update" });
      }
      
      const user = await storage.updateUser(id, updates);
      res.json(user);
    } catch (err) {
      console.error("Error updating user:", err);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  // Unlock trophy endpoint
  const unlockTrophySchema = z.object({
    trophyId: z.string(),
  });

  app.post("/api/users/:id/trophies", async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (isNaN(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid user ID" });
      }
      
      const parsed = unlockTrophySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid trophy ID" });
      }
      
      const user = await storage.unlockTrophy(id, parsed.data.trophyId);
      res.json(user);
    } catch (err) {
      console.error("Error unlocking trophy:", err);
      res.status(500).json({ message: "Failed to unlock trophy" });
    }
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
        const topic = q.topic || 'unknown';
        if (!topicCounts[topic]) {
          topicCounts[topic] = { correct: 0, total: 0 };
        }
        topicCounts[topic].total += 1;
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

  // Socratic Chat with Advanced Engine (Gemini 2.5 Pro)
  app.post(api.chat.socratic.path, async (req, res) => {
    const { userId, message, context, userProfile, questionContext, questionId, selectedAnswer, isCorrect, conversationHistory, isGlobalMode, displayedLabel } = req.body;
    
    // Save user message
    await storage.addChatMessage(userId, 'user', message, context);

    let aiResponseText = "I see your point. Can you explain why you think that?";
    let testLogOutput: string | undefined; // Store test log for later inclusion in response
    let isAcknowledged = false; // Track if user gave correct answer in chat

    try {
      // === GLOBAL MODE: Handle general real estate questions ===
      if (isGlobalMode && message) {
        // Use Gemini to generate a narrative-style explanation for any topic
        const { generateGlobalModeResponse } = await import("./socratic/gemini-mentor");
        const user = await storage.getUser(userId);
        const learnerType = user?.learnerType as 'visual' | 'auditory' | 'kinesthetic' | undefined;
        
        const globalResponse = await generateGlobalModeResponse(message, learnerType);
        await storage.addChatMessage(userId, 'assistant', globalResponse, 'global_mode');
        return res.json({ 
          response: globalResponse,
          isGlobalMode: true
        });
      }
      
      // === FOLLOW-UP: Use live Gemini reasoning for all follow-ups ===
      const isFollowUp = conversationHistory && conversationHistory.length > 0;
      
      // === CONVERSATION THROTTLE: Max 5 back-and-forth exchanges per question ===
      const MAX_EXCHANGES = 5; // 5 user + 5 AI = 10 messages total
      if (conversationHistory && conversationHistory.length >= MAX_EXCHANGES * 2) {
        const throttleResponse = "You've explored this question thoroughly. To keep your study session efficient, let's move on. Click 'Next Question' to continue, or try Global Mode to explore a new topic.";
        await storage.addChatMessage(userId, 'assistant', throttleResponse, context);
        return res.json({ 
          response: throttleResponse,
          isThrottled: true
        });
      }
      
      if (isFollowUp && message && questionId) {
        // Get question and user for context
        const question = await storage.getQuestion(questionId);
        const user = await storage.getUser(userId);
        
        if (question) {
          const { generateFollowUpResponse } = await import("./socratic/gemini-mentor");
          const learnerType = user?.learnerType as 'visual' | 'auditory' | 'kinesthetic' | undefined;
          
          // Use live Gemini reasoning for follow-up - no hardcoded responses
          aiResponseText = await generateFollowUpResponse(
            message,
            question,
            selectedAnswer || 'a',
            conversationHistory,
            learnerType,
            displayedLabel
          );
          
          await storage.addChatMessage(userId, 'assistant', aiResponseText, context);
          return res.json({ 
            response: aiResponseText,
            isFollowUp: true
          });
        }
      }
      
      // If we have a questionId, fetch the full question for grounding
      let question = null;
      if (questionId) {
        question = await storage.getQuestion(questionId);
      }
      
      if (question) {
        // Fetch user's learning profile for personalized metaphors
        const user = await storage.getUser(userId);
        const learnerType = user?.learnerType as 'visual' | 'auditory' | 'kinesthetic' | undefined;
        const learnerMethod = user?.learnerMethod as 'metaphors' | 'logic' | 'repetition' | undefined;
        
        // Use the new Gemini-powered Socratic mentor with explicit data context
        const result = await generateSocraticResponse({
          question,
          userSelectedAnswer: selectedAnswer || 'a',
          isCorrect: isCorrect ?? false,
          userMessage: message,
          conversationHistory: conversationHistory || [],
          isNewSession: req.body.isNewSession || false, // Session memory reset flag
          learnerType,
          learnerMethod,
        });
        aiResponseText = result.response;
        
        // Log test output for verification (only in development)
        if (result.testLog && process.env.NODE_ENV === 'development') {
          console.log(result.testLog);
          testLogOutput = result.testLog;
        }
      } else {
        // Fallback: Build user behavior profile and use orchestrator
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

        aiResponseText = "Let's think through this together. What aspect of the question is giving you the most trouble?";
      }
    } catch (e) {
      console.error("Socratic mentor error:", e);
      aiResponseText = "I'm having trouble connecting to my knowledge base right now, but let's think about this logically. What are the key elements here?";
    }

    // Save AI response
    await storage.addChatMessage(userId, 'assistant', aiResponseText, context);

    // Include testLog in response for verification (development only)
    res.json({ 
      response: aiResponseText,
      testLog: testLogOutput
    });
  });

  // Generate initial reasoning prompt when user gets wrong answer (auto-opens drawer)
  app.post("/api/socratic/initial-prompt", async (req, res) => {
    try {
      const { questionId, selectedAnswer, displayedLabel, timeSpent, sessionHistory } = req.body;
      
      if (!questionId || !selectedAnswer) {
        return res.status(400).json({ message: "questionId and selectedAnswer are required" });
      }

      const question = await storage.getQuestion(questionId);
      if (!question) {
        return res.status(404).json({ message: "Question not found" });
      }

      // Pass cognitive layer parameters (timeSpent, sessionHistory)
      // displayedLabel is the letter shown to user (A/B/C/D) after shuffle, vs selectedAnswer which is the original key (a/b/c/d)
      const result = await generateInitialReasoningPrompt(question, selectedAnswer, timeSpent, sessionHistory, undefined, displayedLabel);
      
      res.json({ 
        prompt: result.prompt,
        questionTopic: question.topic,
        section: question.section,
        cognitiveDetection: result.cognitiveDetection, // For UI amber border
      });
    } catch (err) {
      console.error("Error generating initial prompt:", err);
      res.status(500).json({ message: "Failed to generate initial prompt" });
    }
  });

  // Generate graduation-style praise for correct answers (Victory Loop)
  app.post("/api/socratic/graduation-praise", async (req, res) => {
    try {
      const { questionId, topicName } = req.body;
      
      if (!questionId || !topicName) {
        return res.status(400).json({ message: "questionId and topicName are required" });
      }

      const question = await storage.getQuestion(questionId);
      if (!question) {
        return res.status(404).json({ message: "Question not found" });
      }

      const { generateGraduationPraise } = await import("./socratic/gemini-mentor");
      const praise = await generateGraduationPraise(question, topicName);
      
      res.json({ 
        praise,
        topic: topicName,
      });
    } catch (err) {
      console.error("Error generating graduation praise:", err);
      res.json({ 
        praise: `Excellent reasoning. You've mastered the core logic of ${req.body.topicName}. You're ready for the next level.` 
      });
    }
  });

  // === SOCRATIC ORCHESTRATOR: Need Help Cascade Flow ===
  // This endpoint powers the "Need Help" button with signal classification and visual anchors
  app.post("/api/socratic/orchestrate", async (req, res) => {
    try {
      const { questionId, questionData, userSelectedAnswer, displayedLabel, learnerStyle, recentMathAnswers } = req.body;
      
      if (!userSelectedAnswer) {
        return res.status(400).json({ message: "userSelectedAnswer is required" });
      }
      
      if (!questionId && !questionData) {
        return res.status(400).json({ message: "Either questionId or questionData is required" });
      }

      let question;
      
      if (questionId) {
        question = await storage.getQuestion(questionId);
        if (!question) {
          return res.status(404).json({ message: "Question not found" });
        }
      } else {
        question = {
          id: 0,
          sourceId: null,
          questionText: questionData.question || questionData.questionText,
          options: questionData.options,
          correctAnswer: String.fromCharCode(97 + (questionData.correctIndex ?? 0)),
          explanation: questionData.explanation || '',
          topic: questionData.category || questionData.topic || 'Real Estate Math',
          subtopic: null,
          section: 'VIII',
          subsection: null,
          courseType: 'national',
          cognitiveLevel: null,
          difficulty: 'medium',
          caseStudy: false,
        };
      }

      // Orchestrate the full response with anchoring bias detection
      const result = await orchestrateSocraticHelp({
        question,
        userSelectedAnswer,
        learnerStyle: learnerStyle || 'narrative',
        displayedLabel,
        recentMathAnswers: recentMathAnswers || [],
      });
      
      res.json({
        response: result.response,
        signal: result.signal,
        visualAnchor: result.visualAnchor,
        metaphorStyle: result.metaphorStyle,
        anchoringBiasNudge: result.anchoringBiasNudge,
      });
    } catch (err) {
      console.error("Error in orchestrator:", err);
      res.status(500).json({ 
        response: "Let's think about this differently. What principle were you applying?",
        signal: 'keyword',
        visualAnchor: null,
        metaphorStyle: 'narrative',
      });
    }
  });

  // Success State Celebration: 20% chance of reinforcement fact on correct answers
  app.post("/api/socratic/reinforcement", async (req, res) => {
    try {
      const { questionId } = req.body;
      
      if (!questionId) {
        return res.status(400).json({ message: "questionId is required" });
      }

      const question = await storage.getQuestion(questionId);
      if (!question) {
        return res.status(404).json({ message: "Question not found" });
      }

      // 20% chance of getting a reinforcement fact
      if (Math.random() > 0.2) {
        // 80% of the time, return no reinforcement
        return res.json({ reinforcement: null, triggered: false });
      }

      // Generate reinforcement fact
      const topic = question.topic || 'this concept';
      const explanation = question.explanation || '';
      
      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({
        apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
        httpOptions: {
          apiVersion: "",
          baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
        },
      });

      const prompt = `The student just answered a Texas Real Estate exam question correctly about "${topic}".

Context: ${explanation.substring(0, 200)}

Write ONE sentence (max 25 words) that:
1. Starts with "Correct."
2. Provides a memorable fact about this topic that will help on the exam
3. Ends with "Ready for the next one?"

Example format: "Correct. Remember, in Texas, [relevant fact]. Ready for the next one?"`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          maxOutputTokens: 60,
          temperature: 0.5,
        },
      });
      
      let text = response.text?.trim() || `Correct. Remember this principle for the exam. Ready for the next one?`;
      if (!text.startsWith('Correct')) {
        text = 'Correct. ' + text;
      }
      
      res.json({ 
        reinforcement: text, 
        triggered: true,
        topic: question.topic,
      });
    } catch (err) {
      console.error("Error generating reinforcement fact:", err);
      res.json({ reinforcement: null, triggered: false });
    }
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
      
      // Update spaced repetition and check if question just became mastered (consecutive_correct went 1->2)
      const becameMastered = await storage.updateSpacedRepetitionAndCheckMastery(userId, questionId, isCorrect);
      
      // Adaptive Difficulty (Invisible Hand): Update difficulty level based on streak
      const difficultyUpdate = await storage.updateSubtopicDifficulty(
        userId, 
        section, 
        subsection || null, 
        isCorrect
      );

      res.json({ 
        attempt, 
        sectionMastery: masteryStats,
        becameMastered, // True if this question just hit 2 consecutive correct answers
        difficultyLevel: difficultyUpdate.newLevel,
        triggerHint: difficultyUpdate.triggerHint, // True if 2 consecutive wrong - show SM hint
      });
    } catch (err) {
      console.error("Error recording attempt:", err);
      res.status(500).json({ message: "Failed to record attempt" });
    }
  });

  // Get challenge questions for a section (10 hard questions)
  // Supports filtering by user's track (broker vs salesperson) and study track (national/state)
  app.get("/api/mastery/challenge/:section", async (req, res) => {
    try {
      const { section } = req.params;
      const userId = req.query.userId ? Number(req.query.userId) : undefined;
      
      // Get user to check track and study track
      let user = null;
      if (userId) {
        user = await storage.getUser(userId);
      }
      
      // Section VII (Broker Case Studies) is only available for brokers
      if (section === 'VII' && user?.track === 'salesperson') {
        return res.status(403).json({ 
          message: 'Section VII challenges are only available for Broker track students.' 
        });
      }
      
      // Determine course type filter based on study track
      let courseType: string | undefined;
      if (user?.studyTrack === 'national_only') {
        courseType = 'national';
      } else if (user?.studyTrack === 'state_only') {
        courseType = 'state';
      }
      
      const questions = await storage.getChallengeQuestionsFiltered(section, courseType, 10);
      
      // STRICT: Require exactly 10 hard questions for a valid challenge
      if (questions.length < 10) {
        return res.status(422).json({ 
          message: `Not enough hard questions available for section ${section}. Need 10, found ${questions.length}. Practice more to unlock the challenge!`,
          availableCount: questions.length,
          requiredCount: 10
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
      let newlyMasteredCount = 0; // Questions that hit 2nd consecutive correct
      const questionResults: { questionId: number; correct: boolean; becameMastered: boolean }[] = [];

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
          
          // Update spaced repetition and check if question just achieved mastery
          const becameMastered = await storage.updateSpacedRepetitionAndCheckMastery(userId, questionId, isCorrect);
          if (becameMastered) newlyMasteredCount++;

          questionResults.push({ questionId, correct: isCorrect, becameMastered });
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
        newlyMasteredCount, // Number of questions that achieved True Mastery this session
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
      const user = await storage.getUser(userId);
      const badges = await storage.getMasteryBadges(userId);
      const badgeSections = new Set(badges.map(b => b.section));

      // Get unique sections from questions, filtered by user's study track
      const allQuestions = await storage.getQuestions(undefined, 10000);
      const sectionsSet = new Set<string>();
      
      allQuestions.forEach(q => { 
        if (!q.section) return;
        
        // Filter based on study track
        if (user?.studyTrack === 'national_only' && q.courseType === 'state') return;
        if (user?.studyTrack === 'state_only' && q.courseType === 'national') return;
        
        // Filter Section VII for salesperson track
        if (user?.track === 'salesperson' && q.section === 'VII') return;
        
        sectionsSet.add(q.section); 
      });
      
      const sections = Array.from(sectionsSet);

      const sectionStats = await Promise.all(
        sections.map(async (section) => {
          const mastery = await storage.calculateSectionMastery(userId, section);
          return {
            section,
            score: mastery.score,
            status: mastery.status,
            hasBadge: badgeSections.has(section),
            // At-risk is any section with < 65% (updated threshold)
            isAtRisk: mastery.score < 65 && mastery.score > 0,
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

  // Get at-risk subsections (< 65% success rate)
  app.get("/api/mastery/at-risk/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const allQuestions = await storage.getQuestions(undefined, 10000);
      
      // Get unique section/subsection combinations
      const subsections = new Map<string, { section: string; subsection: string }>();
      allQuestions.forEach(q => {
        if (q.section && q.subsection) {
          const key = `${q.section}-${q.subsection}`;
          subsections.set(key, { section: q.section, subsection: q.subsection });
        }
      });
      
      const atRiskList: { section: string; subsection: string; score: number; label: string }[] = [];
      
      const subsectionEntries = Array.from(subsections.entries());
      for (const [key, { section, subsection }] of subsectionEntries) {
        const result = await storage.calculateSubsectionMastery(userId, section, subsection);
        if (result.isAtRisk && result.score > 0) {
          atRiskList.push({
            section,
            subsection,
            score: result.score,
            label: `${section}.${subsection}`,
          });
        }
      }
      
      res.json({
        atRiskSubsections: atRiskList.sort((a, b) => a.score - b.score),
        count: atRiskList.length,
      });
    } catch (err) {
      console.error("Error getting at-risk subsections:", err);
      res.status(500).json({ message: "Failed to get at-risk data" });
    }
  });

  // Get grouped mastery data for accordion dashboard
  app.get("/api/mastery/grouped/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const user = await storage.getUser(userId);
      const badges = await storage.getMasteryBadges(userId);
      const badgeSections = new Set(badges.map(b => b.section));

      const allQuestions = await storage.getQuestions(undefined, 10000);
      
      // Group questions by section, then by subsection
      // Key format: "national:I" or "texas:I" to separate national from texas sections
      const sectionMap = new Map<string, Map<string, { count: number; courseType: string }>>();
      
      allQuestions.forEach(q => {
        if (!q.section) return;
        
        // Determine if this is a Texas (state) question
        const isTexas = q.courseType === 'state' || q.section.toLowerCase() === 'state';
        
        // Filter based on study track
        if (user?.studyTrack === 'national_only' && isTexas) return;
        if (user?.studyTrack === 'state_only' && !isTexas) return;
        
        // Parse section and subsection
        let sectionCode = q.section;
        let subsectionCode = q.subsection || 'General';
        
        // Handle "state" section: extract actual section from subsection
        // e.g., section="state", subsection="I.A" → sectionCode="I", subsectionCode="A"
        if (q.section.toLowerCase() === 'state' && q.subsection && q.subsection.includes('.')) {
          const parts = q.subsection.split('.');
          sectionCode = parts[0]; // e.g., "I"
          subsectionCode = parts.slice(1).join('.') || 'General'; // e.g., "A"
        }
        
        // Filter State Section VII (Broker Case Studies) for salesperson track
        // National Section VII (Financing) is available to everyone
        if (user?.track === 'salesperson' && sectionCode === 'VII' && isTexas) return;
        
        // Create unique key combining type + section
        const mapKey = isTexas ? `texas:${sectionCode}` : `national:${sectionCode}`;
        
        if (!sectionMap.has(mapKey)) {
          sectionMap.set(mapKey, new Map());
        }
        const subsectionMap = sectionMap.get(mapKey)!;
        if (!subsectionMap.has(subsectionCode)) {
          subsectionMap.set(subsectionCode, { count: 0, courseType: isTexas ? 'state' : 'national' });
        }
        subsectionMap.get(subsectionCode)!.count++;
      });

      // Calculate mastery for each section and subsection
      const sections = [];
      const sectionEntries = Array.from(sectionMap.entries());
      for (const [mapKey, subsectionMap] of sectionEntries) {
        // Parse mapKey: "national:I" or "texas:I"
        const [type, sectionCode] = mapKey.split(':');
        const isTexas = type === 'texas';
        
        const sectionMastery = await storage.calculateSectionMastery(userId, sectionCode);
        
        const subsections = [];
        const subsectionEntries = Array.from(subsectionMap.entries());
        for (const [subsection, data] of subsectionEntries) {
          const subMastery = await storage.calculateSubsectionMastery(userId, sectionCode, subsection);
          subsections.push({
            code: subsection,
            score: subMastery.score,
            isAtRisk: subMastery.isAtRisk,
            questionCount: data.count,
          });
        }
        
        sections.push({
          code: sectionCode,
          displayCode: isTexas ? `TX-${sectionCode}` : sectionCode,
          score: sectionMastery.score,
          status: sectionMastery.status,
          hasBadge: badgeSections.has(sectionCode),
          isAtRisk: sectionMastery.score < 65 && sectionMastery.score > 0,
          isMastered: sectionMastery.status === 'mastered',
          subsections: subsections.sort((a, b) => a.code.localeCompare(b.code)),
          isTexas,
        });
      }

      // Sort sections: National I-VIII first, then Texas I-VII
      const sectionOrder = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
      sections.sort((a, b) => {
        if (a.isTexas !== b.isTexas) return a.isTexas ? 1 : -1;
        return sectionOrder.indexOf(a.code) - sectionOrder.indexOf(b.code);
      });

      // Find weakest area (lowest non-zero score)
      let weakestSection = null;
      let lowestScore = 100;
      for (const section of sections) {
        if (section.score > 0 && section.score < lowestScore) {
          lowestScore = section.score;
          weakestSection = section;
        }
      }

      // TRUE Question Mastery: Count individual questions with consecutive_correct >= 2
      const trueMasteredQuestionCount = await storage.getTrueMasteredQuestionCount(userId);

      res.json({
        sections,
        totalBadges: badges.length,
        masteredCount: sections.filter(s => s.isMastered).length,
        trueMasteredQuestionCount, // Individual questions answered correctly 2+ times
        atRiskCount: sections.filter(s => s.isAtRisk).length,
        weakestSection: weakestSection ? {
          code: weakestSection.displayCode,
          score: weakestSection.score,
        } : null,
      });
    } catch (err) {
      console.error("Error getting grouped mastery:", err);
      res.status(500).json({ message: "Failed to get grouped mastery data" });
    }
  });

  // Get track-based mastery (National 8 sections vs Texas 7 sections)
  app.get("/api/mastery/track/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const trackMastery = await storage.calculateTrackMastery(userId, user.studyTrack || 'full_exam');
      
      res.json({
        studyTrack: user.studyTrack,
        ...trackMastery,
      });
    } catch (err) {
      console.error("Error getting track mastery:", err);
      res.status(500).json({ message: "Failed to get track mastery" });
    }
  });

  // === ACTIVITY HISTORY ===
  // Get last 7 days of activity (questions answered per day)
  app.get("/api/activity/last-7-days/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const activity = await storage.getLast7DaysActivity(userId);
      res.json({ activity });
    } catch (err) {
      console.error("Error getting activity:", err);
      res.status(500).json({ message: "Failed to get activity data" });
    }
  });

  // === CHAT HISTORY ===
  // Get chat history for a user
  app.get("/api/chat/history/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const history = await storage.getChatHistory(userId);
      res.json(history);
    } catch (err) {
      console.error("Error getting chat history:", err);
      res.status(500).json({ message: "Failed to get chat history" });
    }
  });

  // === DAILY CHALLENGE ===
  // Get 5 random questions for daily challenge
  app.get("/api/challenge/daily/:userId", async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const questions = await storage.getDailyChallengeQuestions(userId, 5);
      res.json({
        questionCount: questions.length,
        questions: questions.map(q => ({
          id: q.id,
          questionText: q.questionText,
          options: q.options,
          difficulty: q.difficulty,
          section: q.section,
          subsection: q.subsection,
        })),
      });
    } catch (err) {
      console.error("Error getting daily challenge:", err);
      res.status(500).json({ message: "Failed to get daily challenge" });
    }
  });

  return httpServer;
}
