import type {
    AttendancePunchSource,
    AttendancePunchType,
} from "../../../global/enums/attendance.enum.js";

export interface AttendancePunch {
    id: string;
    employee_id: string;
    punched_by_user_id: string;
    punch_type: AttendancePunchType;
    punch_source: AttendancePunchSource;
    idempotency_key: string;
    punched_at: string;
    created_at: string;
}

export interface CreateAttendancePunchInput {
    punch_type: AttendancePunchType;
    idempotency_key: string;
}

export interface AttendancePunchFilters {
    employee_id?: string;
    punch_type?: AttendancePunchType;
    from?: string;
    to?: string;
}

export interface AttendancePunchListQuery extends AttendancePunchFilters {
    page: number;
    limit: number;
}
