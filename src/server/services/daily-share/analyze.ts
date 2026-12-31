import 'server-only'
import { promptFacts, visibleDay } from '@/features/daily-share/model'
import type { AnalysisInput } from '@/features/daily-share/schemas'
import { dailySharePrompt } from '@/server/ai/prompts/daily-share'
import { runAi } from '@/server/ai/run'
import { ApiError } from '@/server/api/errors'
import { db } from '@/server/db/client'
import { getDailyShare } from './index'

export async function analyzeDay(
  userId: string,
  ip: string,
  idempotencyKey: string,
  input: AnalysisInput,
) {
  const data = await getDailyShare(db, userId, new Date())
  if (data.version !== input.version)
    throw new ApiError('VALIDATION_FAILED', '今日记录已更新，请重新打开分享')
  const facts = promptFacts(visibleDay(data, input.visibility, input.excluded))
  const content = JSON.stringify({ facts, note: input.note })
  const result = await runAi({
    userId,
    ip,
    idempotencyKey,
    prompt: {
      ...dailySharePrompt,
      estimatedInputTokens:
        new TextEncoder().encode(content + dailySharePrompt.system).length + 1200,
    },
    messages: [{ role: 'user', content }],
  })
  if (!result.ok)
    throw new ApiError('AI_RECOGNITION_FAILED', '未能生成今日总结', { aiRunId: result.aiRunId })
  const allowed = new Set(facts.events.map((e) => e.index))
  const moments = result.output.moments
    .filter(({ index }) => allowed.delete(index))
    .sort((a, b) => a.index - b.index)
  return {
    ...result.output,
    moments,
  }
}
