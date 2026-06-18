import { Router } from "express";
import { B2BService } from "../services/b2bService.js";

const router = Router();
const b2bService = new B2BService();

// Middleware to mock companyId for now (should come from auth/admin session)
const getCompanyId = (req: any) => req.headers["x-company-id"] || "comp-1";

router.get("/summary", async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const summary = await b2bService.getStats(companyId);
    res.json(summary);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/employees", async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const employees = await b2bService.getEmployees(companyId);
    res.json(employees);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/duty-of-care", async (req, res) => {
  try {
    const companyId = getCompanyId(req);
    const doc = await b2bService.getDutyOfCare(companyId);
    res.json(doc);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
