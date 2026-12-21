'use client'

import { useState } from 'react'
import { MascotSvg, type MascotCharacter } from '@/components/mascot/mascot-svg'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/field'
import { Icon } from '@/components/ui/icon'
import { ReportShareSheet } from '@/components/ui/report-share-sheet'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Switch } from '@/components/ui/switch'
import { AgentTurn } from '@/features/agent/components/agent-turn'
import { errorMessage, isApiError } from '@/lib/api'
import { visibleDay, presets } from './model'
import { chapters, type Style } from './pages'
import { renderReportPosterPng } from '@/features/checkin/share/report-poster'
import { mascotCharacterName } from '@/features/me/schemas'
import { reportSeries, type Card } from './series'
import { Backgrounds, CardPicker } from './picker'
import type { Theme } from './scenery'
import { revealRoute } from './reveal'
import { renderDailyPoster, printDailyPoster } from './poster'
import type { AnalysisInput, DailyShare, Draft, Visibility } from './schemas'

const labels: Record<keyof Visibility, string> = {
  nickname: '昵称',
  pet: '陪伴宠物',
  goals: '目标概览与连续天数',
  details: '目标名称与打卡详情',
  tasks: '已完成待办',
  created: '新建待办',
  titles: '待办标题',
  time: '具体时间',
  steps: '步数',
  mood: '心情',
  weight: '体重',
}

type Props = {
  samples?: Card[]
  data: DailyShare
  character: MascotCharacter
  onClose: () => void
  generate: (input: AnalysisInput) => Promise<Draft>
}

