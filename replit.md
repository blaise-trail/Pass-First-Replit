# PassFirst AI - Texas Real Estate Exam Prep Platform

## Project Overview
A Harvard-style Socratic AI mentor platform guiding students through exam preparation without giving direct answers. Features include Bento Grid dashboard, behavioral pattern detection, and scalable admin question management.

## Architecture

### Frontend (React + Vite)
- **Pages**: Dashboard, Practice, Onboarding, Admin Import
- **Components**: ReadinessGauge, HeatMap, SocraticDrawer, AdminImport UI
- **Styling**: Tailwind CSS with shadcn/ui components, dark mode support
- **Routing**: Wouter (lightweight client-side routing)

### Backend (Express + Node.ts)
- **Database**: PostgreSQL (Neon) with Drizzle ORM
- **API Routes**: Users, Questions, Mastery tracking, Socratic chat, Admin endpoints
- **AI Integration**: OpenAI GPT-4o via Replit AI Integrations
- **Storage**: DatabaseStorage with in-memory fallback

### Database Schema
- **users** - User profiles with track (salesperson/broker) and learning preferences
- **questions** - 2,015+ questions mapped to Pearson VUE outline with math_involved detection
- **mastery** - Topic-based performance scores (0-100) synced to heat map
- **chatHistory** - Conversation history for Socratic mentor interactions

## Features Implemented

### 1. Socratic AI Mentor (Complete - Gemini 2.5 Pro)
- **Gemini Integration**: Uses Replit AI Integrations for Gemini 2.5 Pro access (no API key needed, billed to credits)
- **Grounding**: AI uses question.explanation and Pearson VUE metadata as primary source of truth
- **Socratic Protocol**:
  - NEVER gives answers away, even when asked directly
  - Analyzes student's specific incorrect choice to identify misconceptions
  - Provides conceptual bridges based on official explanation
  - Hidden Review validation filters any answer-revealing responses
- **Auto-Opening Drawer**: Slides open automatically when student gets wrong answer
- **Tailored Prompts**: Initial prompt customized to the specific question and user's incorrect choice
- **Behavioral Detection**: Skimmer, Second-Guesser, Math-Phobe pattern recognition
- **Tone**: Professional, encouraging, intellectually challenging (like a high-end real estate coach)

### 2. Dashboard (Complete)
- Pass Probability gauge (readiness metric)
- Heat Map showing topic scores (green/amber/red status)
- Mastery counter (topics > 90% score)
- Real-time synchronization with database

### 5. Mastery Gate System (Complete)
- **Mastery Thresholds**
  - ≥80% section score = Mastered (Green badge earned)
  - <65% subsection score = At Risk (Red indicator)
  - Between = In Progress (Amber)
  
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

### Current Session - Mastery Gate System Complete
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
