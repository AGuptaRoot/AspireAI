import { Request, Response } from "express";
import ResumeModel from "../models/resume.models.js";
import { GitHubAnalysis } from "../models/githubAnalysis.models.js";
import { SavedJob } from "../models/savedJob.models.js";
import { findMatchedJobs, JobProvider } from "../services/jobs.service.js";

const VALID_PROVIDERS: JobProvider[] = ["jobicy", "himalayas", "arbeitnow", "remotive"];
const VALID_STATUSES = ["saved", "applied", "interviewing", "archived"] as const;

const deduplicateSkills = (items: string[]): string[] => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const raw of items) {
        const clean = raw?.trim();
        if (!clean) continue;
        const key = clean.toLowerCase();
        if (!seen.has(key)) {
            seen.add(key);
            result.push(clean);
        }
    }
    return result;
};

export const getMatchedJobs = async (req: Request, res: Response) => {
    try {
        const user = req.user;
        if (!user?._id) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        // Gather default skills from profile, latest analyzed resume, and latest GitHub techStack
        const [latestResume, latestGitHub] = await Promise.all([
            ResumeModel.findOne({
                user: user._id,
                status: "analyzed",
            })
                .sort({ createdAt: -1 })
                .select("analysis"),
            GitHubAnalysis.findOne({ userId: user._id })
                .sort({ createdAt: -1 })
                .select("techStack")
                .lean(),
        ]);

        const profileSkills = Array.isArray(user.skills) ? user.skills : [];
        const resumeTechSkills = latestResume?.analysis?.extractedSkills?.technical || [];
        const resumeTools = latestResume?.analysis?.extractedSkills?.tools || [];
        const githubSkills = latestGitHub?.techStack
            ? Object.values(latestGitHub.techStack)
                  .flat()
                  .filter((item): item is string => typeof item === "string")
            : [];

        const accountSkills = deduplicateSkills([
            ...profileSkills,
            ...resumeTechSkills,
            ...resumeTools,
            ...githubSkills,
        ]);

        // Allow client to pass custom active skills filter or override
        const rawSkillsParam = typeof req.query.skills === "string" ? req.query.skills : "";
        const activeSkills = rawSkillsParam.trim()
            ? deduplicateSkills(rawSkillsParam.split(","))
            : accountSkills;

        const detectedRole =
            user.targetRole?.trim() ||
            user.profession?.trim() ||
            latestResume?.analysis?.targetJobRoles?.[0] ||
            "Full Stack Developer";

        const q = typeof req.query.q === "string" && req.query.q.trim() ? req.query.q.trim() : detectedRole;
        const country = typeof req.query.country === "string" ? req.query.country.trim() : "";
        const remoteOnly = req.query.remoteOnly === "true";
        const sort = req.query.sort === "latest" ? "latest" : "match";

        let providers: JobProvider[] | undefined;
        if (typeof req.query.providers === "string" && req.query.providers.trim()) {
            const parsed = req.query.providers
                .split(",")
                .map((p) => p.trim().toLowerCase() as JobProvider)
                .filter((p) => VALID_PROVIDERS.includes(p));
            if (parsed.length > 0) providers = parsed;
        }

        const result = await findMatchedJobs({
            skills: activeSkills,
            query: q,
            country,
            providers,
            remoteOnly,
            sort,
        });

        return res.status(200).json({
            success: true,
            accountSkills,
            activeSkills,
            detectedRole,
            ...result,
        });
    } catch (error: any) {
        console.error("getMatchedJobs error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch skill-matched jobs",
        });
    }
};

export const getSavedJobs = async (req: Request, res: Response) => {
    try {
        const userId = req.user?._id;
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const savedJobs = await SavedJob.find({ user: userId }).sort({ createdAt: -1 });
        return res.status(200).json({ success: true, savedJobs });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to load saved jobs",
        });
    }
};

export const saveJob = async (req: Request, res: Response) => {
    try {
        const userId = req.user?._id;
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const job = req.body;
        const externalId = job?.externalId || job?.id;
        if (!externalId || !job?.title || !job?.url || !VALID_PROVIDERS.includes(job?.provider)) {
            return res.status(400).json({
                success: false,
                message: "Valid job id, provider, title, and url are required",
            });
        }

        const savedJob = await SavedJob.findOneAndUpdate(
            { user: userId, externalId },
            {
                $set: {
                    provider: job.provider,
                    title: job.title,
                    company: job.company || "Unknown Company",
                    companyLogo: job.companyLogo || "",
                    location: job.location || "Remote",
                    remote: Boolean(job.remote ?? true),
                    jobType: job.jobType || "Full-time",
                    salary: job.salary || "",
                    tags: Array.isArray(job.tags) ? job.tags : [],
                    description: job.description || "",
                    url: job.url,
                    publishedAt: job.publishedAt || "",
                    matchScore: job.matchScore || 0,
                    matchedSkills: Array.isArray(job.matchedSkills) ? job.matchedSkills : [],
                    missingSkills: Array.isArray(job.missingSkills) ? job.missingSkills : [],
                },
                $setOnInsert: { status: "saved" },
            },
            { upsert: true, new: true }
        );

        return res.status(201).json({ success: true, savedJob });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to save job",
        });
    }
};

export const updateSavedJobStatus = async (req: Request, res: Response) => {
    try {
        const userId = req.user?._id;
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const { status } = req.body;
        if (!VALID_STATUSES.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Status must be one of: ${VALID_STATUSES.join(", ")}`,
            });
        }

        const savedJob = await SavedJob.findOneAndUpdate(
            { _id: req.params.id, user: userId },
            { status },
            { new: true }
        );

        if (!savedJob) {
            return res.status(404).json({ success: false, message: "Saved job not found" });
        }

        return res.status(200).json({ success: true, savedJob });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to update saved job status",
        });
    }
};

export const deleteSavedJob = async (req: Request, res: Response) => {
    try {
        const userId = req.user?._id;
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        // Delete by Mongo _id or externalId for convenience
        const rawId = String(req.params.id || "");
        const deleted = await SavedJob.findOneAndDelete({
            user: userId,
            $or: [{ _id: rawId.match(/^[0-9a-fA-F]{24}$/) ? rawId : null }, { externalId: rawId }],
        });

        if (!deleted) {
            return res.status(404).json({ success: false, message: "Saved job not found" });
        }

        return res.status(200).json({ success: true, message: "Job removed from saved list" });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to remove saved job",
        });
    }
};