export function DailyEditor({ samples, data, onClose, character, generate }: Props) {
  const [v, setV] = useState<Visibility>({ ...presets.public, details: true })
  const [ultra, setUltra] = useState(false)
  const [style, setStyle] = useState<Style>('journal')
  const [theme, setTheme] = useState<Theme>('night')
  const [excluded, setExcluded] = useState<string[]>([])
  const [singleId, setSingleId] = useState('')
  const [previewRevision, refreshPreview] = useState(0)
  function show(id: string) {
    setSingleId(id)
    refreshPreview((v) => v + 1)
  }
  const cards = samples ?? reportSeries(data, { character, name: mascotCharacterName(character) })
  const single = cards.find((card) => card.id === singleId)
  const [index, setIndex] = useState(0)
  const [note, setNote] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const day = visibleDay(data, v, excluded)
  if (samples && v.details) {
    const hidden = new Set(
      samples.filter((c) => excluded.includes(c.id)).map((c) => c.input.goal.id),
    )
    day.goals = day.goals.filter((g) => !g.goalId || !hidden.has(g.goalId))
  }
  const pages = chapters(
    day,
    v.goals && v.details ? cards.filter((c) => !excluded.includes(c.ids[0]!)) : [],
    draft,
    style,
  )
  const activeIndex = Math.min(pages.length - 1, index)
  const preset = Object.entries(presets).find(([, value]) =>
    Object.keys(labels).every((k) => value[k as keyof Visibility] === v[k as keyof Visibility]),
  )?.[0]
  function change(next: Visibility) {
    setV(next)
    setDraft(null)
    setIndex(0)
    setError('')
  }
  async function analyze() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const next = await generate({ note, visibility: v, excluded, version: data.version })
      setDraft(next)
      refreshPreview((n) => n + 1)
      setIndex(0)
    } catch (e) {
      setError(
        isApiError(e)
          ? e.code === 'VALIDATION_FAILED'
            ? '记录有变化，请重新打开分享。'
            : errorMessage(e)
          : '暂时没能写好，仍可直接保存原图。',
      )
    } finally {
      setBusy(false)
    }
  }
  const controls = (
    <div className="flex min-w-0 flex-col gap-4">
      {single ? (
        <p className="text-caption text-primary-ink bg-primary-soft rounded-xl p-3">
          正在预览单张原卡。下方操作只导出这张卡。
        </p>
      ) : (
        <>
          <SegmentedControl
            label="海报构图"
            value={style}
            onValueChange={(value: Style) => {
              setStyle(value)
              setIndex(0)
              refreshPreview((n) => n + 1)
            }}
            options={[
              { value: 'journal', label: '手账折页' },
              { value: 'islands', label: '空岛航线' },
              { value: 'gallery', label: '原卡画廊' },
            ]}
          />
          <Backgrounds
            theme={theme}
            select={(next) => {
              setTheme(next)
              refreshPreview((n) => n + 1)
            }}
          />
          <div className="text-caption flex items-center justify-between gap-3">
            <label className="flex items-center gap-1">
              <Switch
                label="展示待办明细和时间"
                checked={v.titles && v.tasks && v.time && v.created}
                disabled={busy}
                onCheckedChange={(on) =>
                  change({ ...v, titles: on, tasks: true, created: true, time: on })
                }
              />
              待办明细和时间
            </label>
            <label
              className={ultra ? 'flex items-center gap-1' : 'hidden items-center gap-1 md:flex'}
            >
              <Switch label="超清导出" checked={ultra} onCheckedChange={setUltra} />
              8K 导出
            </label>
          </div>
        </>
      )}
      {cards.length > 0 && (
        <CardPicker
          cards={cards}
          single={single}
          show={show}
          busy={busy}
          excluded={v.goals && v.details ? excluded : cards.flatMap((c) => c.ids)}
          exclude={(ids) => {
            setExcluded(ids)
            change({ ...v, goals: true, details: true })
            if (single) show('')
          }}
        />
      )}
      {!single && (
        <>
          <details className="border-border rounded-2xl border px-4">
            <summary className="text-body flex cursor-pointer items-center gap-2 py-3 font-semibold">
              <Icon name="sliders" size={17} />
              分享内容
              <span className="text-caption text-muted ml-auto">
                {preset === undefined
                  ? '已自定义'
                  : preset === 'public'
                    ? '公开精简'
                    : preset === 'friends'
                      ? '好友分享'
                      : preset === 'private'
                        ? '个人珍藏'
                        : '已自定义'}
              </span>
              <Icon name="chevron-down" size={14} />
            </summary>
            <fieldset disabled={busy} className="mb-3">
              <div className="flex flex-wrap gap-1">
                {(['public', 'friends', 'private'] as const).map((key, i) => (
                  <Button
                    size="sm"
                    key={key}
                    variant={preset === key ? 'primary' : 'soft'}
                    onClick={() => {
                      setExcluded([])
                      change(presets[key])
                    }}
                  >
                    {['公开', '好友', '珍藏'][i]}
                  </Button>
                ))}
              </div>
              <p className="text-tiny text-muted my-2">
                时间开关控制记录时间，折页和画廊中的原卡保留自身数据。修改选项会清除 AI 文案。
              </p>
              {(Object.keys(labels) as (keyof Visibility)[]).map((key) => {
                const disabled =
                  (key === 'details' && !v.goals) ||
                  ((key === 'titles' || key === 'created') && !v.tasks)
                return (
                  <div key={key} className="text-caption flex items-center justify-between">
                    {labels[key]}
                    <Switch
                      label={labels[key]}
                      checked={v[key] && !disabled}
                      disabled={disabled || busy}
                      onCheckedChange={(value) => change({ ...v, [key]: value })}
                    />
                  </div>
                )
              })}
            </fieldset>
          </details>
          <div className="bg-surface-sunken flex flex-col gap-2 rounded-2xl p-3">
            <label htmlFor="day-note" className="text-body flex items-center gap-2 font-bold">
              <Icon name="sparkles" size={19} />
              还有什么想记住？
            </label>
            <Textarea
              id="day-note"
              value={note}
              placeholder="比如，今晚和老朋友散了步……（可不填）"
              maxLength={500}
              rows={3}
              disabled={busy}
              onChange={(e) => setNote(e.target.value)}
            />
            <p className="text-tiny text-muted">
              仅点击生成时使用 AI 额度。所选记录与补充会用于总结，补充内容可能出现在图片里。
            </p>
            <Button loading={busy} icon="sparkles" onClick={() => void analyze()}>
              {busy ? '正在整理今天…' : draft ? '重新生成' : 'AI 总结与旁注'}
            </Button>
            {error && (
              <p role="alert" className="text-caption text-danger-ink">
                {error}
              </p>
            )}
          </div>
          {draft && (
            <AgentTurn character={character} turn={{ status: 'done', id: 'recap', parts: [] }}>
              <p className="text-caption text-muted">草稿已放入预览，分享前可直接修改。</p>
              <Input
                aria-label="标题"
                value={draft.title}
                maxLength={16}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
              <Textarea
                aria-label="总结"
                value={draft.summary}
                rows={3}
                maxLength={80}
                onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
              />
              <Input
                aria-label="宠物寄语"
                value={draft.message}
                maxLength={30}
                onChange={(e) => setDraft({ ...draft, message: e.target.value })}
              />
              {draft.moments.map(({ index, caption }) => (
                <label key={index} className="text-caption flex flex-col gap-1">
                  {day.events[index]?.title} · 旁注
                  <Input
                    value={caption}
                    maxLength={14}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        moments: draft.moments.map((m) =>
                          m.index === index ? { index, caption: e.target.value } : m,
                        ),
                      })
                    }
                  />
                </label>
              ))}
              <Button variant="ghost" size="sm" onClick={() => setDraft(null)}>
                恢复原版
              </Button>
            </AgentTurn>
          )}
        </>
      )}
    </div>
  )
  return (
    <ReportShareSheet
      open
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      title={single ? '单张分享 · ' + single.input.goal.title : '分享今天'}
      atlas={!single}
      reveal={(img) => {
        if (style !== 'journal') revealRoute(img, pages[activeIndex]!, style)
      }}
      previewRevision={previewRevision}
      initialOrientation="portrait"
      fileBaseName={
        'DayDayOn-' +
        data.date +
        '-' +
        (single
          ? '单张-' + (cards.indexOf(single) + 1)
          : (style === 'journal' ? '手账折页-' : style === 'islands' ? '空岛航线-' : '原卡画廊-') +
            (activeIndex + 1))
      }
      editor={controls}
      pager={
        single ? (
          <Button size="sm" variant="soft" onClick={() => show('')}>
            返回今日航线
          </Button>
        ) : pages.length > 1 ? (
          <div className="flex items-center justify-between gap-1">
            <Button
              size="sm"
              variant="soft"
              disabled={!activeIndex}
              onClick={() => setIndex(activeIndex - 1)}
            >
              上一页
            </Button>
            <span className="text-tiny text-muted">
              {activeIndex === 0 ? '全日精选' : '明细 ' + activeIndex + ' / ' + (pages.length - 1)}{' '}
              · 逐页保存
            </span>
            <Button
              size="sm"
              variant="soft"
              disabled={activeIndex === pages.length - 1}
              onClick={() => setIndex(activeIndex + 1)}
            >
              下一页
            </Button>
          </div>
        ) : (
          <p className="text-tiny text-muted text-center">
            {!v.tasks
              ? '仅分享打卡与所选数据'
              : !v.titles
                ? '待办标题已隐藏'
                : '勾号表示完成，加号表示新建'}
            {style !== 'islands' && v.details && v.goals ? ' · 原卡保留自身详情' : ''}
          </p>
        )
      }
      offscreenSvg={
        v.pet || single ? (
          <MascotSvg
            character={character}
            size={480}
            mood={
              single
                ? single.input.verdict.isValid
                  ? 'cheer'
                  : single.input.verdict.settlement === 'pending'
                    ? 'happy'
                    : 'sleepy'
                : day.done || day.completed
                  ? 'cheer'
                  : 'happy'
            }
          />
        ) : undefined
      }
      renderKey={JSON.stringify([
        data.version,
        character,
        v,
        draft,
        style,
        activeIndex,
        theme,
        excluded,
        singleId,
        ultra,
      ])}
      printPoster={
        single
          ? undefined
          : (opts, signal) =>
              printDailyPoster(
                { ...opts, day, volumes: pages, index: activeIndex, draft, theme, style, ultra },
                signal,
              )
      }
      renderPoster={(opts) =>
        single
          ? renderReportPosterPng({
              ...single.input,
              orientation: opts.orientation,
              mascotDataUrl: opts.svgDataUrl,
            })
          : renderDailyPoster({
              ...opts,
              day,
              volumes: pages,
              index: activeIndex,
              draft,
              theme,
              style,
              ultra,
            })
      }
    />
  )
}
