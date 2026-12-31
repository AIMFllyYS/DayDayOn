import { checkinToInput } from '@/features/checkin/format'
import type { ReportPosterInput } from '@/features/checkin/share/report-poster'
import type { DailyShare } from './schemas'
export type Card = { id: string; ids: string[]; input: ReportPosterInput }

// 同一目标的三餐复用原报告的全天食单，其他板块逐次保留，跳过记录单独成卡。
export function reportSeries(data: DailyShare, pet: ReportPosterInput['pet']): Card[] {
  const series = new Map<string, Card>()
  for (const { checkin: c, goal, period } of data.reports) {
    const meal = c.module === 'diet' && c.verdict?.metrics.skipped !== 1
    const key = meal ? goal.id : c.id
    const prev = series.get(key)
    const verdict = c.verdict ?? {
      version: 1,
      isValid: c.isValid,
      score: c.score,
      scoreMax: null,
      detail: '历史记录 · 未保存详细评语',
      checks: [],
      metrics: {},
      facts: null,
      citations: [],
      advice: [],
      refereeRunId: null,
      offline: true,
    }
    const input = {
      module: c.module,
      goal,
      period,
      verdict,
      subject: checkinToInput(c),
      today: data.date,
      pet,
      todayCheckins: meal ? [...(prev?.input.todayCheckins ?? []), c] : undefined,
    }
    series.set(key, { id: key, ids: [...(prev?.ids ?? []), c.id], input })
  }
  return [...series.values()]
}
