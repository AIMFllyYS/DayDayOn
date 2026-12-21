'use client'
import { useEffect, useRef } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { moduleMeta } from '@/components/ui/tone'
import { cn } from '@/lib/cn'
import { landscape, themes, type Theme } from './scenery'
import type { Card } from './series'

function Scene({ theme }: { theme: Theme }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    try {
      const c = canvas.getContext('2d')
      if (!c) return
      c.setTransform(0.16875, 0, 0, 0.16875, 0, 0)
      landscape(c, theme)
    } catch {
      // 缩略图是可选装饰，失败时只清空这一张，保留主题按钮、海报与分享操作。
      canvas.width = 324
    }
  }, [theme])
  return (
    <canvas
      width={324}
      height={182}
      className="bg-surface-sunken h-12 w-full rounded-lg object-cover"
      aria-hidden
      ref={ref}
    />
  )
}
export function Backgrounds({ theme, select }: { theme: Theme; select: (t: Theme) => void }) {
  return (
    <div role="group" aria-label="海报背景" className="grid grid-cols-3 gap-2">
      {(Object.keys(themes) as Theme[]).map((t) => (
        <button
          key={t}
          type="button"
          aria-pressed={t === theme}
          className={cn(
            'text-tiny flex min-h-12 flex-col items-center gap-1 rounded-xl border-2 p-1 font-semibold transition-colors',
            t === theme
              ? 'border-primary bg-primary-soft text-primary-ink'
              : 'text-muted hover:bg-surface-sunken border-transparent',
          )}
          onClick={() => select(t)}
        >
          <Scene theme={t} />
          {themes[t]}
        </button>
      ))}
    </div>
  )
}

export function CardPicker({
  cards,
  excluded,
  exclude,
  show,
  single,
  busy,
}: {
  cards: Card[]
  excluded: string[]
  exclude: (ids: string[]) => void
  show: (id: string) => void
  single?: Card
  busy: boolean
}) {
  if (!cards.length)
    return <p className="text-caption text-muted">今天还没有打卡报告，先收好这份手账吧。</p>
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-body font-bold">
          打卡地标 · {cards.filter((c) => !excluded.includes(c.ids[0]!)).length}/{cards.length}
        </h3>
        <Button variant={single ? 'primary' : 'soft'} size="sm" onClick={() => show('')}>
          查看航线
        </Button>
      </div>
      <p className="text-tiny text-muted py-2">
        勾选要展示的打卡，顶部保留全天总数。原卡可能含饮食、睡眠与个人评语。
      </p>
      <div className="divide-border divide-y">
        {cards.map((card) => {
          const checked = !excluded.includes(card.ids[0]!)
          const duplicates = cards.filter((c) => c.input.goal.title === card.input.goal.title)
          const title =
            card.input.goal.title +
            (duplicates.length > 1 ? ' · ' + (duplicates.indexOf(card) + 1) : '')
          return (
            <div key={card.id} className="flex items-center gap-2">
              <Checkbox
                className="min-w-0 flex-1"
                checked={checked}
                disabled={busy}
                onCheckedChange={(on) =>
                  exclude(
                    on
                      ? excluded.filter((id) => !card.ids.includes(id))
                      : [...excluded, ...card.ids],
                  )
                }
              >
                <span className="text-caption line-clamp-2 break-all">
                  {moduleMeta[card.input.module].label} · {title}
                </span>
              </Checkbox>
              <Button
                className="shrink-0"
                variant={single === card ? 'primary' : 'ghost'}
                size="sm"
                aria-label={'单张分享 ' + title}
                onClick={() => show(card.id)}
              >
                单张
              </Button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
