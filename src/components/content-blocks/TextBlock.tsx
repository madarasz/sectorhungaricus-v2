import { ContentBlock } from '@/types/content'
import RichText from '@/components/RichText'

interface TextBlockProps {
  block: ContentBlock & { type: 'text_block' }
}

type TextStyle = NonNullable<ContentBlock['style']>

const STYLE_CLASSES: Record<TextStyle, string> = {
  normal: 'prose',
  intro: 'prose prose-intro',
  highlight: 'prose bg-charcoal text-cream p-5 md:p-9',
  columns: 'grid gap-x-12 gap-y-8 md:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]',
  'small-print': 'prose text-sm text-charcoal/75',
}

// Each heading 3 starts a new column. Text before the first one uses the full width.
function splitColumns(html: string): { intro: string; columns: string[] } {
  const [intro, ...columns] = html.split(/(?=<h3[ >])/)
  return intro.startsWith('<h3') ? { intro: '', columns: [intro, ...columns] } : { intro, columns }
}

export default function TextBlock({ block }: TextBlockProps) {
  if (!block.content) return null
  const style = block.style ?? 'normal'

  if (style === 'columns') {
    const { intro, columns } = splitColumns(block.content)
    return (
      <div data-testid="text-block" data-style={style}>
        {intro.trim() && <RichText className="prose mb-6" html={intro} storeBoxes={block.storeBoxes} />}
        <div className={STYLE_CLASSES.columns}>
          {columns.map((html, index) => (
            <RichText key={index} className="prose prose-column min-w-0 pt-5 border-t-3 border-charcoal" html={html} storeBoxes={block.storeBoxes} data-testid="text-column" />
          ))}
        </div>
      </div>
    )
  }

  return <RichText className={STYLE_CLASSES[style]} data-testid="text-block" data-style={style} html={block.content} storeBoxes={block.storeBoxes} />
}
