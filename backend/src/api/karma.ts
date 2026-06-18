import { Router } from "express";
import { KarmaService } from "../services/karmaService.js";

const router = Router();
const karmaService = new KarmaService();

// Middleware to mock userId for now (should come from auth)
const getUserId = (req: any) => req.headers["x-user-id"] || "user-1";

router.get("/balance", async (req, res) => {
  try {
    const userId = getUserId(req);
    const balance = await karmaService.getBalance(userId);
    res.json(balance);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/history", async (req, res) => {
  try {
    const userId = getUserId(req);
    const { limit, offset } = req.query;
    const history = await karmaService.getHistory(
      userId, 
      limit ? parseInt(limit as string) : 20, 
      offset ? parseInt(offset as string) : 0
    );
    res.json(history);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/activity", async (req, res) => {
  try {
    const { userId, activityType, metadata } = req.body;
    if (!userId || !activityType) {
      return res.status(400).json({ error: "userId and activityType are required" });
    }
    await karmaService.recordActivity(userId, activityType, metadata);
    res.json({ status: "recorded" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/available-perks", async (req, res) => {
  try {
    const userId = getUserId(req);
    const perks = await karmaService.getAvailablePerks(userId);
    res.json(perks);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/redeem", async (req, res) => {
  try {
    const userId = getUserId(req);
    const { perkId } = req.body;
    if (!perkId) {
      return res.status(400).json({ error: "perkId is required" });
    }
    const result = await karmaService.redeemPerk(userId, perkId);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
