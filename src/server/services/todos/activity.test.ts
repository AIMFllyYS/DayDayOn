import { it, expect } from 'vitest'
import { dayBoundary, summarizeActivity } from './activity'
const clock = { timeZone: 'Asia/Shanghai', dayStartHour: 4 }
it('凌晨归属上一打卡日，完成与新建独立去重，重新打开不再计完成', () => {
  const item = {
    id: '1',
    title: '论文',
    group: '学习',
    priority: 'urgent-important',
    created: '2026-12-20T20:00:00.000Z',
    done: '2026-12-21T19:59:00.000Z',
    due: '2026-12-21T18:00:00.000Z',
  }
  const result = summarizeActivity(
    [
      item,
      { ...item, id: '2', done: null },
      { ...item, id: '3', created: '2026-11-01T20:00:00.000Z', done: '2026-12-21T20:00:00.000Z' },
    ],
    clock,
    '2026-12-21',
    '2026-12-21',
  )
  expect(result).toMatchObject({
    created: 2,
    completed: 1,
    sameDay: 1,
    overdue: 1,
    groups: { 学习: 1 },
  })
  expect(result.hours[3]).toBe(1)
})
it('按当地日期构造跨夏令时的窗口', () => {
  const ny = { timeZone: 'America/New_York', dayStartHour: 0 }
  expect(dayBoundary('2026-03-09', ny).getTime() - dayBoundary('2026-03-08', ny).getTime()).toBe(
    23 * 3600000,
  )
})
