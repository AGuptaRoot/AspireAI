import { Router } from "express";
import {
    analyzeGitHubProfile,
    getGitHubAnalysisHistory,
    getGitHubAnalysisById,
} from "../controllers/github.controllers.js";
import { authenticateUser } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(authenticateUser);

router.post("/analyze", analyzeGitHubProfile);
router.get("/history", getGitHubAnalysisHistory);
router.get("/:id", getGitHubAnalysisById);

export default router;
