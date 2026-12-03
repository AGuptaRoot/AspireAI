import { Request, Response } from "express";
import { GitHubAnalysis } from "../models/githubAnalysis.models.js";
import { fetchGitHubDataForAnalysis } from "../services/github.service.js";
import { analyzeGitHubProfileWithAi } from "../services/ai.service.js";

export const analyzeGitHubProfile = async (req: Request, res: Response) => {
    try {
        const userId = req.user?._id;
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const { username, repoLimit } = req.body;
        if (!username || typeof username !== "string" || !username.trim()) {
            return res.status(400).json({ success: false, message: "GitHub username is required" });
        }

        const cleanUsername = username.trim();
        const limit = typeof repoLimit === "number" && repoLimit >= 1 && repoLimit <= 5 ? repoLimit : 5;

        const githubData = await fetchGitHubDataForAnalysis(cleanUsername, limit);
        const aiResult = await analyzeGitHubProfileWithAi(githubData);

        const saved = await GitHubAnalysis.create({
            userId,
            githubUsername: githubData.profile.username,
            profile: {
                name: githubData.profile.name,
                bio: githubData.profile.bio,
                profileUrl: githubData.profile.profileUrl,
                publicRepos: githubData.profile.publicRepos,
                followers: githubData.profile.followers,
                following: githubData.profile.following,
                company: githubData.profile.company,
                location: githubData.profile.location,
            },
            analyzedRepos: githubData.repos.map((r) => ({
                name: r.name,
                description: r.description,
                language: r.language,
                stars: r.stars,
                forks: r.forks,
                updatedAt: r.updatedAt,
                repoUrl: r.repoUrl,
                isFork: r.isFork,
                detectedFiles: r.files.map((f) => f.filePath),
            })),
            techStack: aiResult.techStack,
            qualityAnalysis: aiResult.qualityAnalysis,
            aiSummary: aiResult.aiSummary,
        });

        return res.status(201).json({ success: true, data: saved });
    } catch (error: any) {
        console.error("GitHub analysis error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to analyze GitHub profile",
        });
    }
};

export const getGitHubAnalysisHistory = async (req: Request, res: Response) => {
    try {
        const userId = req.user?._id;
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const history = await GitHubAnalysis.find({ userId })
            .sort({ createdAt: -1 })
            .limit(20);

        return res.status(200).json({ success: true, data: history });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch GitHub analysis history",
        });
    }
};

export const getGitHubAnalysisById = async (req: Request, res: Response) => {
    try {
        const userId = req.user?._id;
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const analysis = await GitHubAnalysis.findOne({ _id: req.params.id, userId });
        if (!analysis) {
            return res.status(404).json({ success: false, message: "GitHub analysis not found" });
        }

        return res.status(200).json({ success: true, data: analysis });
    } catch (error: any) {
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch GitHub analysis",
        });
    }
};
