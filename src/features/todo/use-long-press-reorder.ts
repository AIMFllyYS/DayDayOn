'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/*
 * 零依赖原生 Pointer Events 长按拖拽排序 Hook（用于待办组内排序 & 自定义分组排序）：
 * - 长按 350ms 触发拖拽态，期间指针位移超过 8px 则自动取消长按，不干扰列表正常上下滚动；
 * - 拖拽时实时根据各项 DOM 中心点计算落位索引，松手提交新顺序并抑制随后的误触 click；
 * - 兼容手机触屏与桌面鼠标，绝不引入额外拖拽依赖。
 */

const LONG_PRESS_MS = 350
const MOVE_CANCEL_PX = 8

export function moveArrayItem<T>(list: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length
  ) {
    return [...list]
  }
  const next = [...list]
  const [moved] = next.splice(fromIndex, 1)
  if (moved !== undefined) next.splice(toIndex, 0, moved)
  return next
}

export interface LongPressReorderOptions {
  /** 当前有序 ID 列表 */
  ids: readonly string[]
  /** 是否允许拖拽（例如列表超过 1 条时开启） */
  enabled?: boolean
  /** 松手确认新顺序回调 */
  onReorder: (nextIds: string[]) => void
}

export interface LongPressReorderBinding {
  onPointerDown: (e: React.PointerEvent) => void
  onContextMenu: (e: React.MouseEvent) => void
  onKeyDown: (e: React.KeyboardEvent) => void
}

function scrollParent(node: HTMLElement) {
  for (let el = node.parentElement; el; el = el.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight)
      return el
  }
  return document.documentElement
}

type Drag = {
  id: string
  y: number
  grab: number
  order: string[]
  original: string[]
  scroll: HTMLElement
}

