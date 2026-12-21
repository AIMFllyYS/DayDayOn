'use client'
import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { usePetIdentity } from '@/features/agent/pet-binding'
import { isApiError, newIdempotencyKey } from '@/lib/api'
import { useAnalyzeDay, useDailyShare } from '@/lib/api/queries/daily-share'
import { DailyEditor } from './editor'

export function DailyShareLauncher({ onClose }: { onClose: () => void }) {
  const query = useDailyShare(true)
  const analyze = useAnalyzeDay()
  const pending = useRef<{ body: string; key: string } | null>(null)
  const { character } = usePetIdentity()
  if (!query.data)
    return (
      <Sheet
        open
        onOpenChange={(open) => {
          if (!open) onClose()
        }}
        title="分享今天"
      >
        {query.isError ? (
          <Button variant="soft" onClick={() => void query.refetch()}>
            加载失败，重试
          </Button>
        ) : (
          <Skeleton className="h-72 rounded-2xl" />
        )}
      </Sheet>
    )
  return (
    <DailyEditor
      data={query.data}
      character={character}
      onClose={onClose}
      generate={async (json) => {
        const body = JSON.stringify(json)
        if (pending.current?.body !== body) pending.current = { body, key: newIdempotencyKey() }
        try {
          const draft = await analyze.mutateAsync({ json, idempotencyKey: pending.current.key })
          pending.current = null
          return draft
        } catch (error) {
          if (isApiError(error) && error.status < 500 && error.code !== 'REQUEST_IN_PROGRESS')
            pending.current = null
          throw error
        }
      }}
    />
  )
}
