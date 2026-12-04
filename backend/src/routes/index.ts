import { Router } from "express";
import employeeRoutes from "./employee.routes.js";

const router = Router();

router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "PeopleSphere API is running",
    timestamp: new Date().toISOString(),
  });
});

router.use("/employees", employeeRoutes);

export default router;