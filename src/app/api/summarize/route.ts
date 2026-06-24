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
  try {
    const body = await req.json()
    content = body?.content
  } catch {
    return Response.json({ error: '요청 형식이 올바르지 않습니다.' }, { status: 400 })
  }

  if (!content || typeof content !== 'string' || content.trim().length === 0) {
    return Response.json({ error: '요약할 내용이 없습니다.' }, { status: 400 })
  }

  const MAX_LENGTH = 20000
  const trimmedContent = content.length > MAX_LENGTH ? content.slice(0, MAX_LENGTH) + '...' : content

  try {
    const ai = new GoogleGenAI({ apiKey })
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: `다음 메모를 한국어로 3~4문장으로 간결하게 요약해줘. 핵심 내용만 담아서 명확하게 작성해줘.\n\n${trimmedContent}`,
    })

    return Response.json({ summary: response.text })
  } catch (err) {
    console.error('[summarize] Gemini API 호출 실패:', err)
    return Response.json(
      { error: 'AI 요약 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.' },
      { status: 502 },
    )
  }
}
