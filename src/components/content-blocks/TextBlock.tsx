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

// The limits come from the smallest column (16rem) and the gap (3rem) of the "columns" style
const THREE_COLUMNS = '@min-[35rem]:@max-[54rem]:grid-rows-[auto_1fr] @min-[35rem]:@max-[54rem]:*:first:row-span-2'

const splitSections = (html: string) => html.split(/(?=<h3[ >])/).filter((section) => section.trim())

// Each heading 3 starts a new column. With horizontal lines in the text, the lines start the columns,
// and a column can have more than one heading. Text before the first heading uses the full width.
function splitColumns(html: string): { intro: string; columns: string[][]; grouped: boolean } {
  const start = html.search(/<h3[ >]/)
  if (start < 0) return { intro: html, columns: [], grouped: false }
  const groups = html.slice(start).split(/<hr\s*\/?>/)
  const grouped = groups.length > 1
  return {
    intro: html.slice(0, start),
    columns: grouped ? groups.map(splitSections) : splitSections(html.slice(start)).map((section) => [section]),
    grouped,
  }
}

export default function TextBlock({ block }: TextBlockProps) {
  if (!block.content) return null
  const style = block.style ?? 'normal'

  if (style === 'columns') {
    const { intro, columns, grouped } = splitColumns(block.content)
    return (
      <div className="@container" data-testid="text-block" data-style={style}>
        {intro.trim() && <RichText className="prose mb-6" html={intro} storeBoxes={block.storeBoxes} />}
        {/* If there is space for only two of three columns, the third one is below the second one, or below both when the text has groups */}
        <div className={`${STYLE_CLASSES.columns} ${columns.length !== 3 ? '' : grouped ? 'text-columns-grouped' : THREE_COLUMNS}`}>
          {columns.map((sections, index) => (
            <div key={index} className="min-w-0 space-y-8" data-testid="text-column">
              {sections.map((html, section) => (
                <RichText key={section} className="prose prose-column pt-5 border-t-3 border-charcoal" html={html} storeBoxes={block.storeBoxes} />
              ))}
            </div>
          ))}
        </div>
      </div>
    )
  }

  return <RichText className={STYLE_CLASSES[style]} data-testid="text-block" data-style={style} html={block.content} storeBoxes={block.storeBoxes} />
}
