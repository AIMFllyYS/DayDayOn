import { it, expect, vi } from 'vitest'
const mocks = vi.hoisted(() => ({ today: vi.fn(), analyze: vi.fn() }))
vi.mock('@/server/auth/session', () => ({ getSessionFromHeaders: async () => null }))
vi.mock('@/server/db/client', () => ({ db: {} }))
vi.mock('@/server/services/daily-share', () => ({ getDailyShare: mocks.today }))
vi.mock('@/server/services/daily-share/analyze', () => ({ analyzeDay: mocks.analyze }))
const { dailyShareRoutes } = await import('./daily-share')
it('没有登录不能读取他人手账或触发 AI 扣费', async () => {
  for (const [path, method] of [
    ['today', 'GET'],
    ['analyze', 'POST'],
  ] as const) {
    const response = await dailyShareRoutes.request('/daily-share/' + path, { method })
    expect(response.status).toBe(401)
  }
  expect(mocks.today).not.toHaveBeenCalled()
  expect(mocks.analyze).not.toHaveBeenCalled()
})
