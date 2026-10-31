export type FeedState = 'loading' | 'error' | 'empty' | 'list'

/** Chỉ hiện "Chưa có thảo luận nào" khi đã tải xong và thật sự rỗng. */
export function getFeedState(input: {
  isLoading: boolean
  loadError: string | null
  postCount: number
}): FeedState {
  if (input.loadError) return 'error'
  if (input.isLoading && input.postCount === 0) return 'loading'
  return input.postCount === 0 ? 'empty' : 'list'
}
