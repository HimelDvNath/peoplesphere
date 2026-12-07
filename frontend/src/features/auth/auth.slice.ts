
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AuthUser } from "@/types/auth.types";

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setAuthUser: (state, action: PayloadAction<AuthUser>) => {
      state.user = action.payload;
      state.isAuthenticated =
        action.payload.account_status === "ACTIVE";
    },

    clearAuth: (state) => {
      state.user = null;
      state.isAuthenticated = false;
    },

    updateMustChangePassword: (
      state,
      action: PayloadAction<boolean>,
    ) => {
      if (state.user) {
        state.user.must_change_password = action.payload;
      }
    },
  },
});

export const {
  setAuthUser,
  clearAuth,
  updateMustChangePassword,
} = authSlice.actions;

export default authSlice.reducer;
