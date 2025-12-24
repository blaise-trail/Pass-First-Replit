# PassFirst AI - Texas Real Estate Exam Prep Platform

## Overview
PassFirst AI is a Harvard-style Socratic AI mentor platform designed to guide students through the Texas Real Estate Exam preparation. It focuses on helping students understand concepts without providing direct answers. Key features include a Bento Grid dashboard, behavioral pattern detection, spaced repetition learning, and scalable administration for question management. The platform aims to improve learning efficiency and retention, leveraging AI for personalized Socratic guidance.

## User Preferences
The AI mentor should be direct, intellectually challenging, and never give generic encouragement. It should immediately address misconceptions when a student answers incorrectly, using relatable real-life analogies. The mentor must never give answers away directly. Responses should be written at a 6th grade reading level using everyday words and short sentences.

## Recent Changes (December 2024)

### Section VIII Warm Welcome & UI Polish (Dec 24)
- **Warm Welcome Flow**: When entering a Section VIII (Math) subsection with 0% mastery, the Socratic Mentor auto-opens with the Snowball SVG and an introductory message explaining the amortization metaphor BEFORE the user answers. Triggered once per subsection per session via sessionStorage.
- **openWarmWelcome Method**: New SocraticDrawer method specifically for the "first touch" experience on hard topics.
- **Shimmer Hint Effect**: Replaced aggressive pulse animation with subtle shimmer sweep when hint is triggered (2 consecutive wrong answers).
- **Trigger Hint Reset**: Fixed edge case where triggerHint state persisted across question changes.

### Adaptive Intelligence & Amortization (Dec 24)
- **Invisible Hand (Adaptive Difficulty)**: Hidden difficulty levels (1-3) per subtopic. 3 correct in a row = level up. 2 wrong in a row = level down + SM hint trigger.
- **subtopicDifficulty Table**: New database table tracking user progress per section/subsection with streak counters.
- **Amortization Snowball SVG**: New visual aid showing "Snowball & Sun" metaphor for loan amortization (early payments = mostly interest, late payments = mostly principal).
- **Amortization Signal**: New signal type in orchestrator detects amortization-specific questions and shows snowball SVG.
- **legal_reference.json Update**: Added "amortization" entry with analytical (payment breakdown formula) and narrative (Snowball & Sun story) metaphors.
- **Dashboard Section Expansion**: Section cards are expandable to show individual subsection progress bars (already implemented via Collapsible).

### Logic & Intelligence Sync (Dec 24)
- **Daily Challenge Integration**: Added "Need Help?" button that appears after wrong answers only, triggering unified SM Chat via openOrchestrated().
- **Mastery Challenge Conversion**: Changed from bulk submission to immediate feedback per question. User now sees correct/wrong after each answer with confetti on correct.
- **Confetti Protocol**: Correct answers trigger confetti celebration in Daily Challenge and Mastery Challenge (matching Practice and Math Sprint modes).
- **Unified SM Chat**: All help interactions now flow through a single SocraticDrawer component. Removed redundant MathSocraticDrawer to eliminate UI clutter.
- **openOrchestrated() Method**: New entry point for AI-orchestrated responses with signal metadata, visual anchors, and context-aware links.
- **Inline SVG Rendering**: Visual anchors (T-Chart, Texas Shield, TREC Hierarchy, Acreage Logic, Amortization Snowball) display inline within chat bubbles based on signal type.
- **Context-Aware Action Buttons**: Math/Amortization signals show "Open Math Handbook" button; Legal/Hierarchy signals show "View Legal Cheat Sheet" button.
- **Property Metaphors**: Orchestrator uses Two-Container Rule (analytical) or Personal Backpack vs Shared Suitcase story (narrative) for property ownership questions.
- **legal_reference.json**: Knowledge base with Texas-specific facts (Property Ownership, Homestead, Agency, Timelines, TREC Hierarchy, Amortization) with analytical and narrative metaphors.

