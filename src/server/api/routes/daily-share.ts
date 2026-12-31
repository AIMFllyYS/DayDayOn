import 'server-only'
import { createRoute, OpenAPIHono } from '@hono/zod-openapi'
import { DailyShareSchema, AnalysisInputSchema, DraftSchema } from '@/features/daily-share/schemas'
import { db } from '@/server/db/client'
import { getDailyShare } from '@/server/services/daily-share'
import { analyzeDay } from '@/server/services/daily-share/analyze'
import type { AppEnv } from '../app'
import { requireOnboarded, requireUser } from '../middleware/auth'
import { idempotency } from '../middleware/idempotency'
import { rateLimit } from '../middleware/rate-limit'
import { AUTH_ERRORS, errorResponses, IdempotencyHeadersSchema } from '../schemas'

const today = createRoute({
  method: 'get',
  path: '/daily-share/today',
  tags: ['dashboard'],
  summary: '本人的今日足迹',
  middleware: [requireUser, requireOnboarded] as const,
  responses: {
    200: {
      content: { 'application/json': { schema: DailyShareSchema } },
      description: '当前打卡日内的记录与待办',
    },
    ...errorResponses(...AUTH_ERRORS, 'USER_NOT_FOUND'),
  },
})
const analyze = createRoute({
  method: 'post',
  path: '/daily-share/analyze',
  tags: ['dashboard'],
  summary: '生成今日分享文案草稿',
  middleware: [
    requireUser,
    requireOnboarded,
    rateLimit({ rule: { name: 'daily-share-minute', windowSeconds: 60, max: 6 }, by: 'user' }),
    idempotency({ storeBody: false }),
  ] as const,
  request: {
    headers: IdempotencyHeadersSchema,
    body: { required: true, content: { 'application/json': { schema: AnalysisInputSchema } } },
  },
  responses: {
    200: {
      content: { 'application/json': { schema: DraftSchema } },
      description: '仅返回可编辑草稿',
    },
    ...errorResponses(
      ...AUTH_ERRORS,
      'USER_NOT_FOUND',
      'VALIDATION_FAILED',
      'QUOTA_INSUFFICIENT',
      'IDEMPOTENCY_KEY_REUSED',
      'REQUEST_IN_PROGRESS',
      'AI_RECOGNITION_FAILED',
      'RATE_LIMITED',
      'AI_PAUSED',
    ),
  },
})

export const dailyShareRoutes = new OpenAPIHono<AppEnv>()
  .openapi(today, async (c) => {
    c.header('Cache-Control', 'private, no-store')
    return c.json(await getDailyShare(db, c.get('user').id, new Date()), 200)
  })
  .openapi(analyze, async (c) =>
    c.json(
      await analyzeDay(
        c.get('user').id,
        c.get('ip'),
        c.req.valid('header')['idempotency-key'],
        c.req.valid('json'),
      ),
      200,
    ),
  )
