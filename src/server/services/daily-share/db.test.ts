import { expect, it } from 'vitest'
import { CreateTodoSchema } from '@/features/todo/schemas'
import { DailyShareSchema } from '@/features/daily-share/schemas'
import { db } from '@/server/db/client'
import { profiles, user, goals, checkins } from '@/server/db/schema'
import { createTodo, updateTodo, reorderTodoGroups, listTodoGroups } from '../todos'
import { completionStats } from '../todos/activity'
import { getAgentTodoTimeline } from '../agent/todo-read'
import { getDailyShare } from './index'

// 仅在显式指定的本机一次性测试库运行，跨事务读取排序。
it.runIf(
  process.env.RECAP_DB_TEST === 'yes' &&
    process.env.DATABASE_URL?.includes('@127.0.0.1:23432/postgres'),
)('排序持久化，复盘按日切区分重复完成和最终完成', async () => {
  const id = crypto.randomUUID()
  const now = new Date('2026-12-21T19:30:00Z')
  const at = (m: number) => new Date(now.getTime() + m * 60000)
  const todo = await db.transaction(async (tx) => {
    await tx.insert(user).values({ id, name: 'demo', email: id + '@example.invalid' })
    await tx.insert(profiles).values({ userId: id, nickname: '小满', onboardedAt: now })
    const task = await createTodo(
      tx,
      id,
      CreateTodoSchema.parse({ title: '写日记', newGroupName: '日常' }),
      now,
    )
    await updateTodo(tx, id, task.id, { status: 'done' }, at(1))
    await updateTodo(tx, id, task.id, { status: 'open' }, at(2))
    await updateTodo(tx, id, task.id, { status: 'done' }, at(3))
    await reorderTodoGroups(tx, id, { groupIds: [task.groupId] }, at(4))
    return task
  })
  expect((await listTodoGroups(db, id, at(5))).items[0]?.id).toBe(todo.groupId)
  const date = '2026-12-21'
  const stats = await completionStats(db, id, at(6), { from: date, to: date })
  expect(stats).toMatchObject({ created: 1, completed: 1, completionEvents: 2, reopenEvents: 1 })
  const params = { eventType: 'completed' as const, limit: 1 }
  const first = await getAgentTodoTimeline(id, at(6), params)
  expect(first.events[0]?.localTime).toBe('2026-12-22T03:33')
  const second = await getAgentTodoTimeline(id, at(6), {
    ...params,
    cursor: first.nextCursor ?? undefined,
  })
  expect(second.events[0]?.localTime).toBe('2026-12-22T03:31')
  expect(second.from).toBe(first.from)
  const day = DailyShareSchema.parse(await getDailyShare(db, id, at(6)))
  expect(day).toMatchObject({ date, completed: 1, created: 1, sameDay: 1 })
  expect(day.events.map((e) => e.time)).toEqual(['次日 03:30', '次日 03:33'])
  expect((await getDailyShare(db, id, at(35))).completed).toBe(0)
  const [goal] = await db
    .insert(goals)
    .values({
      userId: id,
      title: '线性代数',
      targetKind: 'duration',
      targetValue: 600,
      module: 'study',
      createdAt: now,
    })
    .returning()
  await db.insert(checkins).values({
    userId: id,
    goalId: goal!.id,
    module: 'study',
    localDate: date,
    occurredAt: at(4),
    payload: { module: 'study', what: '矩阵' },
    durationSeconds: 900,
    note: 'private',
    parsedText: 'unshared',
  })
  const recap = DailyShareSchema.parse(await getDailyShare(db, id, at(6)))
  expect(recap.reports[0]).toMatchObject({
    goal: { title: '线性代数' },
    checkin: { note: null, parsedText: null, payload: { what: '矩阵' } },
    period: { done: 1 },
  })
  expect(recap.done).toBe(1)
})