export function useLongPressReorder({ ids, enabled = true, onReorder }: LongPressReorderOptions) {
  const nodes = useRef(new Map<string, HTMLElement>())
  const [drag, setDrag] = useState<{ id: string; order: string[]; offset: number } | null>(null)
  const active = useRef<Drag | null>(null)
  const latest = useRef({ ids, onReorder })
  const suppress = useRef(0)
  const cleanup = useRef<(() => void) | null>(null)

  useEffect(() => {
    latest.current = { ids, onReorder }
  }, [ids, onReorder])
  useEffect(() => () => cleanup.current?.(), [])
  const registerItem = useCallback(
    (id: string) => (node: HTMLElement | null) => {
      if (node) nodes.current.set(id, node)
      else nodes.current.delete(id)
    },
    [],
  )

  const bindItem = (id: string): LongPressReorderBinding => ({
    onKeyDown(e) {
      if (!enabled || !e.altKey || !(e.target as HTMLElement).closest('[data-grip]')) return
      const dir = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
      if (!dir) return
      e.preventDefault()
      const i = ids.indexOf(id)
      if (ids[i + dir]) onReorder(moveArrayItem(ids, i, i + dir))
    },
    onContextMenu(e) {
      if (cleanup.current) e.preventDefault()
    },
    onPointerDown(e) {
      if (!enabled || ids.length < 2 || e.button !== 0 || !e.isPrimary || cleanup.current) return
      const target = e.target as HTMLElement
      if (target.closest('[data-no-drag="true"]')) return
      const node = nodes.current.get(id)
      if (!node) return
      const { pointerId, clientX: x, clientY: y } = e
      const grab = y - node.getBoundingClientRect().top
      const scroll = scrollParent(node)
      let moved = false
      let frame = 0
      const timer = setTimeout(
        () => {
          const order = [...ids]
          active.current = { id, y, grab, order, original: order, scroll }
          setDrag({ id, order, offset: 0 })
          navigator.vibrate?.(25)
          frame = requestAnimationFrame(tick)
        },
        target.closest('[data-grip]') ? 0 : LONG_PRESS_MS,
      )

      // 监听窗口，分组折叠或 React 移动节点导致指针捕获丢失时仍能完成手势。
      function tick() {
        const state = active.current
        const current = nodes.current.get(id)
        if (!state || !current) {
          cancel()
          return
        }
        const bounds =
          scroll === document.documentElement
            ? { top: 0, bottom: window.innerHeight }
            : scroll.getBoundingClientRect()
        const edge = Math.min(72, (bounds.bottom - bounds.top) / 4)
        const speed =
          Math.max(0, state.y - bounds.bottom + edge) - Math.max(0, bounds.top + edge - state.y)
        if (moved && speed) scroll.scrollTop += Math.max(-14, Math.min(14, speed / 4))
        const from = state.order.indexOf(id)
        let to = from
        state.order.forEach((key, i) => {
          if (!moved || key === id) return
          const rect = nodes.current.get(key)?.getBoundingClientRect()
          if (!rect) return
          const mid = rect.top + rect.height / 2
          if (i > from && state.y > mid) to = i
          if (i < from && state.y < mid) to = Math.min(i, to)
        })
        if (to !== from) state.order = moveArrayItem(state.order, from, to)
        const rect = current.getBoundingClientRect()
        const transform = new DOMMatrixReadOnly(
          getComputedStyle(current).transform === 'none'
            ? undefined
            : getComputedStyle(current).transform,
        )
        const offset = Math.round(
          state.y -
            state.grab -
            rect.top +
            transform.m42 -
            (rect.height - current.offsetHeight) / 2,
        )
        const order = state.order
        setDrag((prev) =>
          prev?.order === order && prev.offset === offset ? prev : { id, order, offset },
        )
        frame = requestAnimationFrame(tick)
      }
      function move(ev: PointerEvent) {
        if (ev.pointerId !== pointerId) return
        if (active.current) {
          active.current.y = ev.clientY
          if (Math.abs(ev.clientY - y) > 4) moved = true
        } else if (Math.hypot(ev.clientX - x, ev.clientY - y) > MOVE_CANCEL_PX) cancel()
      }
      // 触摸开始前安装非被动监听。长按前保持正常滚动，激活后仅移动分组。
      function touch(ev: TouchEvent) {
        if (active.current && ev.cancelable) ev.preventDefault()
      }
      function finish(commit: boolean) {
        const state = active.current
        cleanup.current?.()
        if (!state) return
        suppress.current = Date.now() + 300
        setDrag(null)
        const current = latest.current
        if (
          commit &&
          state.original.length === current.ids.length &&
          state.original.every((key, i) => current.ids[i] === key) &&
          state.order.some((key, i) => key !== current.ids[i])
        )
          current.onReorder(state.order)
      }
      function cancel() {
        finish(false)
      }
      function up(ev: PointerEvent) {
        if (ev.pointerId === pointerId) finish(true)
      }
      function key(ev: KeyboardEvent) {
        if (ev.key === 'Escape') cancel()
      }
      window.addEventListener('pointermove', move, true)
      window.addEventListener('pointerup', up, true)
      window.addEventListener('pointercancel', cancel, true)
      window.addEventListener('blur', cancel)
      window.addEventListener('keydown', key, true)
      window.addEventListener('touchmove', touch, { passive: false, capture: true })
      cleanup.current = () => {
        active.current = null
        cleanup.current = null
        clearTimeout(timer)
        cancelAnimationFrame(frame)
        window.removeEventListener('pointermove', move, true)
        window.removeEventListener('pointerup', up, true)
        window.removeEventListener('pointercancel', cancel, true)
        window.removeEventListener('blur', cancel)
        window.removeEventListener('keydown', key, true)
        window.removeEventListener('touchmove', touch, true)
      }
    },
  })
  return {
    orderedIds: drag?.order ?? ids,
    draggingId: drag?.id ?? null,
    dragOffsetY: drag?.offset ?? 0,
    isDragging: !!drag,
    registerItem,
    bindItem,
    shouldSuppressClick: () => !!active.current || Date.now() < suppress.current,
  }
}
