import { Router } from "express";
import employeeRoutes from "./employee.routes.js";
import departmentRoutes from "./department.routes.js";
import designationRoutes from "./designation.routes.js";
import authRoutes from "../modules/auth/auth.routes.js";
import jobPositionRoutes from "./job-position.routes.js";
import userRoutes from "./user.routes.js";
import roleRoutes from "./role.routes.js";
import permissionRoutes from "./permission.routes.js";
import attendanceRoutes from "./attendance.routes.js";
import leaveRoutes from "./leave.routes.js";
import payrollRoutes from "./payroll.routes.js";
import recruitmentRoutes from "./recruitment.routes.js";
import performanceRoutes from "./performance.routes.js";
import holidayRoutes from "./holiday.routes.js";
import notificationRoutes from "./notification.routes.js";
import dashboardRoutes from "./dashboard.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/employees", employeeRoutes);
router.use("/departments", departmentRoutes);
router.use("/designations", designationRoutes);
router.use("/job-positions", jobPositionRoutes);
router.use("/users", userRoutes);
router.use("/roles", roleRoutes);
router.use("/permissions", permissionRoutes);
router.use("/attendance", attendanceRoutes);
router.use("/leave", leaveRoutes);
router.use("/payroll", payrollRoutes);
router.use("/recruitment", recruitmentRoutes);
router.use("/performance", performanceRoutes);
router.use("/holidays", holidayRoutes);
router.use("/notifications", notificationRoutes);
router.use("/dashboard", dashboardRoutes);

export default router;