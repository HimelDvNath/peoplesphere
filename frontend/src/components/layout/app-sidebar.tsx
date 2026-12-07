
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CalendarCheck,
  ClipboardList,
  FileBarChart,
  FileClock,
  Gauge,
  GraduationCap,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  UserCog,
  Bell,
  X,
} from "lucide-react";

import { cn } from "@/utils/cn";
import { useAppSelector } from "@/hooks/redux";
import type { SystemRole } from "@/types/auth.types";

interface AppSidebarProps {
  open: boolean;
  onClose: () => void;
}

interface NavigationItem {
  label: string;
  href: string;
  icon: React.ElementType;
  permissions?: string[];
  roles?: SystemRole[];
}

interface NavigationGroup {
  title: string;
  items: NavigationItem[];
}

const navigationGroups: NavigationGroup[] = [
  {
    title: "OVERVIEW",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "PEOPLE",
    items: [
      {
        label: "Employees",
        href: "/employees",
        icon: Users,
        permissions: ["employee.read"],
      },
      {
        label: "Departments",
        href: "/departments",
        icon: Building2,
        permissions: ["department.read"],
      },
      {
        label: "Designations",
        href: "/designations",
        icon: GraduationCap,
        permissions: ["designation.read"],
      },
      {
        label: "Job Positions",
        href: "/job-positions",
        icon: BriefcaseBusiness,
        permissions: ["job_position.read"],
      },
      {
        label: "Users",
        href: "/users",
        icon: UserCog,
        permissions: ["user.read"],
      },
      {
        label: "Roles & Permissions",
        href: "/roles",
        icon: ShieldCheck,
        permissions: ["role.read", "permission.read"],
      },
    ],
  },
  {
    title: "HR OPERATIONS",
    items: [
      {
        label: "Attendance",
        href: "/attendance",
        icon: CalendarCheck,
        permissions: ["attendance.read"],
      },
      {
        label: "Leave Management",
        href: "/leave",
        icon: CalendarDays,
        permissions: ["leave.read"],
      },
      {
        label: "Payroll",
        href: "/payroll",
        icon: ClipboardList,
        permissions: ["payroll.read"],
      },
      {
        label: "Onboarding & Offboarding",
        href: "/onboarding",
        icon: UserRound,
        permissions: ["onboarding.read", "offboarding.read"],
      },
      {
        label: "Holidays",
        href: "/holidays",
        icon: CalendarDays,
        permissions: ["holiday.read", "calendar.read"],
      },
    ],
  },
  {
    title: "TALENT MANAGEMENT",
    items: [
      {
        label: "Recruitment",
        href: "/recruitment",
        icon: BriefcaseBusiness,
        permissions: ["recruitment.read"],
      },
      {
        label: "Performance",
        href: "/performance",
        icon: Activity,
        permissions: ["performance.read"],
      },
    ],
  },
  {
    title: "INSIGHTS",
    items: [
      {
        label: "Reports",
        href: "/reports",
        icon: FileBarChart,
        permissions: ["report.read"],
      },
      {
        label: "Audit Logs",
        href: "/audit-logs",
        icon: FileClock,
        permissions: ["audit_log.read"],
        roles: ["SUPER_ADMIN", "HR_ADMIN"],
      },
      {
        label: "Notifications",
        href: "/notifications",
        icon: Bell,
        permissions: ["notification.read"],
      },
    ],
  },
  {
    title: "ADMINISTRATION",
    items: [
      {
        label: "Company Settings",
        href: "/company-settings",
        icon: Settings,
        permissions: ["company_settings.read"],
      },
    ],
  },
];

export default function AppSidebar({
  open,
  onClose,
}: AppSidebarProps) {
  const pathname = usePathname();

  const user = useAppSelector((state) => state.auth.user);

  const canView = (item: NavigationItem): boolean => {
    if (!user) return false;

    if (
      item.roles &&
      !item.roles.some((role) => user.roles.includes(role))
    ) {
      return false;
    }

    if (!item.permissions?.length) return true;

    return item.permissions.some((permission) =>
      user.permissions.includes(permission),
    );
  };

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:z-auto lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <Link
            href="/dashboard"
            onClick={onClose}
            className="flex items-center gap-3"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Gauge size={21} />
            </div>

            <div>
              <p className="text-lg font-bold tracking-tight text-slate-900">
                PeopleSphere
              </p>
              <p className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
                HR Management
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {navigationGroups.map((group) => {
            const visibleItems = group.items.filter(canView);

            if (visibleItems.length === 0) return null;

            return (
              <section key={group.title}>
                <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.14em] text-slate-400">
                  {group.title}
                </p>

                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const active =
                      pathname === item.href ||
                      (item.href !== "/dashboard" &&
                        pathname.startsWith(`${item.href}/`));

                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onClose}
                        className={cn(
                          "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                          active
                            ? "bg-blue-50 text-blue-700"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                        )}
                      >
                        <Icon size={18} />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <p className="text-xs text-slate-400">
            PeopleSphere HRMS
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Human Resource Management
          </p>
        </div>
      </aside>
    </>
  );
}
