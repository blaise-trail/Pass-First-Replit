# PassFirst AI - Texas Real Estate Exam Prep Platform

## Overview
PassFirst AI is a Harvard-style Socratic AI mentor platform designed to guide students through the Texas Real Estate Exam preparation. It focuses on helping students understand concepts without providing direct answers. Key features include a Bento Grid dashboard, behavioral pattern detection, spaced repetition learning, and scalable administration for question management. The platform aims to improve learning efficiency and retention, leveraging AI for personalized Socratic guidance.

## User Preferences
I want the AI to act as a Harvard-trained mentor—professional, intellectually challenging, and never giving generic encouragement. The mentor should be direct, immediately starting with diagnostic questions if an answer is incorrect, and challenging specific misconceptions. It should acknowledge recurring patterns of mistakes. The AI must never give answers away, even when asked directly, and should enforce a strict "Sundar Standard" for responses: exactly two sentences, with the first contrasting the wrong choice with the correct legal fact, and the second posing a direct Socratic question. The AI should also detect and address biases like anchoring and rushing, providing specific feedback.

## System Architecture
The platform is built with a React + Vite frontend and an Express + Node.ts backend, using PostgreSQL (Neon) with Drizzle ORM. Styling is handled by Tailwind CSS with shadcn/ui components, adhering to a Navy (#1E3A5F) and Gold (#DB8B0D) theme. Client-side routing is managed by Wouter.

**Key Technical Implementations & Features:**
- **Socratic AI Mentor**: Integrates Gemini 2.5 Pro via Replit AI Integrations. It employs a Calibrated Socratic Protocol, including diagnostic questions, pattern recognition, and pivot questions, all grounded in question explanations and Pearson VUE metadata. It includes an Advanced Cognitive Layer with features like Bias Detection, Rushing Detection, Persistent Memory for mistakes, and an Anti-Hallucination Check for explanations.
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
- **AI Integration**: Gemini 2.5 Pro (via Replit AI Integrations)
- **Styling**: Tailwind CSS, shadcn/ui
- **Routing**: Wouter
- **Animation**: `framer-motion`
- **Icons**: `lucide-react`
- **Theming**: `next-themes`