import { buildPosterModel, type PosterModel } from '@/features/checkin/share/poster/model'
import type { ModuleTone } from '@/components/ui/tone'
import type { VisibleDay } from './model'
import type { Draft } from './schemas'
import type { Card } from './series'

type Event = VisibleDay['events'][number]
export type Entry = {
  kind: Event['kind'] | 'continued'
  time: string
  title: string
  caption: string
  important: boolean
  count?: number
}
export type Stop =
  | { kind: 'port'; entries: Entry[] }
  | {
      kind: 'island'
      module: ModuleTone
      title: string
      detail: string
      value: string
      time: string
      state: string
      caption: string
      card?: Card
    }
export type Volume = { stops: Stop[]; offset: number; overview?: boolean }
export type Style = 'islands' | 'gallery' | 'journal'

// 与原卡共用状态和数据模型。航线上的数值明确区分单次与全天，旧记录没有指标时不猜测。
function inscription(model: PosterModel, card: Card) {
  const s = model.scene
  const { metrics } = card.input.verdict
  const kpi = model.kpi.value + ' ' + model.kpi.unit
  if (model.status.kind === 'skipped') return ['已跳过', '']
  switch (s.module) {
    case 'sleep':
      return [
        typeof metrics.hours === 'number' || typeof metrics.minutes === 'number' ? kpi : '',
        s.stages[0] ? s.stages[0].label + ' ' + s.stages[0].value : '',
      ]
    case 'study':
      return [s.totalMin ? (s.beforeMin ? '累计 ' : '') + kpi : '', s.topic]
    case 'exercise':
      return [
        s.minutes ? s.minutes + ' 分钟' : '',
        [s.items.length > 1 ? s.items.length + ' 项运动' : s.items[0]?.name, s.kcal ? kpi : '']
          .filter(Boolean)
          .join(' · '),
      ]
    case 'diet':
      return [
        s.totalKcal !== null ? '共 ' + s.totalKcal + ' kcal' : s.mealsLogged + ' 餐',
        s.meals.map((m) => m.label).join(' · '),
      ]
    case 'custom':
      return [kpi, s.total ? (s.entries[0]?.value ?? '') : model.kpi.sub]
  }
}

function landing(card: Card, event: Event, caption: string): Stop {
  const model = buildPosterModel(card.input)
  const [value, detail] = inscription(model, card)
  return {
    kind: 'island',
    module: model.module,
    card,
    title: model.title,
    detail: detail || '',
    value: value || '',
    time: event.time,
    state: model.status.stampMain,
    caption,
  }
}

// 连续待办共用一艘飞艇，时间和勾选符号沿缆绳排列。跨页不拆字素，旁注单独占行。
function appendEntry(stops: Stop[], event: Event, caption: string) {
  const rows = Array.from(
    new Intl.Segmenter('zh', { granularity: 'grapheme' }).segment(event.title),
    (x) => x.segment,
  )
  let start = true
  do {
    const title = rows.splice(0, 10).join('')
    const note = start ? caption : ''
    const last = stops.at(-1)
    const cost =
      last?.kind === 'port' ? last.entries.reduce((n, e) => n + (e.caption ? 2 : 1), 0) : 0
    const entry: Entry = {
      time: start ? event.time : '',
      title,
      kind: start ? event.kind : 'continued',
      caption: note,
      important: start && event.important,
      count: event.count,
    }
    if (last?.kind === 'port' && cost + (note ? 2 : 1) <= 7) last.entries.push(entry)
    else stops.push({ kind: 'port', entries: [entry] })
    start = false
  } while (rows.length)
}

// 折页集中陈列原卡，待办另落在横线纸上。按事项折行，保留每条记录的时间和旁注。
function journalStops(stops: Stop[]): Stop[] {
  const frames = stops.filter((s) => s.kind === 'island')
  const lists: Stop[] = []
  for (const stop of stops) {
    if (stop.kind !== 'port') continue
    for (const entry of stop.entries) {
      const last = lists.at(-1)
      if (entry.count && last?.kind === 'port') {
        const combined = last.entries.find(
          (e) => e.kind === entry.kind && e.count && !e.caption && !entry.caption,
        )
        if (combined) {
          const count = (combined.count ?? 0) + entry.count
          const idx = last.entries.indexOf(combined)
          last.entries[idx] = {
            ...combined,
            count,
            title: (entry.kind === 'created' ? '新建' : '完成') + ' ' + count + ' 项',
          }
          continue
        }
      }
      if (
        last?.kind === 'port' &&
        last.entries.reduce((n, e) => n + 1 + Number(!!e.caption), 0) +
          1 +
          Number(!!entry.caption) <=
          9
      )
        last.entries.push(entry)
      else lists.push({ kind: 'port', entries: [entry] })
    }
  }
  return [...frames, ...lists]
}

function overview(stops: Stop[], limit: number): Volume {
  const keep = new Set<Stop>()
  for (const mod of ['sleep', 'study', 'diet', 'exercise', 'custom']) {
    const options = stops.filter((s) => s.kind === 'island' && s.module === mod)
    const choice = options.find((s) => s.kind === 'island' && s.caption) || options.at(-1)
    if (choice) keep.add(choice)
  }
  const weight = (s: Stop) =>
    s.kind === 'port'
      ? s.entries.some((e) => e.caption)
        ? 5
        : s.entries.some((e) => e.important)
          ? 4
          : 2
      : s.caption
        ? 3
        : 1
  const port = stops.filter((s) => s.kind === 'port').sort((a, b) => weight(b) - weight(a))[0]
  if (port) keep.add(port)
  for (const item of [...stops].sort((a, b) => weight(b) - weight(a))) {
    if (keep.size >= limit) break
    keep.add(item)
  }
  return { overview: true, offset: 0, stops: stops.filter((s) => keep.has(s)) }
}
export function chapters(
  day: VisibleDay,
  cards: Card[],
  draft: Draft | null,
  style: Style = 'islands',
): Volume[] {
  const stops: Stop[] = []
  const captions = new Map(draft?.moments.map((m) => [m.index, m.caption]))
  const byId = new Map(cards.map((c) => [c.ids.at(-1), c]))
  // 同一目标的食单在最后一次记录时结算。前几餐在它们各自的时刻停靠。
  const represented = new Set<string>()
  day.events.forEach((event, i) => {
    const card = event.kind === 'record' && event.sourceId ? byId.get(event.sourceId) : undefined
    const caption = captions.get(i) ?? ''
    if (!card) {
      appendEntry(stops, event, caption)
      return
    }
    represented.add(card.input.goal.id)
    stops.push(landing(card, event, caption))
  })
  for (const g of day.goals) {
    if (g.goalId && represented.has(g.goalId)) continue
    stops.push({
      kind: 'island',
      module: g.module,
      title: g.title,
      value: g.detail,
      detail: '',
      time: '',
      state: g.state,
      caption: '',
    })
  }
  const content = style === 'journal' ? journalStops(stops) : stops
  const limit = style === 'journal' ? 6 : 7
  const pages: Volume[] = content.length > limit ? [overview(content, limit)] : []
  // 总览之外按顺序排满每页，横竖版共享页界。
  for (let offset = 0; offset < Math.max(1, content.length); offset += limit) {
    pages.push({ stops: content.slice(offset, offset + limit), offset })
  }
  return pages
}