### Socratic Mentor Orchestrator (Dec 23)
- **Three-Agent Architecture**: Analyzer (signal classification), Responder (dynamic Socratic hints), Validator (integrity checks)
- **Anchoring Bias Detection**: Identifies when students repeatedly focus on the same distractor numbers in math questions
- **Visual Anchor System**: Maps signals to educational SVGs (t-chart.svg, acreage-logic.svg, texas-shield.svg, trec-hierarchy.svg)
- **Human Calculator Trophy**: Earned by scoring 90%+ on 50-question Math Sprint. Persisted via POST /api/users/:id/trophies with database backup.
- **Math Sprint Mode**: The Gym (15 questions) and The Challenge (50 questions) with "Need Help?" button that opens unified SM Chat.
- **Math-Only Filter**: Added toggle button on Practice Exams page to filter exclusively for Section VIII (Real Estate Math Calculations) questions.
- **Math Reference Handbook Enhancement**: Modal now supports `initialPage` prop and custom trigger components for programmatic control and contextual navigation.
- **Socratic Mentor Response Structure**: Changed from 3-part to 2-part structure (fix confusion + analogy). Removed mandatory Socratic questions - now ends with reinforcing statements instead.
- **No Follow-up Questions**: Follow-up responses no longer ask questions. Post-processing strips any questions from AI output. Students can use "Ask a General Question" if they need more help.
- **Color Scheme Updates**: Student's wrong answer now highlighted in red (destructive color) instead of gold. Success states use Mastery Green (#22C55E).
- **displayedLabel Fix**: Correct shuffled letter (A/B/C/D) now flows through entire conversation chain.
- **UI Fix**: Practice Mode header now properly sits behind Socratic Drawer (z-index adjusted from z-60 to z-40).

## System Architecture
The platform is built with a React + Vite frontend and an Express + Node.ts backend, using PostgreSQL (Neon) with Drizzle ORM. Styling is handled by Tailwind CSS with shadcn/ui components, adhering to a Navy (#1E3A5F) and Gold (#DB8B0D) theme. Client-side routing is managed by Wouter.

**Key Technical Implementations & Features:**
- **Socratic AI Mentor**: Integrates Gemini 2.5 Flash via Replit AI Integrations. Uses a 2-part response structure: 1) Fix the confusion with the student's specific mistake, 2) Simple real-life analogy connecting to the key distinction. Ends with a reinforcing statement (no questions). Follow-up responses provide explanations only (questions stripped via post-processing). Includes Cognitive Layer with Bias Detection, Rushing Detection, and Repeated Error tracking.
- **Dashboard**: Features a Pass Probability gauge, a Heat Map for topic scores (green/amber/red), and a Mastery counter, all synchronized with the database.
- **Mastery Gate System**: A 4-tier system (Mastered ≥90%, Proficient 75-89%, Developing 60-74%, Needs Attention <60%) for tracking topic mastery.
- **Spaced Repetition System**: Utilizes a 7-level interval system (e.g., 0→3d, 1→7d) for review, with confidence-based overrides.
- **Watchdog Trend Detection**: Alerts users to declining accuracy trends (>10% drop per week).
- **Pattern Analysis**: Tracks topic-specific hit/miss counts and common mistakes to inform Socratic prompts.
- **Section Challenges**: Strictly 10 hard questions per challenge, requiring an 80% score for a badge. Includes license type (salesperson/broker) and study track (national/state/full) filtering.
- **Question Management**: An `/admin/import` interface for bulk uploading questions via drag-and-drop, with JSON validation, batch processing, and smart tagging (e.g., `math_involved` detection, topic normalization).

**Database Schema Highlights:**
- `users`: User profiles with track and learning preferences.
- `questions`: Over 2,015 questions mapped to Pearson VUE outline, with `math_involved` flag.
- `mastery`: Topic-based performance scores.
- `chatHistory`: Socratic mentor conversation logs.
- `spacedRepetition`: Tracks review intervals and consecutive correct answers per question.
- `topicPatterns`: Stores hit/miss counts and common mistakes.
- `subtopicDifficulty`: Adaptive difficulty tracking per user/section/subsection with streak counters.
- `weeklyAccuracy`: Weekly accuracy snapshots for trend detection.

## External Dependencies
- **Database**: PostgreSQL (Neon)
- **ORM**: Drizzle ORM
- **AI Integration**: Gemini 2.5 Flash (via Replit AI Integrations)
- **Styling**: Tailwind CSS, shadcn/ui
- **Routing**: Wouter
- **Animation**: `framer-motion`
- **Icons**: `lucide-react`
- **Theming**: `next-themes`