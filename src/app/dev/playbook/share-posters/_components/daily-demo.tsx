'use client'
import { POSTER_CASES } from '../_data/poster-cases'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { visibleDay } from '@/features/daily-share/model'
import { DailyEditor } from '@/features/daily-share/editor'
import type { DailyShare } from '@/features/daily-share/schemas'

const day: DailyShare = {
  version: 'demo',
  reports: [],
  date: '2026-12-21',
  nickname: '林小满',
  streak: 36,
  done: 5,
  planned: 5,
  created: 3,
  completed: 5,
  sameDay: 1,
  backlog: 1,
  steps: 8326,
  mood: 4,
  weight: 56.2,
  goals: [
    { title: '好好睡觉', module: 'sleep', state: '达成', progress: 1, detail: '7小时48分 / 7小时' },
    { title: '专注学习', module: 'study', state: '达成', progress: 1, detail: '95分钟 / 60分钟' },
    {
      title: '傍晚慢跑',
      module: 'exercise',
      state: '达成',
      progress: 1,
      detail: '83分钟 / 30分钟',
    },
    { title: '一日三餐', module: 'diet', state: '达成', progress: 1, detail: '3 / 3' },
    {
      title: '每天练琴',
      module: 'custom',
      state: '达成',
      progress: 1,
      detail: '1 / 1',
    },
  ],
  events: [
    '英语考试',
    '整理笔记',
    '写实验报告',
    '做小组汇报',
    '生理学复习',
    '复习第二章',
    '买牛奶',
    '去图书馆借书',
    '晚餐',
  ]
    .map((title, i): DailyShare['events'][number] => ({
      title,
      kind: i === 8 ? 'record' : i < 5 ? 'completed' : 'created',
      order: String(i),
      time: String(10 + i) + ':32',
      sourceId: i === 8 ? 'diet-settled' : undefined,
      important: i === 0,
    }))
    .concat(
      ['起床', '复习线性代数', '跑步训练', '完成练琴'].map((title, i) => ({
        title,
        kind: 'record' as const,
        sourceId: ['sleep-valid', 'study-rich', 'exercise-multi', 'custom-rich'][i],
        order: String(i),
        time: ['07:15', '09:20', '17:30', '21:30'][i]!,
        important: false,
      })),
    )
    .sort((a, b) => a.time.localeCompare(b.time)),
}
day.goals.forEach((g) => {
  g.goalId = POSTER_CASES.find((e) => e.input.module === g.module)?.input.goal.id
})
const empty = {
  ...day,
  steps: 0,
  weight: null,
  mood: null,
  created: 0,
  completed: 0,
  sameDay: 0,
  backlog: 0,
  done: 0,
  streak: 0,
  planned: 0,
  goals: [],
  events: [],
}
const many = {
  ...day,
  completed: 50,
  created: 0,
  sameDay: 0,
  events: [
    ...day.events.filter((e) => e.kind === 'record'),
    ...Array.from({ length: 50 }, (_, i) => ({
      ...day.events[0]!,
      kind: 'completed' as const,
      title: i + 1 + ' · 整理这学期的学习笔记，挑选下学期的课程并核对课表',
    })),
  ].sort((a, b) => a.time.localeCompare(b.time)),
}
export function DailyDemo() {
  const [data, setData] = useState<DailyShare | null>(null)
  return (
    <div className="flex flex-wrap gap-2">
      <Button icon="share" onClick={() => setData(day)}>
        分享今天
      </Button>
      <Button variant="soft" onClick={() => setData(empty)}>
        留白日
      </Button>
      <Button variant="soft" onClick={() => setData(many)}>
        50 项待办
      </Button>
      {data && (
        <DailyEditor
          data={data}
          samples={
            data === empty
              ? []
              : ['sleep-valid', 'study-rich', 'exercise-multi', 'diet-settled', 'custom-rich'].map(
                  (id) => {
                    const example = POSTER_CASES.find((e) => e.id === id)!
                    return { id, ids: [id], input: { ...example.input, today: data.date } }
                  },
                )
          }
          character="tuan"
          onClose={() => setData(null)}
          generate={async ({ note, visibility, excluded }) => ({
            moments: visibleDay(data, visibility, excluded).events.flatMap((event, index) => {
              const caption = new Map([
                ['复习线性代数', '从矩阵里找到方向'],
                ['跑步训练', '换双鞋，去吹风'],
                ['完成练琴', '让琴声收尾'],
              ]).get(event.title)
              return caption ? [{ index, caption }] : []
            }),
            title: '暮色与琴声',
            message: '晚霞还没走，再坐一会儿吧。',
            summary: note.slice(0, 80) || '我给今天画了一条航线，留给明天的自己。',
          })}
        />
      )}
    </div>
  )
}
