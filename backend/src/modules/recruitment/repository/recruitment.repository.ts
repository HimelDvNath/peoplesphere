import { PoolClient } from "pg";
import { pool } from "../../../config/database.js";
import type {
    CreateRequisitionInput,
    CreateCandidateInput,
    CreateApplicationInput,
    UpdateApplicationStatusInput,
    CreateInterviewInput,
    SubmitInterviewFeedbackInput,
    CreateJobOfferInput,
    ConvertAcceptedOfferInput,
} from "../types/recruitment.types.js";

async function withTransaction<T>(
    callback: (client: PoolClient) => Promise<T>,
): Promise<T> {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");
        const result = await callback(client);
        await client.query("COMMIT");
        return result;
    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch {
            // Preserve the original database error.
        }
        throw error;
    } finally {
        client.release();
    }
}

function buildPagination(page: number, limit: number) {
    return {
        limit,
        offset: (page - 1) * limit,
    };
}

// =========================================================
// JOB REQUISITIONS
// =========================================================

export async function createRequisition(
    input: CreateRequisitionInput,
    userId: string,
) {
    const result = await pool.query(
        `INSERT INTO job_requisitions (
       requisition_code,
       job_position_id,
       title,
       description,
       requirements,
       employment_type,
       vacancies,
       min_salary,
       max_salary,
       closing_date,
       requested_by_user_id
     )
          VALUES (
       'REQ-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', '') FROM 1 FOR 12)),
       $1,$2,$3,$4,$5,$6,$7,$8,$9,$10
     )
     RETURNING *`,
        [
            input.job_position_id,
            input.title,
            input.description ?? null,
            input.requirements ?? null,
            input.employment_type,
            input.vacancies,
            input.min_salary ?? null,
            input.max_salary ?? null,
            input.closing_date ?? null,
            userId,
        ],
    );

    return result.rows[0];
}

export async function findRequisitions(
    page: number,
    limit: number,
    status?: string,
    search?: string,
) {
    const { offset } = buildPagination(page, limit);
    const values: unknown[] = [];
    const conditions: string[] = [];

    if (status) {
        values.push(status);
        conditions.push(`jr.status = $${values.length}`);
    }

    if (search) {
        values.push(`%${search}%`);
        conditions.push(
            `(jr.title ILIKE $${values.length}
        OR jr.requisition_code ILIKE $${values.length})`,
        );
    }

    const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const countResult = await pool.query(
        `SELECT COUNT(*)::int AS total
     FROM job_requisitions jr
     ${whereClause}`,
        values,
    );

    values.push(limit, offset);

    const result = await pool.query(
        `SELECT
       jr.*,
       jp.title AS job_position_title,
       d.name AS department_name,
       des.name AS designation_name
     FROM job_requisitions jr
     INNER JOIN job_positions jp ON jp.id = jr.job_position_id
     LEFT JOIN departments d ON d.id = jp.department_id
     LEFT JOIN designations des ON des.id = jp.designation_id
     ${whereClause}
     ORDER BY jr.created_at DESC
     LIMIT $${values.length - 1}
     OFFSET $${values.length}`,
        values,
    );

    return {
        data: result.rows,
        pagination: {
            page,
            limit,
            total: countResult.rows[0].total as number,
            total_pages: Math.ceil(
                (countResult.rows[0].total as number) / limit,
            ),
        },
    };
}

export async function findRequisitionById(id: string) {
    const result = await pool.query(
        `SELECT
       jr.*,
       jp.title AS job_position_title,
       d.name AS department_name,
       des.name AS designation_name
     FROM job_requisitions jr
     INNER JOIN job_positions jp ON jp.id = jr.job_position_id
     LEFT JOIN departments d ON d.id = jp.department_id
     LEFT JOIN designations des ON des.id = jp.designation_id
     WHERE jr.id = $1`,
        [id],
    );

    return result.rows[0] ?? null;
}

export async function submitRequisition(id: string) {
    const result = await pool.query(
        `UPDATE job_requisitions
     SET status = 'PENDING'
     WHERE id = $1 AND status = 'DRAFT'
     RETURNING *`,
        [id],
    );

    return result.rows[0] ?? null;
}

