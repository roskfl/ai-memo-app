'use client'

import dynamic from 'next/dynamic'
import '@uiw/react-md-editor/markdown-editor.css'

const MDPreview = dynamic(
  () => import('@uiw/react-md-editor').then(mod => mod.default.Markdown),
  { ssr: false },
)

interface MarkdownPreviewProps {
  source: string
  className?: string
  style?: React.CSSProperties
}

export default function MarkdownPreview({
  source,
  className,
  style,
}: MarkdownPreviewProps) {
  return (
    <div data-color-mode="light" className={className}>
      <MDPreview source={source} style={style} />
    </div>
  )
}
