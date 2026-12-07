
import { baseApi } from "@/services/base-api";
import {
  clearAuth,
  setAuthUser,
} from "./auth.slice";

import type {
  AuthUser,
  LoginPayload,
  ChangePasswordPayload,
} from "@/types/auth.types";

interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data?: T;
  user?: AuthUser;
}

function extractAuthUser(response: unknown): AuthUser {
  const root = response as ApiEnvelope<unknown>;

  const data = root?.data as
    | { user?: AuthUser }
    | AuthUser
    | undefined;

  const user =
    (data && "user" in data ? data.user : data) ??
    root?.user;

  if (
    !user ||
    typeof user !== "object" ||
    !("account_status" in user) ||
    !("user_id" in user || "id" in user)
  ) {
    throw new Error("Invalid authentication response.");
  }

  const authUser = user as AuthUser & {
    id?: string;
    roles?: string[];
    permissions?: string[];
  };

  return {
    ...authUser,
    user_id: authUser.user_id ?? authUser.id!,
    roles: authUser.roles ?? [],
    permissions: authUser.permissions ?? [],
    session_id: authUser.session_id ?? "",
  };
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<AuthUser, LoginPayload>({
      query: (body) => ({
        url: "/auth/login",
        method: "POST",
        body,
      }),

      transformResponse: (response: unknown) =>
        extractAuthUser(response),

      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setAuthUser(data));
        } catch {
          dispatch(clearAuth());
        }
      },
    }),

    getMe: builder.query<AuthUser, void>({
      query: () => ({
        url: "/auth/me",
        method: "GET",
      }),

      transformResponse: (response: unknown) =>
        extractAuthUser(response),

      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setAuthUser(data));
        } catch {
          dispatch(clearAuth());
        }
      },

      providesTags: ["Auth"],
    }),

    logout: builder.mutation<unknown, void>({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),

      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          dispatch(clearAuth());
        }
      },
    }),

    changePassword: builder.mutation<
      unknown,
      ChangePasswordPayload
    >({
      query: (body) => ({
        url: "/auth/change-password",
        method: "PATCH",
        body,
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useGetMeQuery,
  useLogoutMutation,
  useChangePasswordMutation,
} = authApi;
