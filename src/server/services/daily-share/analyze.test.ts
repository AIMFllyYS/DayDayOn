import { it, expect, vi } from 'vitest'
import { presets } from '@/features/daily-share/model'
const mocks = vi.hoisted(() => ({ today: vi.fn(), run: vi.fn() }))
vi.mock('./index', () => ({ getDailyShare: mocks.today }))
vi.mock('@/server/ai/run', () => ({ runAi: mocks.run }))
vi.mock('@/server/db/client', () => ({ db: {} }))
const { analyzeDay } = await import('./analyze')
it('变更的快照拒绝计费；新快照使用服务端投影并过滤模型虚构序号', async () => {
  const version = 'a'.repeat(64)
  const input = { version, note: '一起去看了晚霞', visibility: presets.public, excluded: [] }
  mocks.today.mockResolvedValueOnce({ version: 'stale' })
  await expect(analyzeDay('user', 'ip', 'key', input)).rejects.toMatchObject({
    code: 'VALIDATION_FAILED',
  })
  expect(mocks.run).not.toHaveBeenCalled()
  mocks.today.mockResolvedValueOnce({
    date: '2026-12-21',
    version,
    goals: [],
    reports: [],
    events: [{ kind: 'completed', title: '不可见待办' }],
    weight: 55.3,
    completed: 1,
  })
  mocks.run.mockResolvedValueOnce({
    ok: true,
    output: {
      title: '傍晚',
      summary: '一起看了晚霞',
      message: '晚安',
      moments: [
        { index: 0, caption: '隐藏' },
        { index: 5, caption: '虚构' },
      ],
    },
  })
  const draft = await analyzeDay('user', 'ip', 'key', input)
  expect(draft.moments).toEqual([])
  expect(mocks.run).toHaveBeenCalledWith(
    expect.objectContaining({
      userId: 'user',
      idempotencyKey: 'key',
      prompt: expect.objectContaining({ id: 'daily-share' }),
    }),
  )
  expect(JSON.stringify(mocks.run.mock.calls[0])).toContain('一起去看了晚霞')
  expect(JSON.stringify(mocks.run.mock.calls[0])).not.toMatch(/不可见待办|55\.3/)
})
