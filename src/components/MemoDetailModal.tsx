'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Memo, MEMO_CATEGORIES } from '@/types/memo'
import MarkdownPreview from '@/components/MarkdownPreview'

interface MemoDetailModalProps {
  memo: Memo | null
  onClose: () => void
  onEdit: (memo: Memo) => void
  onDelete: (id: string) => void
  onUpdateTags: (id: string, tags: string[]) => void
  onUpdateSummary: (id: string, summary: string) => void
}

export default function MemoDetailModal({
  memo,
  onClose,
  onEdit,
  onDelete,
  onUpdateTags,
  onUpdateSummary,
}: MemoDetailModalProps) {
  // AI 요약 상태
  const [summary, setSummary] = useState<string | null>(null)
  const [isSummarizing, setIsSummarizing] = useState(false)
  const [summaryError, setSummaryError] = useState<string | null>(null)

  // 태그 상태
  const [tagInput, setTagInput] = useState('')
  const [isSuggestingTags, setIsSuggestingTags] = useState(false)
  const [suggestedTags, setSuggestedTags] = useState<string[]>([])
  const [tagSuggestError, setTagSuggestError] = useState<string | null>(null)
  const tagInputRef = useRef<HTMLInputElement>(null)

  // 메모 변경 시 상태 초기화 + 저장된 요약 복원
  useEffect(() => {
    setSummary(memo?.summary ?? null)
    setSummaryError(null)
    setIsSummarizing(false)
    setTagInput('')
    setSuggestedTags([])
    setTagSuggestError(null)
  }, [memo?.id, memo?.summary])

  useEffect(() => {
    if (!memo) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [memo, onClose])

  // AI 요약
  const handleSummarize = useCallback(async () => {
    if (!memo || isSummarizing) return
    setIsSummarizing(true)
    setSummary(null)
    setSummaryError(null)
    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: memo.content }),
      })
      const data = await res.json()
      if (!res.ok) {
        setSummaryError(data?.error ?? 'AI 요약에 실패했습니다.')
      } else {
        const newSummary = data.summary ?? ''
        setSummary(newSummary)
        onUpdateSummary(memo.id, newSummary)
      }
    } catch {
      setSummaryError('네트워크 오류가 발생했습니다. 잠시 후 다시 시도해주세요.')
    } finally {
      setIsSummarizing(false)
    }
  }, [memo, isSummarizing, onUpdateSummary])

  // 태그 직접 추가
  const handleAddTag = useCallback(() => {
    if (!memo) return
    const newTag = tagInput.trim()
    if (!newTag) return
    if (memo.tags.includes(newTag)) {
      setTagInput('')
      return
    }
    onUpdateTags(memo.id, [...memo.tags, newTag])
    setTagInput('')
    setSuggestedTags(prev => prev.filter(t => t !== newTag))
  }, [memo, tagInput, onUpdateTags])

  const handleTagInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAddTag()
    }
  }

  // 태그 삭제
  const handleRemoveTag = useCallback(
    (tag: string) => {
      if (!memo) return
      onUpdateTags(
        memo.id,
        memo.tags.filter(t => t !== tag),
      )
    },
    [memo, onUpdateTags],
  )

  // AI 태그 추천
  const handleSuggestTags = useCallback(async () => {
    if (!memo || isSuggestingTags) return
    setIsSuggestingTags(true)
    setSuggestedTags([])
    setTagSuggestError(null)
    try {
      const res = await fetch('/api/suggest-tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: memo.content, existingTags: memo.tags }),
      })
      const data = await res.json()
      if (!res.ok) {
        setTagSuggestError(data?.error ?? 'AI 태그 추천에 실패했습니다.')
      } else {
        const newSuggestions = (data.tags as string[]).filter(t => !memo.tags.includes(t))
        setSuggestedTags(newSuggestions)
        if (newSuggestions.length === 0) {
          setTagSuggestError('추천할 새로운 태그가 없습니다.')
        }
      }
    } catch {
      setTagSuggestError('네트워크 오류가 발생했습니다. 잠시 후 다시 시도해주세요.')
    } finally {
      setIsSuggestingTags(false)
    }
  }, [memo, isSuggestingTags])

  // 추천 태그 선택 → 바로 추가
  const handleAddSuggestedTag = useCallback(
    (tag: string) => {
      if (!memo) return
      if (!memo.tags.includes(tag)) {
        onUpdateTags(memo.id, [...memo.tags, tag])
      }
      setSuggestedTags(prev => prev.filter(t => t !== tag))
    },
    [memo, onUpdateTags],
  )

  if (!memo) return null

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      personal: 'bg-blue-100 text-blue-800',
      work: 'bg-green-100 text-green-800',
      study: 'bg-purple-100 text-purple-800',
      idea: 'bg-yellow-100 text-yellow-800',
      other: 'bg-gray-100 text-gray-800',
    }
    return colors[category] ?? colors.other
  }

  const handleDelete = () => {
    if (window.confirm('정말로 이 메모를 삭제하시겠습니까?')) {
      onDelete(memo.id)
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="flex justify-between items-start p-6 border-b border-gray-200">
          <div className="flex-1 min-w-0 mr-4">
            <h2 className="text-xl font-semibold text-gray-900 break-words">{memo.title}</h2>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span
                className={`px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(memo.category)}`}
              >
                {MEMO_CATEGORIES[memo.category as keyof typeof MEMO_CATEGORIES] ?? memo.category}
              </span>
              <span className="text-xs text-gray-400">수정 {formatDate(memo.updatedAt)}</span>
              {memo.createdAt !== memo.updatedAt && (
                <span className="text-xs text-gray-400">작성 {formatDate(memo.createdAt)}</span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
            aria-label="닫기"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* 내용 */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* AI 요약 */}
          <div>
            <button
              onClick={handleSummarize}
              disabled={isSummarizing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-purple-700 bg-purple-50 border border-purple-200 rounded-lg hover:bg-purple-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                />
              </svg>
              {isSummarizing ? '요약 중...' : 'AI 요약'}
            </button>

            {summaryError && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {summaryError}
              </div>
            )}
            {summary && !summaryError && (
              <div className="mt-3 p-4 bg-purple-50 border border-purple-200 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-purple-500 uppercase tracking-wide">
                    AI 요약
                  </p>
                  <span className="text-xs text-purple-400">저장됨</span>
                </div>
                <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                  {summary}
                </p>
              </div>
            )}
          </div>

          {/* 마크다운 본문 */}
          <MarkdownPreview
            source={memo.content}
            style={{ fontSize: '0.875rem', lineHeight: '1.625' }}
          />

          {/* 태그 관리 */}
          <div className="border-t border-gray-100 pt-5">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              태그
            </p>

            {/* 등록된 태그 목록 */}
            <div className="flex gap-2 flex-wrap mb-3 min-h-[28px]">
              {memo.tags.length === 0 && (
                <span className="text-xs text-gray-400">등록된 태그가 없습니다.</span>
              )}
              {memo.tags.map((tag, index) => (
                <span
                  key={index}
                  className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 bg-gray-100 text-gray-700 text-xs rounded-full group"
                >
                  #{tag}
                  <button
                    onClick={() => handleRemoveTag(tag)}
                    className="ml-0.5 w-4 h-4 flex items-center justify-center rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                    aria-label={`${tag} 태그 삭제`}
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2.5}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </span>
              ))}
            </div>

            {/* 태그 직접 입력 */}
            <div className="flex gap-2">
              <input
                ref={tagInputRef}
                type="text"
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={handleTagInputKeyDown}
                placeholder="태그 입력 후 Enter 또는 등록"
                maxLength={20}
                className="flex-1 min-w-0 px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                onClick={handleAddTag}
                disabled={!tagInput.trim()}
                className="px-3 py-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                등록
              </button>
              <button
                onClick={handleSuggestTags}
                disabled={isSuggestingTags}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title="AI 태그 추천"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                  />
                </svg>
                {isSuggestingTags ? '추천 중...' : 'AI 추천'}
              </button>
            </div>

            {/* AI 추천 태그 */}
            {tagSuggestError && (
              <p className="mt-2 text-xs text-red-600">{tagSuggestError}</p>
            )}
            {suggestedTags.length > 0 && (
              <div className="mt-3">
                <p className="text-xs text-gray-400 mb-2">추천 태그 (클릭하면 추가됩니다)</p>
                <div className="flex gap-2 flex-wrap">
                  {suggestedTags.map(tag => (
                    <button
                      key={tag}
                      onClick={() => handleAddSuggestedTag(tag)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full hover:bg-emerald-100 transition-colors"
                    >
                      <svg
                        className="w-3 h-3"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2.5}
                          d="M12 4v16m8-8H4"
                        />
                      </svg>
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 하단 버튼 */}
        <div className="flex gap-3 p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
          >
            닫기
          </button>
          <button
            onClick={handleDelete}
            className="px-4 py-2 border border-red-300 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <svg
              className="w-4 h-4 inline mr-1.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
            삭제
          </button>
          <button
            onClick={() => {
              onEdit(memo)
              onClose()
            }}
            className="flex-1 px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors"
          >
            <svg
              className="w-4 h-4 inline mr-1.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
            편집
          </button>
        </div>
      </div>
    </div>
  )
}
