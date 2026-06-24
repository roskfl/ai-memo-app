import { supabase } from '@/lib/supabaseClient'
import { Memo } from '@/types/memo'

// DB 로우 타입 (snake_case)
interface MemoRow {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  summary: string | null
  created_at: string
  updated_at: string
}

// DB 로우 → Memo (camelCase)
function rowToMemo(row: MemoRow): Memo {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category,
    tags: row.tags,
    summary: row.summary ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

// Memo → insert 페이로드
function memoToRow(memo: Memo): MemoRow {
  return {
    id: memo.id,
    title: memo.title,
    content: memo.content,
    category: memo.category,
    tags: memo.tags,
    summary: memo.summary ?? null,
    created_at: memo.createdAt,
    updated_at: memo.updatedAt,
  }
}

export const supabaseMemos = {
  // 전체 메모 조회 (최신순)
  getMemos: async (): Promise<Memo[]> => {
    const { data, error } = await supabase
      .from('memos')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return (data as MemoRow[]).map(rowToMemo)
  },

  // 메모 추가
  addMemo: async (memo: Memo): Promise<void> => {
    const { error } = await supabase.from('memos').insert(memoToRow(memo))
    if (error) throw error
  },

  // 메모 업데이트
  updateMemo: async (memo: Memo): Promise<void> => {
    const { error } = await supabase
      .from('memos')
      .update({
        title: memo.title,
        content: memo.content,
        category: memo.category,
        tags: memo.tags,
        summary: memo.summary ?? null,
        updated_at: memo.updatedAt,
      })
      .eq('id', memo.id)
    if (error) throw error
  },

  // 메모 삭제
  deleteMemo: async (id: string): Promise<void> => {
    const { error } = await supabase.from('memos').delete().eq('id', id)
    if (error) throw error
  },

  // 요약만 업데이트
  updateSummary: async (id: string, summary: string): Promise<void> => {
    const { error } = await supabase
      .from('memos')
      .update({ summary, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (error) throw error
  },
}
