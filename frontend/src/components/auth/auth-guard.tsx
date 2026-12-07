
"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";

import { useAppSelector } from "@/hooks/redux";
import { useGetMeQuery } from "@/features/auth/auth.api";
import PageLoader from "@/components/shared/page-loader";

import type { SystemRole } from "@/types/auth.types";

interface AuthGuardProps {
  children: React.ReactNode;
  allowedRoles?: SystemRole[];
  requiredPermissions?: string[];
  allowMustChangePassword?: boolean;
}

export default function AuthGuard({
  children,
  allowedRoles,
  requiredPermissions,
  allowMustChangePassword = false,
}: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();

  const user = useAppSelector((state) => state.auth.user);

  const {
    isLoading,
    isFetching,
    isError,
  } = useGetMeQuery(undefined, {
    skip: !!user,
  });

  const loading = !user && (isLoading || isFetching);

  useEffect(() => {
    if (loading) return;

    if (!user || isError) {
      router.replace("/login");
      return;
    }

    if (user.account_status !== "ACTIVE") {
      router.replace("/login");
      return;
    }

    if (
      user.must_change_password &&
      !allowMustChangePassword &&
      pathname !== "/change-password"
    ) {
      router.replace("/change-password");
      return;
    }

    if (
      !user.must_change_password &&
      pathname === "/change-password" &&
      !allowMustChangePassword
    ) {
      router.replace("/dashboard");
    }
  }, [
    user,
    isError,
    loading,
    router,
    pathname,
    allowMustChangePassword,
  ]);

  if (loading || !user || isError) {
    return <PageLoader />;
  }

  if (user.account_status !== "ACTIVE") {
    return <PageLoader />;
  }

  if (
    user.must_change_password &&
    !allowMustChangePassword
  ) {
    return <PageLoader />;
  }

  if (
    allowedRoles &&
    !allowedRoles.some((role) => user.roles.includes(role))
  ) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-gray-900">
            Access Denied
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            You do not have permission to access this page.
          </p>
        </div>
      </div>
    );
  }

  if (
    requiredPermissions &&
    !requiredPermissions.every((permission) =>
      user.permissions.includes(permission),
    )
  ) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-gray-900">
            Access Denied
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            You do not have the required permissions.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
