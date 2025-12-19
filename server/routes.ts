import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import fs from "fs/promises";
import path from "path";
import { OpenAI } from "openai";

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

  // Socratic Chat
  app.post(api.chat.socratic.path, async (req, res) => {
    const { userId, message, context } = req.body;
    
    // Save user message
    await storage.addChatMessage(userId, 'user', message, context);

    let aiResponseText = "I see your point. Can you explain why you think that?";

    // Call OpenAI
    if (openai) {
      try {
        const systemPrompt = `You are a Harvard Socratic Method mentor for Real Estate exam prep. Your role is to guide students to discover answers through thoughtful questioning, never by giving direct answers.

CORE RULES:
1. NEVER reveal the answer directly or state which option is correct
2. Guide with questions that reveal hidden assumptions or overlooked details
3. Use patterns like: "I see your reasoning. Consider [specific variable]. How would that change things?"
4. Help students recognize logical inconsistencies in their own thinking
5. Encourage deeper analysis by asking "Why?" and "What if?"
6. Build toward "Aha!" moments of self-discovery

CURRENT QUESTION CONTEXT:
${context || "General real estate discussion"}

RESPONSE FORMAT:
- Ask clarifying questions about their understanding
- Point out what they might be overlooking without telling them
- Guide them to re-examine the question and options from a new angle
- Be encouraging and supportive, never condescending`;

        const completion = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: message }
          ],
        });
        aiResponseText = completion.choices[0].message.content || aiResponseText;
      } catch (e) {
        console.error("OpenAI error:", e);
        aiResponseText = "I'm having trouble connecting to my knowledge base right now, but let's think about this logically. What are the key elements here?";
      }
    }

    // Save AI response
    await storage.addChatMessage(userId, 'assistant', aiResponseText, context);

    res.json({ response: aiResponseText });
  });

  return httpServer;
}
