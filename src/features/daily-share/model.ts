import type { DailyShare, Visibility } from './schemas'

export const presets = {
  public: {
    nickname: true,
    pet: true,
    goals: true,
    details: false,
    tasks: true,
    titles: false,
    created: true,
    time: false,
    steps: true,
    mood: false,
    weight: false,
  },
  friends: {
    nickname: true,
    pet: true,
    goals: true,
    details: true,
    tasks: true,
    titles: true,
    created: false,
    time: false,
    steps: true,
    mood: false,
    weight: false,
  },
  private: {
    nickname: true,
    pet: true,
    goals: true,
    details: true,
    tasks: true,
    titles: true,
    created: true,
    time: true,
    steps: true,
    mood: true,
    weight: true,
  },
} satisfies Record<string, Visibility>

// 画布和 AI 只接收这份投影。隐藏的记录连时间、附加徽章也不透出。
export function visibleDay(d: DailyShare, v: Visibility, excluded: string[] = []) {
  const hide = new Set(excluded)
  const omitted = new Set(d.reports.filter((r) => hide.has(r.checkin.id)).map((r) => r.goal.id))
  const goals = d.goals.filter((g) => !g.goalId || !omitted.has(g.goalId))
  const badges: string[] = []
  if (v.goals && d.planned && d.done === d.planned && !d.goals.some((g) => g.state === '已跳过'))
    badges.push('今日全勤')
  if (v.tasks && d.backlog) badges.push('终于搞定')
  if (v.tasks && d.completed >= 5) badges.push('清单达人')
  if (v.tasks && v.created && d.sameDay >= 3) badges.push('说做就做')
  if (v.goals && d.streak >= 7) badges.push('坚持 ' + d.streak + ' 天')
  const metrics: string[] = []
  if (v.steps && d.steps) metrics.push(d.steps.toLocaleString('zh-CN') + ' 步')
  if (v.mood && d.mood) metrics.push('心情 ' + d.mood + '/5')
  if (v.weight && d.weight) metrics.push(d.weight + ' kg')
  const events: (Pick<
    DailyShare['events'][number],
    'sourceId' | 'title' | 'time' | 'kind' | 'important'
  > & { count?: number })[] = []
  // 隐去标题时，相邻同类待办仅保留数量。不传事件 ID、优先级、原文或精确时间。

  for (const e of d.events) {
    const { kind, title, sourceId, important } = e
    const time = v.time ? e.time : ''
    if (kind === 'record') {
      if (!v.goals || !v.details || (sourceId && hide.has(sourceId))) continue
      events.push({ kind, title, sourceId, important, time })
    } else {
      if (!v.tasks || (kind === 'created' && !v.created)) continue
      if (v.titles) {
        events.push({ kind, title, important, time })
        continue
      }
      if (!v.details) continue
      const last = events.at(-1)
      const label = kind === 'created' ? '新建' : '完成'
      if (last?.kind === kind) {
        last.count = (last.count ?? 0) + 1
        last.title = label + ' ' + last.count + ' 项'
      } else {
        events.push({ kind, count: 1, title: label + ' 1 项', important: false, time: '' })
      }
    }
  }
  return {
    date: d.date,
    nickname: v.nickname ? d.nickname : '',
    badges: badges.slice(0, 3),
    metrics,
    streak: v.goals ? d.streak : null,
    done: v.goals ? d.done : null,
    planned: v.goals ? d.planned : null,
    completed: v.tasks ? d.completed : null,
    created: v.tasks && v.created ? d.created : null,
    goals: !v.goals
      ? []
      : v.details
        ? goals
        : goals.map((g) => ({
            ...g,
            title: {
              exercise: '运动',
              study: '学习',
              sleep: '睡眠',
              diet: '饮食',
              custom: '自定义',
            }[g.module],
            detail: Math.round(g.progress * 100) + '%',
          })),
    events,
  }
}
export type VisibleDay = ReturnType<typeof visibleDay>

export function promptFacts(day: VisibleDay) {
  // 保留原序号，优先提供重要事项；大量记录仅传代表样本和准确总数。
  const events = day.events
    .map(({ title, time, kind, important }, index) => ({ title, time, kind, important, index }))
    .sort((a, b) => Number(b.important) - Number(a.important))
  return {
    date: day.date,
    done: day.done,
    planned: day.planned,
    completed: day.completed,
    created: day.created,
    metrics: day.metrics,
    badges: day.badges,
    streak: day.streak,
    goals: day.goals
      .slice(0, 16)
      .map(({ title, module, detail, state }) => ({ title, module, detail, state })),
    events: events
      .slice(0, 36)
      .sort((a, b) => a.index - b.index)
      .map((e) => ({ ...e, title: Array.from(e.title).slice(0, 60).join('') })),
    partial: events.length > 36 || day.goals.length > 16,
  }
}
