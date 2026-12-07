
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  LogOut,
  Menu,
  UserCircle,
} from "lucide-react";

import { useAppSelector } from "@/hooks/redux";
import { useLogoutMutation } from "@/features/auth/auth.api";

interface AppHeaderProps {
  onMenuClick: () => void;
}

export default function AppHeader({
  onMenuClick,
}: AppHeaderProps) {
  const router = useRouter();

  const user = useAppSelector((state) => state.auth.user);

  const [logout, { isLoading }] = useLogoutMutation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout().unwrap();
    } catch {
      // Local authentication state is cleared by the API lifecycle.
    } finally {
      router.replace("/login");
    }
  };

  const fullName = [
    user?.first_name,
    user?.last_name,
  ].filter(Boolean).join(" ");

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu size={21} />
        </button>

        <div>
          <p className="text-sm font-semibold text-slate-800">
            PeopleSphere
          </p>
          <p className="hidden text-xs text-slate-400 sm:block">
            Human Resource Management System
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <button
          type="button"
          onClick={() => router.push("/notifications")}
          aria-label="Notifications"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
        >
          <Bell size={19} />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50"
          >
            <UserCircle size={30} className="text-slate-500" />

            <div className="hidden text-left sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {fullName || user?.username}
              </p>
              <p className="text-xs text-slate-400">
                {user?.roles[0] ?? "User"}
              </p>
            </div>
          </button>

          {menuOpen && (
            <>
              <button
                type="button"
                aria-label="Close user menu"
                onClick={() => setMenuOpen(false)}
                className="fixed inset-0 z-40 cursor-default"
              />

              <div className="absolute right-0 top-12 z-50 w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                <div className="border-b border-slate-100 px-3 py-2">
                  <p className="text-sm font-semibold text-slate-800">
                    {fullName || user?.username}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-400">
                    {user?.username}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleLogout}
                  className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  <LogOut size={16} />
                  {isLoading ? "Signing out..." : "Logout"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
