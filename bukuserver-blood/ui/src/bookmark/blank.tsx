import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'

type Props = { title: string; hint: string; action: string; onAct: () => void }

/** What stands on the page instead of a list, written on its lines. */
export function Blank({ title, hint, action, onAct }: Props) {
  return (
    <Empty className="items-start gap-0 p-0 pl-[calc(var(--margin-width)+0.75rem)] text-left md:pl-[calc(var(--margin-width)+1rem)]">
      <EmptyHeader className="items-start gap-0">
        <EmptyTitle className="leading-8">{title}</EmptyTitle>
        <EmptyDescription className="leading-8">{hint}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="h-16 items-start justify-center">
        <Button variant="outline" onClick={onAct}>
          {action}
        </Button>
      </EmptyContent>
    </Empty>
  )
}
