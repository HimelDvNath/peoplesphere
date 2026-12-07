import { format, isValid, parseISO } from "date-fns";

export function formatDate(
  value: string | Date | null | undefined,
  pattern = "dd MMM yyyy",
): string {
  if (!value) return "—";

  const date = value instanceof Date ? value : parseISO(value);

  return isValid(date) ? format(date, pattern) : "—";
}

export function formatDateTime(
  value: string | Date | null | undefined,
): string {
  return formatDate(value, "dd MMM yyyy, hh:mm a");
}