export async function reviewRequisition(
    id: string,
    userId: string,
    decision: "APPROVED" | "REJECTED",
) {
    const result = await pool.query(
        `UPDATE job_requisitions
     SET
       status = $2,
       approved_by_user_id = $3,
       approved_at = clock_timestamp()
     WHERE id = $1 AND status = 'PENDING'
     RETURNING *`,
        [id, decision, userId],
    );

    return result.rows[0] ?? null;
}

export async function openRequisition(id: string) {
    const result = await pool.query(
        `UPDATE job_requisitions
     SET status = 'OPEN'
     WHERE id = $1
       AND status = 'APPROVED'
       AND (closing_date IS NULL OR closing_date >= CURRENT_DATE)
     RETURNING *`,
        [id],
    );

    return result.rows[0] ?? null;
}

export async function closeRequisition(id: string) {
    const result = await pool.query(
        `UPDATE job_requisitions
     SET status = 'CLOSED'
     WHERE id = $1 AND status IN ('OPEN', 'APPROVED')
     RETURNING *`,
        [id],
    );

    return result.rows[0] ?? null;
}

// =========================================================
// CANDIDATES
// =========================================================

export async function createCandidate(input: CreateCandidateInput) {
    const result = await pool.query(
        `INSERT INTO candidates (
       first_name,
       last_name,
       email,
       phone,
       current_company,
       current_designation,
       total_experience_years,
       resume_url,
       linkedin_url,
       portfolio_url,
       source,
       notes
     )
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     RETURNING *`,
        [
            input.first_name,
            input.last_name,
            input.email.toLowerCase(),
            input.phone ?? null,
            input.current_company ?? null,
            input.current_designation ?? null,
            input.total_experience_years ?? null,
            input.resume_url ?? null,
            input.linkedin_url ?? null,
            input.portfolio_url ?? null,
            input.source ?? null,
            input.notes ?? null,
        ],
    );

    return result.rows[0];
}

export async function findCandidates(
    page: number,
    limit: number,
    search?: string,
) {
    const { offset } = buildPagination(page, limit);
    const values: unknown[] = [];
    let whereClause = "";

    if (search) {
        values.push(`%${search}%`);
        whereClause = `WHERE (
      first_name ILIKE $1
      OR last_name ILIKE $1
      OR email ILIKE $1
      OR phone ILIKE $1
    )`;
    }

    const countResult = await pool.query(
        `SELECT COUNT(*)::int AS total FROM candidates ${whereClause}`,
        values,
    );

    values.push(limit, offset);

    const result = await pool.query(
        `SELECT *
     FROM candidates
     ${whereClause}
     ORDER BY created_at DESC
     LIMIT $${values.length - 1}
     OFFSET $${values.length}`,
        values,
    );

    const total = countResult.rows[0].total as number;

    return {
        data: result.rows,
        pagination: {
            page,
            limit,
            total,
            total_pages: Math.ceil(total / limit),
        },
    };
}

export async function findCandidateById(id: string) {
    const result = await pool.query(`SELECT * FROM candidates WHERE id = $1`, [
        id,
    ]);

    return result.rows[0] ?? null;
}

// =========================================================
// JOB APPLICATIONS
// =========================================================

export async function createApplication(input: CreateApplicationInput) {
    return withTransaction(async (client) => {
        const requisition = await client.query(
            `SELECT id, status, closing_date
       FROM job_requisitions
       WHERE id = $1
       FOR UPDATE`,
            [input.requisition_id],
        );

        if (!requisition.rows[0]) {
            throw new Error("REQUISITION_NOT_FOUND");
        }

        if (
            requisition.rows[0].status !== "OPEN" ||
            (requisition.rows[0].closing_date &&
                new Date(requisition.rows[0].closing_date) <
                    new Date(new Date().toISOString().slice(0, 10)))
        ) {
            throw new Error("REQUISITION_NOT_OPEN");
        }

        const candidate = await client.query(
            `SELECT id, status FROM candidates WHERE id = $1`,
            [input.candidate_id],
        );

        if (!candidate.rows[0]) {
            throw new Error("CANDIDATE_NOT_FOUND");
        }

        if (candidate.rows[0].status !== "ACTIVE") {
            throw new Error("CANDIDATE_NOT_ACTIVE");
        }

        const result = await client.query(
            `INSERT INTO job_applications (
         requisition_id,
         candidate_id,
         cover_letter,
         expected_salary,
         notice_period_days
       )
       VALUES ($1,$2,$3,$4,$5)
       RETURNING *`,
            [
                input.requisition_id,
                input.candidate_id,
                input.cover_letter ?? null,
                input.expected_salary ?? null,
                input.notice_period_days ?? null,
            ],
        );

        return result.rows[0];
    });
}

