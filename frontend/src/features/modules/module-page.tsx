import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Database,
} from "lucide-react";

export interface ModuleDefinition {
  title: string;
  description: string;
  section: string;
}

export const moduleDefinitions: Record<string, ModuleDefinition> = {
  employees: {
    title: "Employees",
    description: "Manage employee profiles, employment details, and records.",
    section: "People",
  },
  departments: {
    title: "Departments",
    description: "Organize your workforce by department and ownership.",
    section: "People",
  },
  designations: {
    title: "Designations",
    description: "Maintain the designations used across your organization.",
    section: "People",
  },
  "job-positions": {
    title: "Job Positions",
    description: "Manage job positions and their department assignments.",
    section: "People",
  },
  users: {
    title: "Users",
    description: "Manage application users, access, and account status.",
    section: "People",
  },
  roles: {
    title: "Roles & Permissions",
    description: "Control roles and permissions for the PeopleSphere system.",
    section: "People",
  },
  attendance: {
    title: "Attendance",
    description: "Review attendance punches and employee attendance activity.",
    section: "HR Operations",
  },
  leave: {
    title: "Leave Management",
    description: "Manage leave types, balances, and leave applications.",
    section: "HR Operations",
  },
  payroll: {
    title: "Payroll",
    description: "Manage payroll periods, runs, and employee payroll records.",
    section: "HR Operations",
  },
  onboarding: {
    title: "Onboarding & Offboarding",
    description: "Track employee onboarding and offboarding workflows.",
    section: "HR Operations",
  },
  holidays: {
    title: "Holidays",
    description: "Manage company holidays and calendar settings.",
    section: "HR Operations",
  },
  recruitment: {
    title: "Recruitment",
    description: "Track vacancies, candidates, interviews, and hiring stages.",
    section: "Talent Management",
  },
  performance: {
    title: "Performance",
    description: "Manage performance cycles, goals, and reviews.",
    section: "Talent Management",
  },
  reports: {
    title: "Reports",
    description: "View workforce reports and organizational insights.",
    section: "Insights",
  },
  "audit-logs": {
    title: "Audit Logs",
    description: "Review security and activity history across the system.",
    section: "Insights",
  },
  notifications: {
    title: "Notifications",
    description: "Review system notifications and employee alerts.",
    section: "Insights",
  },
  "company-settings": {
    title: "Company Settings",
    description: "Configure organization details and HR policies.",
    section: "Administration",
  },
};

export default function ModulePage({ definition }: { definition: ModuleDefinition }) {
  return (
    <div className="space-y-7">
      <div>
        <Link
          href="/dashboard"
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-600"
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
          {definition.section}
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          {definition.title}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{definition.description}</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <Database size={22} />
        </div>
        <h2 className="mt-5 text-lg font-semibold text-slate-900">
          {definition.title} workspace
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          This page is connected to the protected application shell and is ready
          for its records, filters, and actions.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            ["API-ready", "Connected to the application structure"],
            ["Permission-aware", "Protected by your account access"],
            ["Workspace", "Ready for module records"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg border border-slate-100 bg-slate-50 p-4">
              <CheckCircle2 size={17} className="text-green-600" />
              <p className="mt-3 text-sm font-semibold text-slate-800">{label}</p>
              <p className="mt-1 text-xs text-slate-500">{value}</p>
            </div>
          ))}
        </div>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          View dashboard
          <ArrowUpRight size={16} />
        </Link>
      </section>
    </div>
  );
}
