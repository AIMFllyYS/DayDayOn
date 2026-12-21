import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { AnalysisInput, DailyShare, Draft } from '@/features/daily-share/schemas'
import { apiFetch } from '../fetcher'
import { keys } from '../keys'

export function useDailyShare(enabled: boolean) {
  return useQuery({
    queryKey: ['daily-share', 'today'],
    enabled,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    queryFn: ({ signal }) =>
      apiFetch<DailyShare>('/daily-share/today', { signal, cache: 'no-store' }),
  })
}
export function useAnalyzeDay() {
  const client = useQueryClient()
  return useMutation({
    retry: false,
    gcTime: 0,
    mutationFn: ({ json, idempotencyKey }: { json: AnalysisInput; idempotencyKey: string }) =>
      apiFetch<Draft>('/daily-share/analyze', { method: 'POST', json, idempotencyKey }),
    onSettled: () => client.invalidateQueries({ queryKey: keys.me.all }),
  })
}
