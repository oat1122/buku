import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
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

export function TagSidebar({ tags, total, picked, onPick, ms }: Props) {
  const untagged = tags.find(({ tag }) => tag === UNTAGGED)

  return (
    <Sidebar>
      <SidebarHeader className="h-14 justify-center px-4">
        <span className="text-sm font-semibold">buku</span>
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
      <SidebarFooter className="gap-1 border-t px-4 py-3 text-xs text-muted-foreground">
        {ms !== undefined && <span className="tabular-nums">server ตอบใน {ms.toFixed(1)} ms</span>}
        <a href="../home/" className="w-fit hover:text-foreground hover:underline">
          หน้าเว็บแบบเดิม
        </a>
      </SidebarFooter>
    </Sidebar>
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
      <SidebarMenuButton isActive={isPicked} aria-current={isPicked} className="pr-12" onClick={pick}>
        <span className="truncate">{name}</span>
      </SidebarMenuButton>
      <SidebarMenuBadge className="justify-end font-normal text-muted-foreground">{count.toLocaleString('th')}</SidebarMenuBadge>
    </SidebarMenuItem>
  )
}
