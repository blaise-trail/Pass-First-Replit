# PassFirst AI - Texas Real Estate Exam Prep Platform

## Overview
PassFirst AI is a Harvard-style Socratic AI mentor platform designed to guide students through the Texas Real Estate Exam preparation. It focuses on helping students understand concepts without providing direct answers. Key features include a Bento Grid dashboard, behavioral pattern detection, spaced repetition learning, and scalable administration for question management. The platform aims to improve learning efficiency and retention, leveraging AI for personalized Socratic guidance.

## User Preferences
The AI mentor should be direct, intellectually challenging, and never give generic encouragement. It should immediately address misconceptions when a student answers incorrectly, using relatable real-life analogies. The mentor must never give answers away directly. Responses should be written at a 6th grade reading level using everyday words and short sentences.

## Recent Changes (December 2024)
- **Socratic Mentor Orchestrator**: Three-agent system for "Need Help" cascade flow:
  - **Analyzer Agent**: Classifies errors into signal types (math, legal, keyword, acreage, hierarchy)
  - **Responder Agent**: Generates dynamic Socratic responses based on learner style (analytical vs narrative)
  - **Validator Agent**: Ensures Socratic integrity - blocks answer reveals, enforces question endings
  - **Anchoring Bias Detection**: Identifies when students repeatedly focus on the same distractor numbers in math questions
  - **Visual Anchor System**: Maps signals to educational SVGs (t-chart.svg, acreage-logic.svg, texas-shield.svg, trec-hierarchy.svg)
- **Human Calculator Trophy**: Integrated into dashboard milestone system. Earned by scoring 90%+ on 50-question Math Sprint. Persisted via localStorage.
- **NeedHelpDrawer Component**: Displays contextual Socratic guidance with signal badges, visual anchors, and anchoring bias nudges.
- **Math Sprint Mode**: New 15-question math practice quiz accessible from sidebar. Features "Need Help?" button that opens Math Reference Handbook directly to the relevant page when students answer incorrectly.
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