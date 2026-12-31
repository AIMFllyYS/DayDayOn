import 'server-only'
import { and, asc, count, eq, gt, gte, inArray, lt, or } from 'drizzle-orm'
import {
  addDays,
  combineLocal,
  daysBetween,
  eachLocalDate,
  localDateOf,
  localTimeOf,
} from '@/lib/time'
import type { DbOrTx } from '@/server/db/client'
import { todos, todoEvents, todoGroups } from '@/server/db/schema'
import type { Clock } from '../checkins/rules'
import { loadClock } from '../checkins/clock'

export function dayBoundary(day: string, clock: Clock) {
  return combineLocal(day, String(clock.dayStartHour).padStart(2, '0') + ':00', clock.timeZone)
}

// 读当前仍存在的待办，每项只出现一次。完成→恢复不会残留，重新完成取最后一次。
export async function readActivity(
  db: DbOrTx,
  userId: string,
  clock: Clock,
  from: string,
  to: string,
) {
  const start = dayBoundary(from, clock)
  const end = dayBoundary(addDays(to, 1), clock)
  const inside = (column: typeof todos.createdAt | typeof todos.doneAt) =>
    and(gte(column, start), lt(column, end))
  const rows: Activity[] = []
  let after: string | undefined
  for (;;) {
    const batch = await db
      .select({
        id: todos.id,
        title: todos.title,
        group: todoGroups.name,
        created: todos.createdAt,
        done: todos.doneAt,
        due: todos.dueAt,
        priority: todos.priority,
      })
      .from(todos)
      .innerJoin(todoGroups, eq(todos.groupId, todoGroups.id))
      .where(
        and(
          eq(todos.userId, userId),
          eq(todoGroups.userId, userId),
          after ? gt(todos.id, after) : undefined,
          or(inside(todos.createdAt), and(eq(todos.status, 'done'), inside(todos.doneAt))),
        ),
      )
      .orderBy(asc(todos.id))
      .limit(500)
    for (const t of batch) {
      rows.push({
        ...t,
        created: t.created.toISOString(),
        done: t.done?.toISOString() ?? null,
        due: t.due?.toISOString() ?? null,
      })
    }
    if (batch.length < 500) break
    after = batch.at(-1)?.id
  }
  return rows
}

type Activity = {
  id: string
  title: string
  group: string
  created: string
  done: string | null
  due: string | null
  priority: string
}

export function summarizeActivity(rows: Activity[], clock: Clock, from: string, to: string) {
  const dates = new Map(
    eachLocalDate(from, to).map((day) => [day, { day, created: 0, completed: 0 }]),
  )
  const hours = Array<number>(24).fill(0)
  const groups = new Map<string, number>()
  let created = 0,
    completed = 0,
    sameDay = 0,
    overdue = 0
  for (const row of rows) {
    const first = localDateOf(row.created, clock.timeZone, clock.dayStartHour)
    const creation = dates.get(first)
    if (creation) {
      creation.created++
      created++
    }
    if (!row.done) continue
    const last = localDateOf(row.done, clock.timeZone, clock.dayStartHour)
    const finish = dates.get(last)
    if (!finish) continue
    finish.completed++
    completed++
    if (first === last) sameDay++
    if (row.due && row.done > row.due) overdue++
    const h = Number(localTimeOf(row.done, clock.timeZone).slice(0, 2))
    hours[h] = (hours[h] ?? 0) + 1
    groups.set(row.group, (groups.get(row.group) ?? 0) + 1)
  }
  return {
    from,
    to,
    ...clock,
    created,
    completed,
    sameDay,
    overdue,
    daily: [...dates.values()],
    hours,
    groups: Object.fromEntries(groups),
  }
}

export async function completionStats(
  db: DbOrTx,
  userId: string,
  now: Date,
  params: { from?: string; to?: string },
) {
  const clock = await loadClock(db, userId)
  const to = params.to ?? localDateOf(now, clock.timeZone, clock.dayStartHour)
  const from = params.from ?? addDays(to, -6)
  const span = daysBetween(from, to)
  if (span < 0 || span > 365) return { error: '请按起止日期顺序查询，每次最多 366 天。' }
  const [rows, counts] = await Promise.all([
    readActivity(db, userId, clock, from, to),
    db
      .select({ type: todoEvents.eventType, n: count() })
      .from(todoEvents)
      .where(
        and(
          eq(todoEvents.userId, userId),
          gte(todoEvents.occurredAt, dayBoundary(from, clock)),
          lt(todoEvents.occurredAt, dayBoundary(addDays(to, 1), clock)),
          inArray(todoEvents.eventType, ['completed', 'reopened']),
        ),
      )
      .groupBy(todoEvents.eventType)
      .limit(2),
  ])
  return {
    ...summarizeActivity(rows, clock, from, to),
    completionEvents: counts.find((c) => c.type === 'completed')?.n ?? 0,
    reopenEvents: counts.find((c) => c.type === 'reopened')?.n ?? 0,
  }
}
