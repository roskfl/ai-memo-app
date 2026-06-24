'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { Memo, MemoFormData } from '@/types/memo'
import { supabaseMemos } from '@/utils/supabaseMemos'

export const useMemos = () => {
  const [memos, setMemos] = useState<Memo[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')

  // 메모 로드
  useEffect(() => {
    setLoading(true)
    supabaseMemos
      .getMemos()
      .then(setMemos)
      .catch(err => console.error('Failed to load memos:', err))
      .finally(() => setLoading(false))
  }, [])

  // 메모 생성
  const createMemo = useCallback(async (formData: MemoFormData): Promise<Memo> => {
    const newMemo: Memo = {
      id: uuidv4(),
      ...formData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    setMemos(prev => [newMemo, ...prev])
    try {
      await supabaseMemos.addMemo(newMemo)
    } catch (err) {
      console.error('Failed to create memo:', err)
      setMemos(prev => prev.filter(m => m.id !== newMemo.id))
      throw err
    }

    return newMemo
  }, [])

  // 메모 업데이트
  const updateMemo = useCallback(
    async (id: string, formData: MemoFormData): Promise<void> => {
      const existing = memos.find(m => m.id === id)
      if (!existing) return
      const updatedMemo: Memo = { ...existing, ...formData, updatedAt: new Date().toISOString() }

      setMemos(prev => prev.map(m => (m.id === id ? updatedMemo : m)))
      try {
        await supabaseMemos.updateMemo(updatedMemo)
      } catch (err) {
        console.error('Failed to update memo:', err)
        throw err
      }
    },
    [memos],
  )

  // 메모 삭제
  const deleteMemo = useCallback(async (id: string): Promise<void> => {
    setMemos(prev => prev.filter(m => m.id !== id))
    try {
      await supabaseMemos.deleteMemo(id)
    } catch (err) {
      console.error('Failed to delete memo:', err)
      throw err
    }
  }, [])

  // 요약 업데이트 (저장)
  const updateSummary = useCallback(async (id: string, summary: string): Promise<void> => {
    setMemos(prev => prev.map(m => (m.id === id ? { ...m, summary } : m)))
    try {
      await supabaseMemos.updateSummary(id, summary)
    } catch (err) {
      console.error('Failed to update summary:', err)
      throw err
    }
  }, [])

  // 메모 검색
  const searchMemos = useCallback((query: string): void => {
    setSearchQuery(query)
  }, [])

  // 카테고리 필터링
  const filterByCategory = useCallback((category: string): void => {
    setSelectedCategory(category)
  }, [])

  // 특정 메모 가져오기
  const getMemoById = useCallback(
    (id: string): Memo | undefined => {
      return memos.find(memo => memo.id === id)
    },
    [memos],
  )

  // 필터링된 메모 목록
  const filteredMemos = useMemo(() => {
    let filtered = memos

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(memo => memo.category === selectedCategory)
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        memo =>
          memo.title.toLowerCase().includes(query) ||
          memo.content.toLowerCase().includes(query) ||
          memo.tags.some(tag => tag.toLowerCase().includes(query)),
      )
    }

    return filtered
  }, [memos, selectedCategory, searchQuery])

  // 모든 메모 삭제
  const clearAllMemos = useCallback(async (): Promise<void> => {
    const ids = memos.map(m => m.id)
    setMemos([])
    setSearchQuery('')
    setSelectedCategory('all')
    try {
      await Promise.all(ids.map(id => supabaseMemos.deleteMemo(id)))
    } catch (err) {
      console.error('Failed to clear memos:', err)
      throw err
    }
  }, [memos])

  // 통계 정보
  const stats = useMemo(() => {
    const totalMemos = memos.length
    const categoryCounts = memos.reduce(
      (acc, memo) => {
        acc[memo.category] = (acc[memo.category] || 0) + 1
        return acc
      },
      {} as Record<string, number>,
    )

    return {
      total: totalMemos,
      byCategory: categoryCounts,
      filtered: filteredMemos.length,
    }
  }, [memos, filteredMemos])

  return {
    memos: filteredMemos,
    allMemos: memos,
    loading,
    searchQuery,
    selectedCategory,
    stats,

    createMemo,
    updateMemo,
    deleteMemo,
    getMemoById,
    updateSummary,

    searchMemos,
    filterByCategory,

    clearAllMemos,
  }
}
