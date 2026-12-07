"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import PageLoader from "@/components/shared/page-loader";
import { useGetMeQuery } from "@/features/auth/auth.api";
import { useAppSelector } from "@/hooks/redux";

export default function RootPage() {
  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);
  const { isLoading, isFetching, isError } = useGetMeQuery(undefined, {
    skip: Boolean(user),
  });

  useEffect(() => {
    if (user) {
      router.replace("/dashboard");
      return;
    }

    if (!isLoading && !isFetching && isError) {
      router.replace("/login");
    }
  }, [isError, isFetching, isLoading, router, user]);

  return <PageLoader />;
}
