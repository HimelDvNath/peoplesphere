export const ATTENDANCE_PUNCH_TYPES = [
  "IN",
  "OUT",
] as const;

export type AttendancePunchType =
  (typeof ATTENDANCE_PUNCH_TYPES)[number];

export const ATTENDANCE_PUNCH_SOURCES = [
  "WEB",
] as const;

export type AttendancePunchSource =
  (typeof ATTENDANCE_PUNCH_SOURCES)[number];