export async function findApplications(
    page: number,
    limit: number,
    status?: string,
    search?: string,
) {
    const { offset } = buildPagination(page, limit);
    const values: unknown[] = [];
    const conditions: string[] = [];

    if (status) {
        values.push(status);
        conditions.push(`ja.status = $${values.length}`);
    }

    if (search) {
        values.push(`%${search}%`);
        conditions.push(
            `(c.first_name ILIKE $${values.length}
        OR c.last_name ILIKE $${values.length}
        OR c.email ILIKE $${values.length}
        OR jr.title ILIKE $${values.length})`,
        );
    }

    const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

    const countResult = await pool.query(
        `SELECT COUNT(*)::int AS total
     FROM job_applications ja
     INNER JOIN candidates c ON c.id = ja.candidate_id
     INNER JOIN job_requisitions jr ON jr.id = ja.requisition_id
     ${whereClause}`,
        values,
    );

    values.push(limit, offset);

    const result = await pool.query(
        `SELECT
       ja.*,
       c.first_name,
       c.last_name,
       c.email,
       c.phone,
       jr.requisition_code,
       jr.title AS requisition_title
     FROM job_applications ja
     INNER JOIN candidates c ON c.id = ja.candidate_id
     INNER JOIN job_requisitions jr ON jr.id = ja.requisition_id
     ${whereClause}
     ORDER BY ja.applied_at DESC
     LIMIT $${values.length - 1}
     OFFSET $${values.length}`,
        values,
    );

    const total = countResult.rows[0].total as number;

    return {
        data: result.rows,
        pagination: {
            page,
            limit,
            total,
            total_pages: Math.ceil(total / limit),
        },
    };
}

export async function findApplicationById(id: string) {
    const result = await pool.query(
        `SELECT
       ja.*,
       c.first_name,
       c.last_name,
       c.email,
       c.phone,
       c.resume_url,
       jr.requisition_code,
       jr.title AS requisition_title,
       jr.job_position_id
     FROM job_applications ja
     INNER JOIN candidates c ON c.id = ja.candidate_id
     INNER JOIN job_requisitions jr ON jr.id = ja.requisition_id
     WHERE ja.id = $1`,
        [id],
    );

    return result.rows[0] ?? null;
}

export async function updateApplicationStatus(
    id: string,
    input: UpdateApplicationStatusInput,
) {
    return withTransaction(async (client) => {
        const current = await client.query(
            `SELECT status FROM job_applications WHERE id = $1 FOR UPDATE`,
            [id],
        );

        if (!current.rows[0]) {
            throw new Error("APPLICATION_NOT_FOUND");
        }

        const currentStatus = current.rows[0].status as string;

        const allowedTransitions: Record<string, string[]> = {
            APPLIED: ["SCREENING", "REJECTED", "WITHDRAWN"],
            SCREENING: ["SHORTLISTED", "REJECTED", "WITHDRAWN"],
            SHORTLISTED: ["INTERVIEW", "REJECTED", "WITHDRAWN"],
            INTERVIEW: ["SELECTED", "REJECTED", "WITHDRAWN"],
            SELECTED: ["OFFERED", "REJECTED", "WITHDRAWN"],
            OFFERED: ["HIRED", "REJECTED", "WITHDRAWN"],
        };

        if (!allowedTransitions[currentStatus]?.includes(input.status)) {
            throw new Error("INVALID_APPLICATION_STATUS_TRANSITION");
        }

        const result = await client.query(
            `UPDATE job_applications
       SET status = $2, rejection_reason = $3
       WHERE id = $1
       RETURNING *`,
            [
                id,
                input.status,
                input.status === "REJECTED"
                    ? (input.rejection_reason ?? null)
                    : null,
            ],
        );

        return result.rows[0];
    });
}

// =========================================================
// INTERVIEWS
// =========================================================

