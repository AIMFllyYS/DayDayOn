import * as z from 'zod'
import { CheckinSchema } from '@/features/checkin/schemas'
import { FieldDefSchema, TargetSchema } from '@/features/goal/schemas'
import { LocalDateSchema, ModuleSchema } from '@/features/shared/schemas'

export const VisibilitySchema = z.object({
  nickname: z.boolean(),
  pet: z.boolean(),
  goals: z.boolean(),
  details: z.boolean(),
  tasks: z.boolean(),
  titles: z.boolean(),
  created: z.boolean(),
  time: z.boolean(),
  steps: z.boolean(),
  mood: z.boolean(),
  weight: z.boolean(),
})
export type Visibility = z.infer<typeof VisibilitySchema>

const event = z.object({
  kind: z.enum(['record', 'created', 'completed']),
  title: z.string(),
  time: z.string(),
  important: z.boolean(),
  sourceId: z.string().optional(),
  order: z.string(),
})
export const DailyShareSchema = z
  .object({
    version: z.string(),
    reports: z.array(
      z.object({
        checkin: CheckinSchema,
        goal: z.object({
          id: z.string(),
          title: z.string(),
          module: ModuleSchema,
          fields: z.array(FieldDefSchema).nullable(),
          fieldVersion: z.number().nullable(),
          target: TargetSchema,
        }),
        period: z.object({ done: z.number(), total: z.number() }),
      }),
    ),
    date: LocalDateSchema,
    nickname: z.string(),
    streak: z.number(),
    done: z.number(),
    planned: z.number(),
    created: z.number(),
    completed: z.number(),
    sameDay: z.number(),
    backlog: z.number(),
    steps: z.number(),
    mood: z.number().nullable(),
    weight: z.number().nullable(),
    goals: z.array(
      z.object({
        goalId: z.string().optional(),
        title: z.string(),
        module: ModuleSchema,
        detail: z.string(),
        state: z.enum(['达成', '已记录', '待打卡', '已跳过', '额外记录', '待结算']),
        progress: z.number(),
      }),
    ),
    events: z.array(event),
  })
  .meta({ id: 'DailyShare' })
export type DailyShare = z.infer<typeof DailyShareSchema>
export const AnalysisInputSchema = z.object({
  version: z.string().length(64),
  visibility: VisibilitySchema,
  excluded: z.array(z.string().max(64)).max(2000),
  note: z.string().trim().max(500),
})
export type AnalysisInput = z.infer<typeof AnalysisInputSchema>
export const DraftSchema = z
  .object({
    title: z.string().trim().min(1).max(16),
    summary: z.string().trim().min(1).max(80),
    message: z.string().trim().min(1).max(30),
    moments: z
      .array(
        z.object({
          index: z.number().int().nonnegative(),
          caption: z.string().trim().min(1).max(14),
        }),
      )
      .max(3),
  })
  .meta({ id: 'DailyShareDraft' })
export type Draft = z.infer<typeof DraftSchema>
