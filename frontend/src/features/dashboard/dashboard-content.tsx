
"use client";

import {
  Users,
  UserCheck,
  UserX,
  CalendarDays,
  Building2,
  Cake,
  UserPlus,
  RefreshCw,
} from "lucide-react";

import { useGetDashboardQuery } from "./dashboard.api";
import DashboardStatCard from "./dashboard-stat-card";
import PageLoader from "@/components/shared/page-loader";
import ErrorState from "@/components/shared/error-state";
import EmptyState from "@/components/shared/empty-state";
import { formatDate } from "@/utils/date";

const statisticCards = [
  {
    key: "total_employees",
    title: "Total Employees",
    description: "Employees in the organization",
    icon: Users,
  },
  {
    key: "active_employees",
    title: "Active Employees",
    description: "Currently active employees",
    icon: UserCheck,
  },
  {
    key: "on_leave",
    title: "On Leave",
    description: "Employees currently on leave",
    icon: CalendarDays,
  },
  {
    key: "inactive_employees",
    title: "Inactive Employees",
    description: "Inactive employee records",
    icon: UserX,
  },
];

function getName(
  firstName?: string,
  lastName?: string,
  fullName?: string,
) {
  return (
    fullName ||
    [firstName, lastName].filter(Boolean).join(" ") ||
    "Unknown employee"
  );
}

export default function DashboardContent() {
  const {
    data,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useGetDashboardQuery();

  if (isLoading) {
    return <PageLoader />;
  }

  if (isError || !data) {
    return (
      <ErrorState
        title="Unable to load dashboard"
        message="Please check your connection and try again."
        onRetry={() => void refetch()}
      />
    );
  }

  const statistics = data.statistics ?? {};
  const departments = data.departments ?? [];
  const recentJoiners = data.recent_joiners ?? [];
  const birthdays = data.upcoming_birthdays ?? [];

  const availableCards = statisticCards.filter(
    (card) => statistics[card.key] !== undefined,
  );

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Organization overview and HR activities.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={isFetching ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      <section>
        <div className="mb-4 flex items-center gap-2">
          <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
            <Users size={18} />
          </div>
          <h2 className="font-semibold text-slate-800">
            Workforce Overview
          </h2>
        </div>

        {availableCards.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {availableCards.map((card) => (
              <DashboardStatCard
                key={card.key}
                title={card.title}
                value={statistics[card.key] ?? 0}
                description={card.description}
                icon={card.icon}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No workforce statistics available"
            description="The dashboard API did not return workforce statistics."
          />
        )}
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <div className="flex items-center gap-2">
              <Building2 size={19} className="text-blue-600" />
              <h2 className="font-semibold text-slate-800">
                Department Overview
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              {departments.length} departments
            </span>
          </div>

          {departments.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No departments found"
                description="Department information will appear here."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {departments.map((department, index) => (
                <div
                  key={
                    department.id ??
                    department.department_id ??
                    `department-${index}`
                  }
                  className="flex items-center justify-between gap-3 px-5 py-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {department.name ??
                        department.department_name ??
                        "Unnamed department"}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    {department.employee_count ??
                      department.total_employees ??
                      0} employees
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center gap-2 border-b border-slate-100 p-5">
            <UserPlus size={19} className="text-green-600" />
            <h2 className="font-semibold text-slate-800">
              Recent Joiners
            </h2>
          </div>

          {recentJoiners.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No recent joiners"
                description="New employee records will appear here."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentJoiners.map((employee, index) => (
                <div
                  key={
                    employee.employee_id ??
                    employee.employee_code ??
                    `joiner-${index}`
                  }
                  className="flex items-center justify-between gap-3 px-5 py-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {getName(
                        employee.first_name,
                        employee.last_name,
                        employee.employee_name,
                      )}
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-400">
                      {employee.designation_name ??
                        employee.department_name ??
                        employee.employee_code ??
                        "Employee"}
                    </p>
                  </div>

                  <span className="shrink-0 text-xs text-slate-500">
                    {formatDate(employee.joining_date)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-100 p-5">
          <Cake size={19} className="text-orange-500" />
          <h2 className="font-semibold text-slate-800">
            Upcoming Birthdays
          </h2>
        </div>

        {birthdays.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No upcoming birthdays"
              description="Upcoming employee birthdays will appear here."
            />
          </div>
        ) : (
          <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {birthdays.map((employee, index) => (
              <div
                key={
                  employee.employee_id ??
                  employee.employee_code ??
                  `birthday-${index}`
                }
                className="flex items-center gap-3 rounded-lg border border-slate-100 p-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-600">
                  <Cake size={18} />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {getName(
                      employee.first_name,
                      employee.last_name,
                      employee.employee_name,
                    )}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDate(
                      employee.birthday ??
                      employee.date_of_birth,
                    )}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
