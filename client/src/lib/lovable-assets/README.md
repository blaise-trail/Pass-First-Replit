# Lovable Assets Migration

This folder contains migrated assets from the Lovable project (https://github.com/blaise-trail/git-my-stuff-over).

## Contents

- **examWeighting.ts** - Pearson VUE exam structure configuration for:
  - National Salesperson Exam (80 scored questions)
  - National Broker Exam (80 scored questions)
  - Texas State Salesperson Exam (30 scored questions)
  - Texas State Broker Exam (50 scored questions)

## Usage

```typescript
import { 
  NATIONAL_SALESPERSON_EXAM_STRUCTURE,
  STATE_SALESPERSON_EXAM_STRUCTURE,
  getExamStructure,
  buildWeightedDistribution
} from '@/lib/lovable-assets/examWeighting';
```

## Future Assets to Migrate

- Study Guide components (Section I concepts)
- Quiz/Test-out functionality
- Performance tracking components
- Behavior pattern detection

## Notes

- All dependencies (framer-motion, lucide-react, etc.) are already installed in the current project
- No database migrations or schema changes were made
- Admin import tool at /admin/import ready for bulk question uploads
