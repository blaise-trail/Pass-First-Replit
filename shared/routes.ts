import { z } from 'zod';
import { insertUserSchema, insertChatSchema, users, questions, mastery, chatHistory } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  users: {
    create: {
      method: 'POST' as const,
      path: '/api/users',
      input: insertUserSchema,
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/users/:username',
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/users/:id',
      input: insertUserSchema.partial(),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
      },
    }
  },
  questions: {
    list: {
      method: 'GET' as const,
      path: '/api/questions',
      input: z.object({
        section: z.string().optional(),
        limit: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof questions.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/questions/:id',
      responses: {
        200: z.custom<typeof questions.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
  mastery: {
    get: {
      method: 'GET' as const,
      path: '/api/mastery/:userId',
      responses: {
        200: z.object({
          readiness: z.number(),
          heatMap: z.array(z.object({
            section: z.string(),
            score: z.number(),
            status: z.enum(['green', 'amber', 'red']),
          })),
          masteredCount: z.number(),
        }),
      },
    },
  },
  chat: {
    socratic: {
      method: 'POST' as const,
      path: '/api/chat/socratic',
      input: z.object({
        userId: z.number(),
        message: z.string(),
        context: z.string().optional(), // Question ID or topic
        userProfile: z.record(z.unknown()).optional(), // UserBehaviorProfile from Orchestrator
        questionContext: z.record(z.unknown()).optional(), // QuestionContext from Orchestrator
      }),
      responses: {
        200: z.object({
          response: z.string(),
        }),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