export async function createInterview(
    input: CreateInterviewInput,
    userId: string,
) {
    const result = await pool.query(
        `INSERT INTO interview_rounds (
       application_id,
       round_name,
       interview_type,
       scheduled_at,
       duration_minutes,
       location_or_link,
       created_by_user_id
     )
     SELECT $1,$2,$3,$4,$5,$6,$7
     WHERE EXISTS (
       SELECT 1
       FROM job_applications
       WHERE id = $1
         AND status IN ('SHORTLISTED', 'INTERVIEW', 'SELECTED')
     )
     RETURNING *`,
        [
            input.application_id,
            input.round_name,
            input.interview_type,
            input.scheduled_at,
            input.duration_minutes,
            input.location_or_link ?? null,
            userId,
        ],
    );

    if (!result.rows[0]) {
        throw new Error("APPLICATION_NOT_ELIGIBLE_FOR_INTERVIEW");
    }

    await pool.query(
        `UPDATE job_applications
     SET status = 'INTERVIEW'
     WHERE id = $1 AND status IN ('SHORTLISTED', 'SELECTED')`,
        [input.application_id],
    );

    return result.rows[0];
}

export async function findInterviewsByApplication(applicationId: string) {
    const result = await pool.query(
        `SELECT
       ir.*,
       COUNT(ifb.id)::int AS feedback_count
     FROM interview_rounds ir
     LEFT JOIN interview_feedback ifb
       ON ifb.interview_round_id = ir.id
     WHERE ir.application_id = $1
     GROUP BY ir.id
     ORDER BY ir.scheduled_at DESC`,
        [applicationId],
    );

    return result.rows;
}

