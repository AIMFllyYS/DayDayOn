import 'server-only'
import { and, asc, eq, gt, countDistinct, inArray } from 'drizzle-orm'
import type { CheckinPayload } from '@/features/checkin/schemas'
import type { DailyShare } from '@/features/daily-share/schemas'
import { calendarDateOf, daysBetween, formatDuration, localDateOf, localTimeOf } from '@/lib/time'
import { sha256Hex } from '@/server/crypto'
import type { DbOrTx } from '@/server/db/client'
import { checkinColumns, toCheckinDto } from '../checkins/goal'
import { goalPeriodProgress } from '@/features/goal/period'
import { checkins, goals, profiles, goalFieldVersions } from '@/server/db/schema'
import { getDashboardToday } from '../dashboard'
import { readActivity, summarizeActivity } from '../todos/activity'
import { loadClock } from '../checkins/clock'

function recordLabel(p: CheckinPayload, name: string) {
  switch (p.module) {
    case 'exercise':
      return p.category
    case 'diet':
      return { breakfast: '早餐', lunch: '午餐', dinner: '晚餐', snack: '加餐' }[p.mealType]
    case 'study':
      return p.what
    case 'sleep':
      return '睡眠'
    case 'custom':
      return name
  }
}

async function records(db: DbOrTx, userId: string, date: string) {
  function page(after?: string) {
    return db
      .select({
        row: checkinColumns,
        fields: goalFieldVersions.fields,
        start: goals.createdAt,
        deadline: goals.deadlineDate,
        kind: goals.targetKind,
        value: goals.targetValue,
        id: checkins.id,
        goalId: goals.id,
        title: goals.title,
        module: goals.module,
        at: checkins.occurredAt,
        payload: checkins.payload,
        seconds: checkins.durationSeconds,
        verdict: checkins.verdict,
      })
      .from(checkins)
      .innerJoin(goals, eq(goals.id, checkins.goalId))
      .leftJoin(
        goalFieldVersions,
        and(
          eq(goalFieldVersions.goalId, goals.id),
          eq(goalFieldVersions.version, checkins.fieldVersion),
        ),
      )
      .where(
        and(
          eq(checkins.userId, userId),
          eq(goals.userId, userId),
          eq(checkins.localDate, date),
          after ? gt(checkins.id, after) : undefined,
        ),
      )
      .orderBy(asc(checkins.id))
      .limit(250)
  }
  let batch = await page()
  const all = [...batch]
  while (batch.length === 250) {
    batch = await page(batch.at(-1)?.id)
    all.push(...batch)
  }
  return all
}

export async function getDailyShare(db: DbOrTx, userId: string, now: Date): Promise<DailyShare> {
  const [dashboard, clock, [profile]] = await Promise.all([
    getDashboardToday(db, userId, now),
    loadClock(db, userId),
    db
      .select({ nickname: profiles.nickname })
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .limit(1),
  ])
  const { localDate: date, completion, streak, mood, weight, steps } = dashboard
  const [tasks, logs] = await Promise.all([
    readActivity(db, userId, clock, date, date),
    records(db, userId, date),
  ])
  const { created, completed, sameDay } = summarizeActivity(tasks, clock, date, date)
  const events: DailyShare['events'] = []
  const day = (iso: string) => localDateOf(iso, clock.timeZone, clock.dayStartHour)
  function push(
    kind: DailyShare['events'][number]['kind'],
    title: string,
    order: string,
    important = false,
    sourceId?: string,
  ) {
    const time =
      (calendarDateOf(order, clock.timeZone) === date ? '' : '次日 ') +
      localTimeOf(order, clock.timeZone)
    events.push({ kind, title, time, order, important, sourceId })
  }
  let backlog = 0
  for (const t of tasks) {
    const first = day(t.created)
    if (first === date) push('created', t.title, t.created)
    if (t.done && day(t.done) === date) {
      const old = daysBetween(first, date) >= 7
      if (old) backlog++
      push(
        'completed',
        t.title,
        t.done,
        old || t.priority === 'urgent-important' || t.priority === 'important-not-urgent',
      )
    }
  }
  const summary: DailyShare['goals'] = []
  const seen = new Set<string>()
  for (const g of dashboard.goals) {
    seen.add(g.goalId)
    const items = logs.filter((r) => r.goalId === g.goalId)
    const skip = items.some((r) => r.verdict?.metrics?.skipped === 1)
    const pending = items.some((r) => r.verdict?.settlement === 'pending')
    const { value, target, done } = g.progress
    const fmt = (n: number) => (g.target.kind === 'duration' ? formatDuration(n) : String(n))
    summary.push({
      goalId: g.goalId,
      title: g.title,
      module: g.module,
      detail: skip ? '' : fmt(value) + ' / ' + fmt(target),
      progress: skip ? 0 : Math.min(1, value / Math.max(1, target)),
      state: skip
        ? '已跳过'
        : done
          ? '达成'
          : pending
            ? '待结算'
            : items.length
              ? '已记录'
              : '待打卡',
    })
  }
  for (const r of logs) {
    const skip = r.verdict?.metrics?.skipped === 1
    if (!seen.has(r.goalId)) {
      seen.add(r.goalId)
      summary.push({
        goalId: r.goalId,
        title: r.title,
        module: r.module,
        detail: '',
        progress: 0,
        state: skip ? '已跳过' : '额外记录',
      })
    }
    const detail = skip
      ? '跳过 ' + r.title
      : recordLabel(r.payload, r.title) + (r.seconds ? ' · ' + formatDuration(r.seconds) : '')
    push('record', detail, r.at.toISOString(), false, r.id)
  }
  events.sort((a, b) => a.order.localeCompare(b.order))
  const ids = [...new Set(logs.map((l) => l.goalId))]
  const days = ids.length
    ? await db
        .select({ id: checkins.goalId, n: countDistinct(checkins.localDate) })
        .from(checkins)
        .where(
          and(
            eq(checkins.userId, userId),
            inArray(checkins.goalId, ids),
            eq(checkins.isValid, true),
          ),
        )
        .groupBy(checkins.goalId)
        .limit(ids.length)
    : []
  const reports = logs
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .map((r) => ({
      checkin: toCheckinDto({ ...r.row, parsedText: null, aiRunId: null, note: null }),
      goal: {
        id: r.goalId,
        title: r.title,
        module: r.module,
        fields: r.fields,
        fieldVersion: r.row.fieldVersion,
        target: dashboard.goals.find((g) => g.goalId === r.goalId)?.target ?? {
          kind: r.kind,
          value: r.value,
        },
      },
      period: goalPeriodProgress(
        days.find((x) => x.id === r.goalId)?.n ?? 0,
        localDateOf(r.start, clock.timeZone, clock.dayStartHour),
        r.deadline,
      ),
    }))
  const data = {
    reports,
    date,
    nickname: profile?.nickname ?? '',
    streak,
    ...completion,
    created,
    completed,
    sameDay,
    backlog,
    steps: steps.todaySteps,
    mood,
    weight: weight.latest?.localDate === date ? weight.latest.weightGrams / 1000 : null,
    goals: summary,
    events,
  }
  return { ...data, version: await sha256Hex(JSON.stringify(data)) }
}
