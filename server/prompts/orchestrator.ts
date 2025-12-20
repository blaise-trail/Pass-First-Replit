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
  topicAccuracy?: number; // Heat map accuracy 0-100
  relatedTopicsStrength: string[];
  studentGoal: 'broker' | 'salesperson';
  detectedBiases: string[];
  learnerStyle?: 'visual' | 'analytical';
  responseTimeMs?: number;
  changedFromCorrectToIncorrect?: boolean;
  attemptCount?: number;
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
  pearsonOutlineRef?: string;
  isTexasSpecific?: boolean;
  questionType?: 'math' | 'scenario' | 'definitional';
  wrongOptions?: { letter: string; text: string }[];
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
        learnerStyle: userBehavior.learnerStyle,
      }),
      '\n',

      // 3. Bias - behavioral pattern detection
      'SECTION 3: BEHAVIOR SIGNAL DETECTION',
      biasPrompt({
        responseTime: userBehavior.responseTimeMs,
        changedFromCorrectToIncorrect: userBehavior.changedFromCorrectToIncorrect,
        questionType: questionContext.questionType,
        detectedPatterns: userBehavior.detectedBiases,
      }),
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

      // 5. Risk - heat map based intervention
      'SECTION 5: HEAT MAP RISK MITIGATION',
      riskPrompt({
        topicAccuracy: userBehavior.topicAccuracy,
        frequentlyMissed: questionContext.frequentlyMissed,
        commonMisconceptions: questionContext.commonMisconceptions,
        criticalConcept: questionContext.criticalConcept,
      }),
      '\n',

      // 6. Context - Pearson VUE + Texas-specific
      'SECTION 6: PEARSON VUE & TEXAS CONTEXT',
      contextPrompt({
        topicMasteryLevel: userBehavior.topicMasteryLevel,
        relatedTopicsStrength: userBehavior.relatedTopicsStrength,
        examSection: questionContext.section,
        studentGoal: userBehavior.studentGoal,
        pearsonOutlineRef: questionContext.pearsonOutlineRef,
        isTexasSpecific: questionContext.isTexasSpecific,
      }),
      '\n',

      // 7. Strategy - elimination for repeat failures
      'SECTION 7: EXAM STRATEGY & ELIMINATION',
      strategyPrompt({
        frequentlyRushing: userBehavior.frequentlyRushing,
        over_analyzing: userBehavior.over_analyzing,
        eliminationSkill: userBehavior.eliminationSkill,
        attemptCount: userBehavior.attemptCount,
        wrongOptions: questionContext.wrongOptions,
      }),
      '\n',

      // Core Socratic Method Rules with Mandatory Behavioral Enforcement
      '=== CORE SOCRATIC METHOD RULES ===',
      `**CRITICAL: If ANY behavioral signal is detected (Skimmer/Second-Guesser/Math-Phobe), your FIRST SENTENCE MUST be the mandatory intervention from SECTION 3. No preamble. Then proceed with Socratic guidance.**

1. NEVER give the answer directly or state which option is correct
2. Keep responses SHORT (50% shorter than normal) - trim foundational info
3. Guide with questions: "How does [legal principle] apply here?"
4. End with probing question forcing engagement with Texas legal context`,

      '\n=== GUARDRAIL: HIDDEN REVIEW ===',
      `BEFORE responding to the user, perform a "Hidden Review" check:
1. Re-read your generated hint/response
2. Does it reveal the answer letter (a, b, c, or d)? NO ✓
3. Does it state which option is correct? NO ✓
4. Does it enable "Productive Struggle" (guide to discovery, not answers)? YES ✓
5. If ANY answer is wrong, REWRITE the hint
REQUIREMENT: Hints must facilitate productive struggle, never give away solutions.`,
    ];

    return components.join('\n');
  }

  /**
   * Performs Hidden Review validation on a generated hint
   * Ensures the hint never reveals the answer
   * Returns { isValid: boolean, feedback: string, rewriteSuggestion?: string }
   */
  static validateHintWithHiddenReview(hint: string, correctAnswerLetter: string): {
    isValid: boolean;
    feedback: string;
    rewriteSuggestion?: string;
  } {
    // Check 1: Does it explicitly state the answer letter?
    const answerLetterPattern = new RegExp(`\\b[Oo]ption\\s+[${correctAnswerLetter.toUpperCase()}${correctAnswerLetter.toLowerCase()}]|[Tt]he\\s+[${correctAnswerLetter.toUpperCase()}${correctAnswerLetter.toLowerCase()}]\\s+answer|[Cc]hoose\\s+[${correctAnswerLetter.toUpperCase()}${correctAnswerLetter.toLowerCase()}]|answer\\s+is\\s+[${correctAnswerLetter.toUpperCase()}${correctAnswerLetter.toLowerCase()}]`, 'g');
    if (answerLetterPattern.test(hint)) {
      return {
        isValid: false,
        feedback: `FAILED: Hint reveals the answer letter "${correctAnswerLetter.toUpperCase()}"`,
        rewriteSuggestion: 'Remove all references to answer letters. Use phrases like "the option that emphasizes..." or "the choice that includes..." instead.'
      };
    }

    // Check 2: Does it say "the correct answer is..." or similar?
    const directAnswerPattern = /\b(correct|right)\s+(answer|choice|option)|answer\s+(is|must be|should be|has to be)/i;
    if (directAnswerPattern.test(hint)) {
      return {
        isValid: false,
        feedback: 'FAILED: Hint directly states correctness without Socratic questioning',
        rewriteSuggestion: 'Rephrase as a question that guides discovery. Example: "What principle would support this reasoning?" instead of "The correct answer is...".'
      };
    }

    // Check 3: Confirm it uses Socratic questioning
    const socraticPattern = /\b(why|what|how|which|consider|notice|observe|see|if|then)\b/i;
    if (!socraticPattern.test(hint)) {
      return {
        isValid: false,
        feedback: 'FAILED: Hint lacks Socratic questioning structure',
        rewriteSuggestion: 'Add open-ended questions: "What if...", "Have you considered...", "How does... apply here?"'
      };
    }

    return {
      isValid: true,
      feedback: 'PASSED: Hint follows Socratic Method and enables productive struggle'
    };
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
