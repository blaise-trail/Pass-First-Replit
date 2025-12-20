import { db } from './db';
import { questions, mastery } from '@shared/schema';
import { sql } from 'drizzle-orm';
import * as fs from 'fs';
import * as path from 'path';

interface ContractQuestion {
  id: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string;
  explanation: string;
  reference: string;
  topic: string;
  subtopic: string;
  difficulty: string;
  course_type: string;
  cognitive_level: string;
  section: string;
  subsection: string;
}

async function seedContractQuestions() {
  try {
    // Load JSON file
    const jsonPath = path.join(process.cwd(), 'attached_assets', 'section_4d_sales_contracts_1766209525099.json');
    const jsonData = fs.readFileSync(jsonPath, 'utf-8');
    const questionsData: ContractQuestion[] = JSON.parse(jsonData);

    console.log(`Loading ${questionsData.length} contract questions...`);

    // Insert questions
    for (const q of questionsData) {
      // Detect math_involved: check if question contains numbers (like "350,000" or "$15,000")
      const hasMath = /\$?[\d,]+/.test(q.question_text);

      await db.insert(questions).values({
        sourceId: q.id,
        section: q.section,
        subsection: q.subsection,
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
      }).onConflictDoNothing();

      console.log(`✓ Inserted ${q.id} (math_involved: ${hasMath})`);
    }

    console.log(`✓ All ${questionsData.length} contract questions inserted`);

    // Update heat map: Set Contracts section to AMBER (60-75% accuracy)
    // For user ID 1 (default user), update Contracts mastery
    await db
      .update(mastery)
      .set({
        score: 70, // Set to amber (60-75)
        lastActive: new Date(),
      })
      .where(sql`"user_id" = 1 AND section = 'Contracts'`);

    console.log('✓ Updated heat map: Contracts section set to AMBER');
    console.log('\n✅ Seed complete! Questions are live and Socratic Engine can see explanation field.');

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

seedContractQuestions();
