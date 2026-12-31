import { expect, it } from 'vitest'
import { visibleDay, promptFacts, presets } from './model'
import { chapters } from './pages'
import type { DailyShare } from './schemas'
const data: DailyShare = {
  version: 'v',
  date: '2026-12-21',
  nickname: '私密姓名',
  streak: 9,
  planned: 1,
  done: 1,
  completed: 1,
  created: 1,
  backlog: 0,
  sameDay: 1,
  steps: 0,
  mood: 3,
  weight: 62.4,
  reports: [],
  goals: [{ module: 'study', title: '私密目标', detail: '机密', state: '达成', progress: 1 }],
  events: [
    { title: '待办秘密', kind: 'completed', time: '17:09', important: true, order: 'a' },
    {
      title: '打卡秘密',
      sourceId: 'x',
      kind: 'record',
      time: '13:20',
      order: 'b',
      important: false,
    },
  ],
}
it('总结严格遵守分享选项，隐藏详情或勾掉记录时不向模型发送内容', () => {
  const publicData = JSON.stringify(promptFacts(visibleDay(data, presets.public)))
  expect(publicData).not.toMatch(/秘密|私密|机密|62.4|17:09|13:20/)
  const selected = promptFacts(visibleDay(data, presets.private, ['x']))
  expect(selected.events).toHaveLength(1)
  expect(selected.events[0]?.title).toBe('待办秘密')
})
it('50 条长待办分卷后可以完整还原', () => {
  const events = Array.from({ length: 50 }, (_, i) => ({
    ...data.events[0]!,
    title: '第' + i + '条。' + '详细内容🍎'.repeat(12),
  }))
  const volumes = chapters(visibleDay({ ...data, goals: [], events }, presets.private), [], null)
  expect(volumes.length).toBeGreaterThan(1)
  expect(volumes[0]?.overview).toBe(true)
  expect(volumes.every((v) => v.stops.length <= 7)).toBe(true)
  const rows = volumes
    .filter((v) => !v.overview)
    .flatMap((v) => v.stops)
    .flatMap((t) => (t.kind === 'port' ? t.entries : []))
  expect(rows.map((r) => r.title).join('')).toBe(events.map((e) => e.title).join(''))
})
it('折页汇总隐藏事项，航线仍按打卡前后分段，文案不获取原始 ID', () => {
  const completed = data.events[0]!
  const record = data.events[1]!
  const day = visibleDay(
    { ...data, goals: [], events: [completed, completed, record, completed] },
    { ...presets.public, details: true },
  )
  expect(day.events.map((e) => e.title)).toEqual(['完成 2 项', '打卡秘密', '完成 1 项'])
  expect(JSON.stringify(promptFacts(day))).not.toMatch(/sourceId|待办秘密|17:09|13:20/)
  const page = chapters(day, [], null, 'journal')[0]!
  expect(page.stops[0]).toMatchObject({
    kind: 'port',
    entries: [{ title: '完成 3 项' }, { title: '打卡秘密' }],
  })
})
it('同名记录按事件序号附上旁注，时间顺序不随重要程度变化', () => {
  const day = visibleDay(
    { ...data, goals: [], events: [{ ...data.events[0]!, important: false }, data.events[0]!] },
    presets.private,
  )
  expect(promptFacts(day).events.map((e) => e.index)).toEqual([0, 1])
  const page = chapters(day, [], {
    title: '记事',
    summary: '今天',
    message: '晚安',
    moments: [{ index: 1, caption: '第二次' }],
  })[0]!
  expect(page.stops[0]).toMatchObject({
    kind: 'port',
    entries: [{ caption: '' }, { caption: '第二次' }],
  })
})
it('没有记录时保留一张手账，不发满勤徽章', () => {
  const day = visibleDay(
    { ...data, goals: [], planned: 0, done: 0, events: [], streak: 0 },
    presets.public,
  )
  expect(day.badges).toEqual([])
  expect(chapters(day, [], null)).toHaveLength(1)
})
