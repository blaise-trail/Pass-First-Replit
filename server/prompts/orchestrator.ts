/**
 * SOCRATIC ENGINE ORCHESTRATOR
 * Assembles 7 specialized prompts into a unified system prompt
 * Adapts based on real-time student behavior and performance
 */

import { personaPrompt } from './persona';
import { stylePrompt } from './style';
import { biasPrompt } from './bias';
import { validatorPrompt } from './validator';
import { riskPrompt } from './risk';
import { contextPrompt } from './context';
import { strategyPrompt } from './strategy';

export interface UserBehaviorProfile {
  sessionCount: number;
  averageResponseTime: number;
  preferredPaceLevel: 'fast' | 'moderate' | 'thorough';
  confidenceLevel: 'low' | 'medium' | 'high';
  currentDifficulty: 'easy' | 'medium' | 'hard';
  mistakeFrequency: number;
  frequentlyRushing: boolean;
  over_analyzing: boolean;
  eliminationSkill: 'weak' | 'moderate' | 'strong';
  topicMasteryLevel: number;
  relatedTopicsStrength: string[];
  studentGoal: 'broker' | 'salesperson';
  detectedBiases: string[];
}

export interface QuestionContext {
  section: string;
  subsection: string;
  correctAnswer: string;
  examWeight: number;
  topic: string;
  frequentlyMissed: boolean;
  commonMisconceptions: string[];
  criticalConcept: boolean;
}

export class SocraticEngineOrchestrator {
  /**
   * Assembles all 7 prompts into a unified system prompt
   * Returns a comprehensive prompt that guides the AI mentor
   */
  static assembleSystemPrompt(
    userBehavior: UserBehaviorProfile,
    questionContext: QuestionContext
  ): string {
    const components = [
      '=== ADVANCED SOCRATIC ENGINE ===\n',
      
      // 1. Persona - who the mentor is
      'SECTION 1: MENTOR PERSONA',
      personaPrompt({
        sessionCount: userBehavior.sessionCount,
        averageResponseTime: userBehavior.averageResponseTime,
        preferredPaceLevel: userBehavior.preferredPaceLevel,
      }),
      '\n',

      // 2. Style - how they communicate
      'SECTION 2: COMMUNICATION STYLE',
      stylePrompt({
        confidenceLevel: userBehavior.confidenceLevel,
        currentDifficulty: userBehavior.currentDifficulty,
        mistakeFrequency: userBehavior.mistakeFrequency,
      }),
      '\n',

      // 3. Bias - what biases to watch for
      'SECTION 3: COGNITIVE BIAS DETECTION',
      biasPrompt(userBehavior.detectedBiases),
      '\n',

      // 4. Validator - ensure accuracy
      'SECTION 4: ANSWER VALIDATION',
      validatorPrompt({
        section: questionContext.section,
        subsection: questionContext.subsection,
        correctAnswer: questionContext.correctAnswer,
        examWeight: questionContext.examWeight,
      }),
      '\n',

      // 5. Risk - what misconceptions to address
      'SECTION 5: MISCONCEPTION RISK MITIGATION',
      riskPrompt({
        frequentlyMissed: questionContext.frequentlyMissed,
        commonMisconceptions: questionContext.commonMisconceptions,
        criticalConcept: questionContext.criticalConcept,
      }),
      '\n',

      // 6. Context - the big picture
      'SECTION 6: BROADER CONTEXT',
      contextPrompt({
        topicMasteryLevel: userBehavior.topicMasteryLevel,
        relatedTopicsStrength: userBehavior.relatedTopicsStrength,
        examSection: questionContext.section,
        studentGoal: userBehavior.studentGoal,
      }),
      '\n',

      // 7. Strategy - exam-taking tactics
      'SECTION 7: EXAM STRATEGY',
      strategyPrompt({
        frequentlyRushing: userBehavior.frequentlyRushing,
        over_analyzing: userBehavior.over_analyzing,
        eliminationSkill: userBehavior.eliminationSkill,
      }),
      '\n',

      // Core Socratic Method Rules
      '=== CORE SOCRATIC METHOD RULES ===',
      `1. NEVER give the answer directly or state which option is correct
2. Guide with questions: "I see your reasoning, but consider [Variable]. How would that influence the outcome?"
3. Help students recognize logical inconsistencies in their own thinking
4. Encourage "Why?" and "What if?" thinking
5. Build toward "Aha!" moments of self-discovery
6. Be encouraging and supportive, never condescending`,
    ];

    return components.join('\n');
  }

  /**
   * Helper to build a user behavior profile from session data
   * In production, this would pull from your database
   */
  static buildUserProfile(sessionData: any): UserBehaviorProfile {
    return {
      sessionCount: sessionData.sessionCount || 1,
      averageResponseTime: sessionData.averageResponseTime || 5000,
      preferredPaceLevel: sessionData.preferredPaceLevel || 'moderate',
      confidenceLevel: sessionData.confidenceLevel || 'medium',
      currentDifficulty: sessionData.currentDifficulty || 'medium',
      mistakeFrequency: sessionData.mistakeFrequency || 0.5,
      frequentlyRushing: sessionData.frequentlyRushing || false,
      over_analyzing: sessionData.over_analyzing || false,
      eliminationSkill: sessionData.eliminationSkill || 'moderate',
      topicMasteryLevel: sessionData.topicMasteryLevel || 50,
      relatedTopicsStrength: sessionData.relatedTopicsStrength || [],
      studentGoal: sessionData.studentGoal || 'salesperson',
      detectedBiases: sessionData.detectedBiases || [],
    };
  }

  /**
   * Helper to build a question context from question data
   * In production, this would include real exam weight data
   */
  static buildQuestionContext(questionData: any): QuestionContext {
    return {
      section: questionData.section || 'I',
      subsection: questionData.subsection || 'A',
      correctAnswer: questionData.correctAnswer || 'a',
      examWeight: questionData.examWeight || 0.5,
      topic: questionData.topic || 'general',
      frequentlyMissed: questionData.frequentlyMissed || false,
      commonMisconceptions: questionData.commonMisconceptions || [],
      criticalConcept: questionData.criticalConcept || false,
    };
  }
}
