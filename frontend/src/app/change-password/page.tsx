
"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { forwardRef } from "react";
import { Eye, EyeOff } from "lucide-react";

import AuthGuard from "@/components/auth/auth-guard";
import { useChangePasswordMutation } from "@/features/auth/auth.api";
import { useAppDispatch } from "@/hooks/redux";
import { updateMustChangePassword } from "@/features/auth/auth.slice";

const passwordSchema = z
  .object({
    current_password: z.string().min(1, "Current password is required."),
    new_password: z
      .string()
      .min(8, "Password must be at least 8 characters."),
    confirm_password: z.string().min(1, "Confirm your password."),
  })
  .refine((values) => values.new_password === values.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;

function getErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = error.data;

    if (
      data &&
      typeof data === "object" &&
      "message" in data &&
      typeof data.message === "string"
    ) {
      return data.message;
    }
  }

  return "Unable to change password. Please try again.";
}

const PasswordInput = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & {
    show: boolean;
    onToggle: () => void;
  }
>(function PasswordInput({ show, onToggle, className, ...props }, ref) {
  return (
    <div className="relative">
      <input
        ref={ref}
        {...props}
        className={`w-full rounded-lg border border-slate-300 px-3 py-3 pr-11 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${className ?? ""}`}
      />
      <button
        type="button"
        aria-label={show ? "Hide password" : "Show password"}
        onClick={onToggle}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
});

function ChangePasswordForm() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const [changePassword, { isLoading, error }] =
    useChangePasswordMutation();

  const [successMessage, setSuccessMessage] = useState("");
  const [visibleFields, setVisibleFields] = useState({
    current: false,
    next: false,
    confirm: false,
  });

  const toggleField = (field: keyof typeof visibleFields) => {
    setVisibleFields((current) => ({
      ...current,
      [field]: !current[field],
    }));
  };

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
  });

  const onSubmit = async (values: PasswordFormValues) => {
    setSuccessMessage("");

    try {
      await changePassword({
        current_password: values.current_password,
        new_password: values.new_password,
      }).unwrap();

      dispatch(updateMustChangePassword(false));
      setSuccessMessage("Password changed successfully.");

      router.replace("/dashboard");
    } catch {
      // Error is displayed below.
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          Change Password
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Please update your password to continue.
        </p>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="mt-7 space-y-5"
        >
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Current Password
            </label>
            <PasswordInput
              type={visibleFields.current ? "text" : "password"}
              autoComplete="current-password"
              show={visibleFields.current}
              onToggle={() => toggleField("current")}
              {...register("current_password")}
            />
            {errors.current_password && (
              <p className="mt-1 text-xs text-red-600">
                {errors.current_password.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              New Password
            </label>
            <PasswordInput
              type={visibleFields.next ? "text" : "password"}
              autoComplete="new-password"
              show={visibleFields.next}
              onToggle={() => toggleField("next")}
              {...register("new_password")}
            />
            {errors.new_password && (
              <p className="mt-1 text-xs text-red-600">
                {errors.new_password.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Confirm New Password
            </label>
            <PasswordInput
              type={visibleFields.confirm ? "text" : "password"}
              autoComplete="new-password"
              show={visibleFields.confirm}
              onToggle={() => toggleField("confirm")}
              {...register("confirm_password")}
            />
            {errors.confirm_password && (
              <p className="mt-1 text-xs text-red-600">
                {errors.confirm_password.message}
              </p>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {getErrorMessage(error)}
            </div>
          )}

          {successMessage && (
            <p className="text-sm text-green-700">
              {successMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default function ChangePasswordPage() {
  return (
    <AuthGuard allowMustChangePassword>
      <ChangePasswordForm />
    </AuthGuard>
  );
}
