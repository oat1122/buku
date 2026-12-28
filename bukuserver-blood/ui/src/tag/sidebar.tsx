import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { Rings } from '../notebook.tsx'
import { type TagCount, UNTAGGED } from './names.ts'

type Props = {
  tags: TagCount[]
  total: number
  /** `null` stands for all bookmarks. */
  picked: string | null
  onPick: (tag: string | null) => void
  /** How long the server took to answer, in milliseconds. */
  ms: number | undefined
}

/** The left page of the notebook: an index of the tags. On phones it slides in from the side. */
export function TagSidebar({ tags, total, picked, onPick, ms }: Props) {
  const { isMobile } = useSidebar()
  const untagged = tags.find(({ tag }) => tag === UNTAGGED)

  const index = (
    <>
      <SidebarHeader className="h-16.5 justify-center border-b-3 border-double px-4">
        <span className="font-semibold">buku</span>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            <Entry name="ลิงก์ทั้งหมด" count={total} isPicked={picked === null} onPick={() => onPick(null)} />
            {untagged && (
              <Entry
                name="ไม่มีแท็ก"
                count={untagged.count}
                isPicked={picked === UNTAGGED}
                onPick={() => onPick(UNTAGGED)}
              />
            )}
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>แท็ก</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {tags
                .filter(({ tag }) => tag !== UNTAGGED)
                .map(({ tag, count }) => (
                  <Entry key={tag} name={tag} count={count} isPicked={picked === tag} onPick={() => onPick(tag)} />
                ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="gap-1 px-4 py-3 text-xs text-muted-foreground">
        {ms !== undefined && <span className="tabular-nums">server ตอบใน {ms.toFixed(1)} ms</span>}
        <a href="../home/" className="w-fit hover:text-foreground hover:underline">
          หน้าเว็บแบบเดิม
        </a>
      </SidebarFooter>
    </>
  )

  if (isMobile) return <Sidebar>{index}</Sidebar>
  return (
    <div className="relative h-dvh py-4 max-md:hidden">
      <Sidebar collapsible="none" className="rounded-l-xl rounded-r-sm border [view-transition-name:index]">
        {index}
      </Sidebar>
      <Rings />
    </div>
  )
}

type EntryProps = { name: string; count: number; isPicked: boolean; onPick: () => void }

function Entry({ name, count, isPicked, onPick }: EntryProps) {
  const { setOpenMobile } = useSidebar()

  function pick() {
    onPick()
    setOpenMobile(false)
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton isActive={isPicked} aria-current={isPicked} onClick={pick}>
        <span className="truncate">{name}</span>
        <span aria-hidden className="min-w-4 flex-1 translate-y-1 border-b-2 border-dotted" />
        <span className="font-normal text-muted-foreground tabular-nums">{count.toLocaleString('th')}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}
