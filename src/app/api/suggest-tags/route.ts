export const runtime = 'nodejs'

import { GoogleGenAI } from '@google/genai'
import { NextRequest } from 'next/server'

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey || apiKey === 'your_api_key_here') {
    return Response.json(
      { error: 'GEMINI_API_KEY가 설정되지 않았습니다. .env.local 파일을 확인해주세요.' },
      { status: 500 },
    )
  }

  let content: string
  let existingTags: string[]
  try {
    const body = await req.json()
    content = body?.content
    existingTags = Array.isArray(body?.existingTags) ? body.existingTags : []
  } catch {
    return Response.json({ error: '요청 형식이 올바르지 않습니다.' }, { status: 400 })
  }

  if (!content || typeof content !== 'string' || content.trim().length === 0) {
    return Response.json({ error: '태그를 추천할 내용이 없습니다.' }, { status: 400 })
  }

  const MAX_LENGTH = 10000
  const trimmedContent = content.length > MAX_LENGTH ? content.slice(0, MAX_LENGTH) + '...' : content

  const existingTagsNote =
    existingTags.length > 0
      ? `이미 등록된 태그(중복 제외): ${existingTags.join(', ')}\n`
      : ''

  try {
    const ai = new GoogleGenAI({ apiKey })
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: `다음 메모 내용을 분석해서 적합한 태그를 추천해줘.
${existingTagsNote}
규칙:
- 5개 이하로 추천
- 한국어 또는 영어 단어/구문 (2~10글자)
- 이미 등록된 태그와 중복 금지
- JSON 배열 형식으로만 응답 (예: ["태그1", "태그2", "태그3"])
- 설명 없이 JSON만 출력

메모 내용:
${trimmedContent}`,
    })

    const raw = (response.text ?? '').trim()
    const match = raw.match(/\[[\s\S]*\]/)
    if (!match) {
      return Response.json({ tags: [] })
    }

    const tags: unknown = JSON.parse(match[0])
    if (!Array.isArray(tags)) {
      return Response.json({ tags: [] })
    }

    const validTags = tags
      .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      .map(t => t.trim())
      .slice(0, 5)

    return Response.json({ tags: validTags })
  } catch (err) {
    console.error('[suggest-tags] Gemini API 호출 실패:', err)
    return Response.json(
      { error: 'AI 태그 추천 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' },
      { status: 502 },
    )
  }
}
