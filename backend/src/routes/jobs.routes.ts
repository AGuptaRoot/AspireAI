import { Router } from "express";
import {
    getMatchedJobs,
    getSavedJobs,
    saveJob,
    updateSavedJobStatus,
    deleteSavedJob,
} from "../controllers/jobs.controllers.js";
import { authenticateUser } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(authenticateUser);

router.get("/match", getMatchedJobs);
router.get("/saved", getSavedJobs);
router.post("/save", saveJob);
router.patch("/saved/:id", updateSavedJobStatus);
router.delete("/saved/:id", deleteSavedJob);

export default router;
