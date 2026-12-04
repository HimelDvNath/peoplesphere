import { Router } from "express";
import employeeRoutes from "./employee.routes.js";
import departmentRoutes from "./department.routes.js";

const router = Router();

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "PeopleSphere API is running",
    timestamp: new Date().toISOString(),
  });
});

router.use("/employees", employeeRoutes);
router.use("/departments", departmentRoutes);

export default router;