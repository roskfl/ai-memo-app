---
name: markdown-editor-feature
overview: "@uiw/react-md-editor를 도입해 메모 작성/편집 시 실시간 마크다운 프리뷰(live 모드)를 제공하고, 상세보기 및 목록에서 마크다운을 렌더링한다."
todos:
  - id: "1"
    content: "@uiw/react-md-editor 의존성 설치"
    status: completed
  - id: "2"
    content: MarkdownEditor.tsx 래퍼 컴포넌트 생성 (dynamic ssr:false, live preview, CSS 임포트)
    status: completed
  - id: "3"
    content: MarkdownPreview.tsx 래퍼 컴포넌트 생성 (MDEditor.Markdown dynamic)
    status: completed
  - id: "4"
    content: MemoForm.tsx의 content textarea를 MarkdownEditor로 교체
    status: completed
  - id: "5"
    content: MemoDetailModal.tsx 본문을 MarkdownPreview로 교체
    status: completed
  - id: "6"
    content: MemoItem.tsx 카드 미리보기를 MarkdownPreview(클램프)로 교체
    status: completed
  - id: "7"
    content: lint/dev 검증
    status: completed
isProject: false
---

# 마크다운 뷰어 및 편집 기능 추가

## 배경
- 현재 `content`는 `MemoForm`의 `<textarea>`로 입력하고, `MemoDetailModal`/`MemoItem`에서 일반 텍스트(`whitespace-pre-wrap`, `line-clamp`)로 표시한다.
- Next.js 16 App Router + React 19 환경. `@uiw/react-md-editor`는 `document`/`window`에 접근하므로 Context7 권장대로 `next/dynamic`의 `ssr: false`로 로드하고 CSS를 임포트해야 한다.

## 1. 의존성 설치
- `npm install @uiw/react-md-editor`

## 2. 공통 래퍼 컴포넌트 신설 (SSR 회피 + CSS 임포트 중앙화)
- `src/components/MarkdownEditor.tsx` (`'use client'`)
  - `@uiw/react-md-editor/markdown-editor.css` 임포트
  - `const MDEditor = dynamic(() => import('@uiw/react-md-editor'), { ssr: false })`
  - props: `value: string`, `onChange: (v: string) => void`, 그 외 높이 등
  - 기본 `preview="live"` 로 편집기 + 실시간 프리뷰 동시 표시 (요구사항 충족)
  - `data-color-mode="light"` 래퍼 div로 감싸 라이트 테마 고정
- `src/components/MarkdownPreview.tsx` (`'use client'`)
  - `const MDPreview = dynamic(() => import('@uiw/react-md-editor').then(mod => mod.default.Markdown), { ssr: false })`
  - props: `source: string`, `className?`, `style?`
  - 읽기 전용 렌더링용

## 3. `MemoForm.tsx` 수정
- 내용 입력 `<textarea id="content">` 를 `MarkdownEditor`로 교체
- `value={formData.content}`, `onChange={v => setFormData(prev => ({ ...prev, content: v ?? '' }))}`
- 라벨/필수 검증(`formData.content.trim()`)은 기존 로직 유지

## 4. `MemoDetailModal.tsx` 수정
- 본문 `<p className="...whitespace-pre-wrap">{memo.content}</p>` 를 `MarkdownPreview source={memo.content}` 로 교체하여 마크다운 렌더링

## 5. `MemoItem.tsx` 수정 (목록 카드 미리보기)
- 본문 미리보기 `<p className="...line-clamp-3">{memo.content}</p>` 를 `MarkdownPreview`로 교체
- 클램프/오버플로 제어를 위해 `max-h` + `overflow-hidden` 래퍼로 감싸고, 카드 클릭(상세 열기)을 방해하지 않도록 `pointer-events-none` 적용
- 결정 사항: 목록 카드도 일관성을 위해 마크다운 렌더링하되 높이 제한으로 잘라서 표시 (대안: 평문 발췌 유지 — 일관성이 떨어져 채택 안 함)

## 6. 스타일/테마 확인
- `data-color-mode` 미설정 시 editor가 OS 다크모드를 따라가 배경이 어두워질 수 있어 래퍼에 `light` 고정
- `globals.css`의 다크모드 media query와 충돌하지 않는지 확인

## 검증
- `npm run dev` 로 작성/편집 모달에서 live 프리뷰 동작 확인
- 상세보기/목록에서 마크다운(제목, 코드블록, 리스트 등) 렌더링 확인
- `npm run lint` 통과 확인

## 영향 범위
- 신규 2개 파일(`MarkdownEditor.tsx`, `MarkdownPreview.tsx`), 수정 3개 파일(`MemoForm.tsx`, `MemoDetailModal.tsx`, `MemoItem.tsx`), `package.json` 의존성 추가
- `useMemos` 훅 / 타입 / LocalStorage 변경 없음 (`content`는 계속 string)