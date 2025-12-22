# PassFirst AI - Texas Real Estate Exam Prep Platform

## Project Overview
A Harvard-style Socratic AI mentor platform guiding students through exam preparation without giving direct answers. Features include Bento Grid dashboard, behavioral pattern detection, spaced repetition learning, and scalable admin question management. Theme: Navy (#1E3A5F) and Gold (#DB8B0D).

## Architecture

### Frontend (React + Vite)
- **Pages**: Dashboard, Practice, Challenge, Onboarding, Admin Import
- **Components**: ReadinessGauge, HeatMap, SocraticDrawer, AdminImport UI
- **Styling**: Tailwind CSS with shadcn/ui components, Navy/Gold theme
- **Routing**: Wouter (lightweight client-side routing)

### Backend (Express + Node.ts)
- **Database**: PostgreSQL (Neon) with Drizzle ORM
- **API Routes**: Users, Questions, Mastery tracking, Socratic chat, Admin endpoints
- **AI Integration**: Gemini 2.5 Pro via Replit AI Integrations
- **Storage**: DatabaseStorage with spaced repetition and pattern tracking

### Database Schema
- **users** - User profiles with track (salesperson/broker) and learning preferences
- **questions** - 2,015+ questions mapped to Pearson VUE outline with math_involved detection
- **mastery** - Topic-based performance scores (0-100) synced to heat map
- **chatHistory** - Conversation history for Socratic mentor interactions
- **spacedRepetition** - Tracks review intervals per question (0→3d, 1→7d, etc.)
- **topicPatterns** - Tracks hit/miss counts and common mistakes per topic
- **weeklyAccuracy** - Stores weekly accuracy for Watchdog trend detection

## Features Implemented

### 1. Socratic AI Mentor (Complete - Gemini 2.5 Pro, Calibrated)
- **Gemini Integration**: Uses Replit AI Integrations for Gemini 2.5 Pro access (no API key needed, billed to credits)
- **Grounding**: AI uses question.explanation and Pearson VUE metadata as primary source of truth
- **Calibrated Socratic Protocol**:
  - **Anti-Generic Rule**: NEVER says "Great try!", "That's interesting" - starts IMMEDIATELY with diagnostic questions
  - **Diagnostic Questions**: Challenges specific misconceptions with targeted questions (e.g., "Does a Special Agent actually have power to sign a deed?")
  - **Pattern Recognition**: If topic missed 3+ times, acknowledges the pattern connection
  - **Pivot Questions**: After initial diagnostic, asks WHY the law requires this (understanding vs memorization)
  - NEVER gives answers away, even when asked directly
  - Hidden Review validation filters any answer-revealing responses
- **Auto-Opening Drawer**: Slides open automatically when student gets wrong answer
- **Tailored Prompts**: Initial prompt customized to the specific question and user's incorrect choice
- **Behavioral Detection**: Skimmer, Second-Guesser, Math-Phobe pattern recognition
- **Tone**: Harvard-trained mentor—professional, intellectually challenging, no generic encouragement

### 2. Dashboard (Complete)
- Pass Probability gauge (readiness metric)
- Heat Map showing topic scores (green/amber/red status)
- Mastery counter (topics > 90% score)
- Real-time synchronization with database

### 5. Mastery Gate System (Complete - Updated Thresholds)
- **NEW Mastery Thresholds** (4-tier system)
  - ≥90% = Mastered (Gold badge)
  - 75-89% = Proficient (Blue)
  - 60-74% = Developing (Amber)
  - <60% = Needs Attention (Red)
  
### 6. Spaced Repetition System (Complete)
- **7-Level Intervals**: 0→3d, 1→7d, 2→14d, 3→30d, 4→60d, 5→90d, 6+→180d
- **Confidence Override**: If confidence ≤2, forces 1-day review regardless of level
- **Database**: spacedRepetition table tracks repetitionLevel, nextReviewDate, consecutiveCorrect
- **API**: getDueReviewQuestions(userId) returns questions due for review

### 7. Watchdog Trend Detection (Complete)
- **Declining Trend Alert**: Triggers when accuracy drops >10% in one week
- **Minimum Data**: Requires 5+ attempts per week to calculate
- **Database**: weeklyAccuracy table stores weekly snapshots
- **API**: checkDeclineTrend(userId) returns { hasDecliningTrend, dropPercent }

### 8. Pattern Analysis (Complete)
- **Topic Patterns**: Tracks hit/miss counts per topic per user
- **Common Mistakes**: Records which wrong answers are selected most often
- **Frequently Missed**: getFrequentlyMissedTopics(userId, minMisses=3) for Socratic prompts
- **Database**: topicPatterns table with commonMistakes JSONB field
  
- **Section Challenges**
  - Strictly 10 HARD difficulty questions per challenge
  - 422 error if < 10 hard questions available (no medium fallback)
  - 80% score required to earn badge
  - Badge persisted in masteryChallenge table
  
- **License Type Filtering**
  - Section VII (Broker Case Studies) restricted to broker users
  - 403 error for salesperson users attempting Section VII
  
- **Study Track Filtering**
  - national_only: Shows National sections I-VIII
  - state_only: Shows Texas sections TX-I through TX-VII  
  - full_exam: Shows both National and Texas sections
  
- **API Endpoints**
  - GET /api/mastery/challenge/:section?userId= - Generate 10 hard questions
  - POST /api/mastery/challenge/:section - Submit challenge and check for badge
  - GET /api/mastery/badges/:userId - Get all earned badges
  - GET /api/mastery/all/:userId - Get all section mastery with badge status
  - GET /api/mastery/at-risk/:userId - Get at-risk subsections (<65%)
  - POST /api/mastery/attempt - Record practice attempt
  - GET /api/mastery/track/:userId - Get National vs Texas separate tracking

### 3. Question Management
- **Bulk Import at /admin/import** (Fixed & Working)
  - Drag-and-drop file upload
  - JSON validation with error reporting
  - Validation preview table
  - Auto-sync to database with heat map recalculation
  - Batch processing (50 questions per chunk)

- **Smart Tagging**
  - Auto-detects math_involved ($ % calculation keywords)
  - Topic normalization (contracts → National Contracts)
  - Pearson VUE section mapping

### 4. Migrated Assets from Lovable
- **examWeighting.ts** - Complete Pearson VUE exam structure configuration
  - National Salesperson (80 scored questions)
  - National Broker (80 scored questions)
  - Texas State Salesperson (30 scored questions)
  - Texas State Broker (50 scored questions)
  - Weighted distribution builder for exam generation
  - Location: `client/src/lib/lovable-assets/examWeighting.ts`

## Recent Work

### Current Session - Mastery State & Mentor Sync
1. ✅ **Immediate Sync Logic**:
   - Both daily-challenge.tsx and challenge.tsx invalidate `/api/mastery/grouped` cache on Continue click
   - Dashboard trueMasteredQuestionCount updates instantly when returning from sessions
   
2. ✅ **Mentor's 'Sundar Standard'**:
   - System prompt enforces EXACTLY 2 sentences
   - Sentence 1: Contrast wrong choice vs correct legal fact
   - Sentence 2: Ask one direct question
   - No filler: "I understand", "Keep practicing", "That's interesting" all banned
   
3. ✅ **Mastery Update Fallback**:
   - When newlyMasteredCount = 0, shows: "You're building your streak! Get these right one more time to master them."
   - Uses Slate background with Navy text and Target icon
   
4. ✅ **Styling Finality**:
   - Continue button: Navy (#1E3A5F)
   - Weakest Area card: bg-[#F1F5F9] (Slate) with text-[#1E3A5F] (Navy)
   - Progress indicators: Fresh Green (#28A745) for completed steps

### Previous Session - Mastery Engine Finalization
1. ✅ **PART 1: Modular Cascade System** (gemini-mentor.ts):
   - Rebuilt AI with 3-block "Lego" architecture:
     - Block 1 (Fact): Uses question.explanation from database as source of truth
     - Block 2 (Logical Error Analysis): Identifies specific confusion between wrong and correct answers
     - Block 3 (Socratic Guardrail): Instructions for 2-sentence response format
   - Console logging shows "MODULAR CASCADE - ASSEMBLED PROMPT" with full payload
   - 40-word limit enforced via `enforceWordLimit()` function post-processing
   
2. ✅ **PART 2: Challenge Protocols**:
   - Daily Challenge: Ends at exactly 5 questions via `/api/challenge/daily/:userId`
   - Mastery Challenge: Ends at exactly 10 hard questions via `/api/mastery/challenge/:section`
   - Report Card: Shows "You mastered [X] new questions!" using becameMastered flag from API
   - Both daily-challenge.tsx and challenge.tsx track newlyMasteredCount in real-time
   
3. ✅ **PART 3: UI Cleanup** - All Pink/Magenta Removed:
   - At Risk badge: bg-[#1E3A5F]/10 text-[#1E3A5F] (was red-500)
   - Progress bars: [&>div]:bg-[#1E3A5F] for at-risk sections (was red-500)
   - Subsection cards: border-[#1E3A5F]/30 bg-slate-100/50 (was border-red-200)
   - Hard badge: text-[#1E3A5F] bg-slate-100 (was red-500)
   - Wrong answer states: border-[#1E3A5F] bg-slate-100 (was red-500)

### Previous Session - Nuclear Logic Reset
1. ✅ **Socratic Mentor Fix** (gemini-mentor.ts):
   - Added specific fallback using actual wrongAnswerText instead of generic script
   
2. ✅ **Challenge Limits Fix**:
   - Created `/api/challenge/daily/:userId` endpoint returning exactly 5 random questions
   - Created new `daily-challenge.tsx` page with 5-question flow
   
3. ✅ **Activity Sparkline** (database connected):
   - Added `getLast7DaysActivity(userId)` method to storage
   - Dashboard sparkline now fetches real data from question_attempts table

### Previous Session - Socratic Mentor & UI Polish
1. ✅ **System Prompt Update**: Changed from 35-word limit to 30-50 words with instructional depth
   - Explains legal/professional boundary crossed with consequence
   - Follows with Socratic question about correct professional standard
   - Complete sentences, no fragments
2. ✅ **Pink Kill**: Fixed color issues in dashboard
   - Weakest Area card: Changed from red tint to Slate #F1F5F9
   - Icon background: Changed to Navy #1E3A5F
   - Fix Now button: Changed to Navy instead of destructive red
3. ✅ **Mastery Challenge Report Card**: Session Summary screen
   - Tracks questions achieving True Mastery (2nd consecutive correct)
   - Shows newlyMasteredCount with Fresh Green #28A745
   - Continue button uses Navy #1E3A5F
4. ✅ **UI Polish**:
   - Check Answer button: Tech Blue #007BFF
   - Socratic Drawer: Smoother 400ms slide-in animation

### Previous Session - Mastery Gate System Complete
1. ✅ Built calculateSectionMastery with 80% threshold for Mastered status
2. ✅ Built calculateSubsectionMastery with 65% threshold for At Risk detection
3. ✅ Implemented getChallengeQuestionsFiltered with strict 10 hard questions requirement
4. ✅ Added broker/salesperson filtering for Section VII (403 for salesperson)
5. ✅ Created separate National (I-VIII) vs Texas (TX-I through TX-VII) mastery tracking
6. ✅ Added masteryChallenge table for badge persistence
7. ✅ Connected study track filtering to all mastery endpoints
8. ✅ Frontend challenge page with proper 422 error handling

### Previous Sessions - Lovable Asset Migration
1. ✅ Cloned Lovable project from https://github.com/blaise-trail/git-my-stuff-over
2. ✅ Migrated examWeighting.ts to client/src/lib/lovable-assets/
3. ✅ Created README.md documentation for lovable-assets
4. ✅ Verified dependency compatibility (no updates needed)

### Older Sessions
1. ✅ Built complete Admin Question Manager (/admin/import)
2. ✅ Fixed file upload & drag-and-drop handling
3. ✅ Implemented validation endpoints (POST /api/admin/validate, /api/admin/import)
4. ✅ Added smart-tagging logic with auto-detection
5. ✅ Loaded 30 contract questions (nat_571-600) as POC
6. ✅ Heat map updated: Contracts section AMBER (72% score)

## Remaining Tasks

### Scale to 2,015+ Questions
- Use /admin/import to batch upload remaining questions
- Current capacity: ~50 questions per chunk, can process 1,985 more
- Questions should follow JSON format: id, question_text, option_a/b/c/d, correct_answer, explanation, topic

### Study Guide Components (Future)
- Section I Real Property Concepts (from Lovable)
- Interactive concept explanations
- Test-out quizzes per subsection

### Authentication (Future)
- Admin route at /admin/import currently open (add before production)
- Session management with express-session
- Role-based access control

## Dependency Status
- **framer-motion**: ^11.18.2 (animation library) ✓
- **lucide-react**: ^0.453.0 (icon library) ✓
- **next-themes**: ^0.4.6 (dark mode theming) ✓
- **OpenAI**: ^6.15.0 (AI integration) ✓
- All shadcn/ui components pre-configured ✓

All required dependencies are already installed. No version conflicts detected.

## Development
```bash
npm run dev           # Start dev server (port 5000)
npm run build         # Production build
npm run db:push       # Sync database schema
```

## Deployment
- Ready for publishing via Replit deployment
- Hot module replacement (HMR) enabled
- Environment variables: DATABASE_URL, SESSION_SECRET

## File Locations
- Frontend: `client/src/`
- Backend: `server/`
- Database: `server/db.ts`, `shared/schema.ts`
- Assets: `client/src/lib/lovable-assets/` (newly migrated)
- Admin: `client/src/pages/admin-import.tsx`, `server/utils/admin-utils.ts`