export async function submitInterviewFeedback(
    interviewId: string,
    employeeId: string,
    input: SubmitInterviewFeedbackInput,
) {
    return withTransaction(async (client) => {
        const interview = await client.query(
            `SELECT id, status
       FROM interview_rounds
       WHERE id = $1
       FOR UPDATE`,
            [interviewId],
        );

        if (!interview.rows[0]) {
            throw new Error("INTERVIEW_NOT_FOUND");
        }

        if (interview.rows[0].status !== "COMPLETED") {
            throw new Error("INTERVIEW_NOT_COMPLETED");
        }

        const employee = await client.query(
            `SELECT id
       FROM employees
       WHERE id = $1`,
            [employeeId],
        );

        if (!employee.rows[0]) {
            throw new Error("INTERVIEWER_NOT_FOUND");
        }

        const result = await client.query(
            `INSERT INTO interview_feedback (
         interview_round_id,
         interviewer_employee_id,
         technical_score,
         communication_score,
         problem_solving_score,
         overall_score,
         recommendation,
         comments
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
            [
                interviewId,
                employeeId,
                input.technical_score ?? null,
                input.communication_score ?? null,
                input.problem_solving_score ?? null,
                input.overall_score ?? null,
                input.recommendation,
                input.comments,
            ],
        );

        return result.rows[0];
    });
}

// =========================================================
// JOB OFFERS
// =========================================================

export async function createJobOffer(
    input: CreateJobOfferInput,
    userId: string,
) {
    return withTransaction(async (client) => {
        const application = await client.query(
            `SELECT id, status
       FROM job_applications
       WHERE id = $1
       FOR UPDATE`,
            [input.application_id],
        );

        if (!application.rows[0]) {
            throw new Error("APPLICATION_NOT_FOUND");
        }

        if (application.rows[0].status !== "SELECTED") {
            throw new Error("APPLICATION_NOT_SELECTED");
        }

        const result = await client.query(
            `INSERT INTO job_offers (
         application_id,
         offered_salary,
         currency,
         joining_date,
         offer_expiry_date,
         employment_type,
         created_by_user_id
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
            [
                input.application_id,
                input.offered_salary,
                input.currency,
                input.joining_date,
                input.offer_expiry_date,
                input.employment_type,
                userId,
            ],
        );

        await client.query(
            `UPDATE job_applications SET status = 'OFFERED' WHERE id = $1`,
            [input.application_id],
        );

        return result.rows[0];
    });
}

export async function updateJobOfferStatus(
    id: string,
    status: "SENT" | "ACCEPTED" | "REJECTED" | "WITHDRAWN",
) {
    return withTransaction(async (client) => {
        const offer = await client.query(
            `SELECT id, status, application_id
       FROM job_offers
       WHERE id = $1
       FOR UPDATE`,
            [id],
        );

        if (!offer.rows[0]) {
            throw new Error("OFFER_NOT_FOUND");
        }

        const currentStatus = offer.rows[0].status as string;

        const allowed: Record<string, string[]> = {
            DRAFT: ["SENT", "WITHDRAWN"],
            SENT: ["ACCEPTED", "REJECTED", "WITHDRAWN"],
        };

        if (!allowed[currentStatus]?.includes(status)) {
            throw new Error("INVALID_OFFER_STATUS_TRANSITION");
        }

        const result = await client.query(
            `UPDATE job_offers
       SET status = $2,
           responded_at = CASE
             WHEN $2 IN ('ACCEPTED', 'REJECTED') THEN clock_timestamp()
             ELSE responded_at
           END
       WHERE id = $1
       RETURNING *`,
            [id, status],
        );

        if (status === "ACCEPTED") {
            await client.query(
                `UPDATE job_applications
         SET status = 'HIRED'
         WHERE id = $1`,
                [offer.rows[0].application_id],
            );
        }

        if (status === "REJECTED" || status === "WITHDRAWN") {
            await client.query(
                `UPDATE job_applications
         SET status = 'REJECTED'
         WHERE id = $1 AND status = 'OFFERED'`,
                [offer.rows[0].application_id],
            );
        }

        return result.rows[0];
    });
}

export async function convertAcceptedOfferToEmployee(
    offerId: string,
    input: ConvertAcceptedOfferInput,
) {
    return withTransaction(async (client) => {
        const offerResult = await client.query(
            `SELECT jo.id, jo.status, jo.joining_date, jo.employment_type,
                    ja.id AS application_id, ja.employee_id,
                    c.first_name, c.last_name, c.email,
                    jp.id AS job_position_id
             FROM job_offers jo
             INNER JOIN job_applications ja ON ja.id = jo.application_id
             INNER JOIN candidates c ON c.id = ja.candidate_id
             INNER JOIN job_requisitions jr ON jr.id = ja.requisition_id
             INNER JOIN job_positions jp ON jp.id = jr.job_position_id
             WHERE jo.id = $1
             FOR UPDATE OF jo, ja`,
            [offerId],
        );

        const offer = offerResult.rows[0];
        if (!offer) throw new Error("OFFER_NOT_FOUND");
        if (offer.status !== "ACCEPTED") throw new Error("OFFER_NOT_ACCEPTED");
        if (offer.employee_id) return { employee_id: offer.employee_id };

        const employeeResult = await client.query<{ id: string; employee_code: string }>(
            `INSERT INTO employees (first_name, last_name, personal_email, phone)
             VALUES ($1, $2, $3, $4)
             RETURNING id, employee_code`,
            [offer.first_name, offer.last_name, offer.email, input.phone],
        );
        const employee = employeeResult.rows[0];
        if (!employee) throw new Error("EMPLOYEE_CREATE_FAILED");

        const employmentTypeMap: Record<string, string> = {
            FULL_TIME: "PERMANENT",
            PART_TIME: "PART_TIME",
            CONTRACT: "CONTRACTUAL",
            INTERNSHIP: "INTERN",
            TEMPORARY: "CONTRACTUAL",
        };

        await client.query(
            `INSERT INTO employee_employments
               (employee_id, job_position_id, joining_date, employment_type, employment_status)
             VALUES ($1, $2, $3, $4, 'PROBATION')`,
            [employee.id, offer.job_position_id, offer.joining_date,
                employmentTypeMap[offer.employment_type] ?? "CONTRACTUAL"],
        );

        const userResult = await client.query<{ id: string }>(
            `INSERT INTO users (employee_id, username, account_status, must_change_password)
             VALUES ($1, $2, 'PENDING', TRUE)
             RETURNING id`,
            [employee.id, employee.employee_code],
        );
        if (!userResult.rows[0]) throw new Error("USER_CREATE_FAILED");

        const roleResult = await client.query<{ id: string }>(
            `SELECT id FROM roles WHERE name = 'EMPLOYEE' LIMIT 1`,
        );
        if (!roleResult.rows[0]) throw new Error("EMPLOYEE_ROLE_NOT_FOUND");

        await client.query(
            `INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)`,
            [userResult.rows[0].id, roleResult.rows[0].id],
        );

        await client.query(
            `UPDATE job_applications SET employee_id = $2, status = 'HIRED' WHERE id = $1`,
            [offer.application_id, employee.id],
        );

        return { employee_id: employee.id, user_id: userResult.rows[0].id };
    });
}
