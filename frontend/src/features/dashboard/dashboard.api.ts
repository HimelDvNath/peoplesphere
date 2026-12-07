
import { baseApi } from "@/services/base-api";
import type { DashboardData } from "./dashboard.types";

interface DashboardResponse {
  success?: boolean;
  message?: string;
  data?: DashboardData;
}

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDashboard: builder.query<DashboardData, void>({
      query: () => ({
        url: "/dashboard",
        method: "GET",
        params: {
          upcoming_days: 30,
        },
      }),

      transformResponse: (
        response: DashboardResponse | DashboardData,
      ) => {
        if ("data" in response && response.data) {
          return response.data;
        }

        return response as DashboardData;
      },

      providesTags: ["Dashboard"],
    }),
  }),
});

export const { useGetDashboardQuery } = dashboardApi;
