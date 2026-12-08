"use client";

import {
  BarChart3Icon,
  BookOpenIcon,
  BuildingIcon,
  CalendarCheckIcon,
  CalendarDaysIcon,
  CalendarIcon,
  ClipboardCheckIcon,
  GraduationCapIcon,
  LayoutDashboardIcon,
  ScrollTextIcon,
  SchoolIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { useApiQuery } from "@/hooks/use-api";
import type { ApiData } from "@/lib/api/client";
import type { Permission } from "@/lib/auth/permissions";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import type { Me } from "@/lib/services/auth";
import type { getPendingGradeSections } from "@/lib/services/sections";
import { useT } from "./i18n-provider";

type NavItem = {
  href: string;
  label: TranslationKey;
  icon: LucideIcon;
  permission?: Permission;
  exact?: boolean;
  /** Shows a live count next to the item. */
  badge?: "pendingGrades";
};
type NavGroup = { label: TranslationKey; items: NavItem[] };
export type Portal = "admin" | "teacher" | "student";

const NAV: Record<Portal, { portal: TranslationKey; groups: NavGroup[] }> = {
  admin: {
    portal: "portal.admin",
    groups: [
      {
        label: "nav.group.overview",
        items: [{ href: "/admin", label: "nav.dashboard", icon: LayoutDashboardIcon, exact: true }],
      },
      {
        label: "nav.group.people",
        items: [{ href: "/admin/users", label: "nav.users", icon: UsersIcon, permission: "user:read" }],
      },
      {
        label: "nav.group.setup",
        items: [
          { href: "/admin/organization", label: "nav.organization", icon: BuildingIcon, permission: "organization:manage" },
          { href: "/admin/academics", label: "nav.academics", icon: CalendarIcon, permission: "academic:manage" },
          { href: "/admin/courses", label: "nav.courses", icon: BookOpenIcon, permission: "course:create" },
        ],
      },
      {
        label: "nav.group.classes",
        items: [
          { href: "/admin/sections", label: "nav.sections", icon: SchoolIcon, permission: "section:create" },
          { href: "/admin/grades", label: "nav.gradeApprovals", icon: ClipboardCheckIcon, permission: "grade:approve", badge: "pendingGrades" },
        ],
      },
      {
        label: "nav.group.insights",
        items: [
          { href: "/admin/reports", label: "nav.reports", icon: BarChart3Icon, permission: "report:read" },
          { href: "/admin/audit", label: "nav.audit", icon: ScrollTextIcon, permission: "audit:read" },
        ],
      },
    ],
  },
  teacher: {
    portal: "portal.teacher",
    groups: [
      {
        label: "nav.group.overview",
        items: [{ href: "/teacher", label: "nav.dashboard", icon: LayoutDashboardIcon, exact: true }],
      },
      {
        label: "nav.group.teacher",
        items: [{ href: "/teacher/sections", label: "nav.myClasses", icon: SchoolIcon, permission: "grade:enter" }],
      },
    ],
  },
  student: {
    portal: "portal.student",
    groups: [
      {
        label: "nav.group.overview",
        items: [{ href: "/student", label: "nav.dashboard", icon: LayoutDashboardIcon, exact: true }],
      },
      {
        label: "nav.group.student",
        items: [
          { href: "/student/timetable", label: "nav.timetable", icon: CalendarDaysIcon },
          { href: "/student/attendance", label: "nav.attendance", icon: CalendarCheckIcon, permission: "attendance:read" },
          { href: "/student/grades", label: "nav.grades", icon: GraduationCapIcon, permission: "grade:read" },
        ],
      },
    ],
  },
};

// Hover is a neutral grey and the current page is tinted with an accent bar,
// so the two never look alike. The bar and badge hide when collapsed to icons.
const ITEM_CLASS =
  "relative h-10 gap-3 rounded-lg px-3 text-sidebar-foreground/80 transition-colors [&_svg]:size-[18px] [&_svg]:text-muted-foreground " +
  "hover:bg-muted hover:text-foreground hover:[&_svg]:text-foreground " +
  "data-active:bg-primary/10 data-active:font-semibold data-active:text-primary data-active:[&_svg]:text-primary data-active:hover:bg-primary/15 " +
  "before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-r-full before:bg-primary before:opacity-0 before:transition-opacity data-active:before:opacity-100 " +
  "group-data-[collapsible=icon]:before:hidden";

/**
 * Portal navigation, in labelled groups. Menu items the user has no permission
 * for are hidden (and empty groups with them); the API still checks every request.
 * The profile menu lives in the top navbar.
 */
export function AppSidebar({ me, portal }: { me: Me; portal: Portal }) {
  const pathname = usePathname();
  const t = useT();
  const nav = NAV[portal];
  const groups = nav.groups
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.permission || me.permissions.includes(i.permission)) }))
    .filter((g) => g.items.length > 0);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b px-3 py-3 group-data-[collapsible=icon]:px-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild className="h-14 hover:bg-muted">
              <Link href={me.home}>
                {/* Shrinks back to 8 when the sidebar is collapsed to icons. */}
                <div className="flex aspect-square size-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-primary/25 group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:rounded-lg">
                  <GraduationCapIcon className="size-6 group-data-[collapsible=icon]:size-4" />
                </div>
                <div className="grid flex-1 text-left leading-tight">
                  <span className="truncate text-base font-semibold">{t("app.name")}</span>
                  <span className="truncate text-xs text-muted-foreground">{t(nav.portal)}</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="gap-1 px-2 py-3 group-data-[collapsible=icon]:px-0">
        {groups.map((group) => (
          <SidebarGroup key={group.label} className="py-1.5">
            <SidebarGroupLabel className="mb-1 h-6 px-3 text-[11px] font-semibold tracking-wider text-muted-foreground/70 uppercase">
              {t(group.label)}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {group.items.map((item) => {
                  const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const label = t(item.label);
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton asChild isActive={active} tooltip={label} className={ITEM_CLASS}>
                        <Link href={item.href}>
                          <item.icon />
                          <span>{label}</span>
                        </Link>
                      </SidebarMenuButton>
                      {item.badge === "pendingGrades" && <PendingGradesBadge />}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}

/** Number of sections waiting for approval or publishing; hidden when there are none. */
function PendingGradesBadge() {
  const { data } = useApiQuery<ApiData<typeof getPendingGradeSections>>("/api/grades/pending", { refetchInterval: 60_000 });
  const count = data?.length ?? 0;
  if (count === 0) return null;
  return (
    <SidebarMenuBadge className="top-1/2! right-2 -translate-y-1/2 rounded-full bg-amber-500/15 px-2 text-amber-700 dark:text-amber-400">
      {count}
    </SidebarMenuBadge>
  );
}
