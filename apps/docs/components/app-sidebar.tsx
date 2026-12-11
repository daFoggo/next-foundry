"use client"

import { useTranslations } from "next-intl"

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
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@workspace/ui/components/sidebar"
import { LanguageSwitch } from "@/components/language-switch"
import { Search } from "@/components/search"
import { ThemeToggle } from "@/components/theme-toggle"
import { Link, usePathname } from "@/i18n/navigation"
import type { NavSection } from "@/lib/nav"

export function AppSidebar({ sections }: { sections: NavSection[] }) {
  const t = useTranslations("nav")
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  // Close the mobile sheet once a link is followed.
  const close = () => setOpenMobile(false)

  return (
    <Sidebar>
      <SidebarHeader className="gap-3">
        <Link href="/" onClick={close} className="px-2 pt-1 font-semibold">
          {t("brand")}
        </Link>
        <Search />
      </SidebarHeader>
      <SidebarContent>
        {sections.map((section) => (
          <SidebarGroup key={section.url}>
            <SidebarGroupLabel
              render={<Link href={section.url} onClick={close} />}
              className={pathname === section.url ? "text-foreground" : ""}
            >
              {section.title}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {section.groups.map((group) =>
                  group.title ? (
                    <SidebarMenuItem key={group.title}>
                      {group.url ? (
                        <SidebarMenuButton
                          isActive={pathname === group.url}
                          render={<Link href={group.url} onClick={close} />}
                        >
                          {group.title}
                        </SidebarMenuButton>
                      ) : (
                        <p className="px-2 py-1 text-xs font-medium text-muted-foreground">
                          {group.title}
                        </p>
                      )}
                      <SidebarMenuSub>
                        {group.pages.map((page) => (
                          <SidebarMenuSubItem key={page.url}>
                            <SidebarMenuSubButton
                              isActive={pathname === page.url}
                              render={<Link href={page.url} onClick={close} />}
                            >
                              {page.title}
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </SidebarMenuItem>
                  ) : (
                    group.pages.map((page) => (
                      <SidebarMenuItem key={page.url}>
                        <SidebarMenuButton
                          isActive={pathname === page.url}
                          render={<Link href={page.url} onClick={close} />}
                        >
                          {page.title}
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))
                  )
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="flex-row justify-end">
        <LanguageSwitch />
        <ThemeToggle />
      </SidebarFooter>
    </Sidebar>
  )
}
