import mongoose, { Document, Schema } from "mongoose";

export interface IGitHubRepoSummary {
    name: string;
    description: string;
    language: string;
    stars: number;
    forks: number;
    updatedAt: string;
    repoUrl: string;
    isFork: boolean;
    detectedFiles: string[];
}

export interface IGitHubTechStack {
    frontend: string[];
    backend: string[];
    database: string[];
    language: string[];
    styling: string[];
    tools: string[];
}

export interface IGitHubQualityAnalysis {
    score: number;
    hasDocs: boolean;
    hasTypeScript: boolean;
    hasLinting: boolean;
    hasDocker: boolean;
    strengths: string[];
    gaps: string[];
}

export interface IGitHubAnalysis extends Document {
    userId: mongoose.Types.ObjectId;
    githubUsername: string;
    profile: {
        name: string;
        bio: string;
        profileUrl: string;
        publicRepos: number;
        followers: number;
        following: number;
        company: string;
        location: string;
    };
    analyzedRepos: IGitHubRepoSummary[];
    techStack: IGitHubTechStack;
    qualityAnalysis: IGitHubQualityAnalysis;
    aiSummary: string;
    createdAt: Date;
    updatedAt: Date;
}

const githubAnalysisSchema = new Schema<IGitHubAnalysis>(
    {
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
        githubUsername: { type: String, required: true, index: true },
        profile: {
            name: { type: String, default: "" },
            bio: { type: String, default: "" },
            profileUrl: { type: String, default: "" },
            publicRepos: { type: Number, default: 0 },
            followers: { type: Number, default: 0 },
            following: { type: Number, default: 0 },
            company: { type: String, default: "" },
            location: { type: String, default: "" },
        },
        analyzedRepos: [
            {
                name: { type: String, required: true },
                description: { type: String, default: "" },
                language: { type: String, default: "Unknown" },
                stars: { type: Number, default: 0 },
                forks: { type: Number, default: 0 },
                updatedAt: { type: String, default: "" },
                repoUrl: { type: String, default: "" },
                isFork: { type: Boolean, default: false },
                detectedFiles: [{ type: String }],
            },
        ],
        techStack: {
            frontend: [{ type: String }],
            backend: [{ type: String }],
            database: [{ type: String }],
            language: [{ type: String }],
            styling: [{ type: String }],
            tools: [{ type: String }],
        },
        qualityAnalysis: {
            score: { type: Number, default: 0 },
            hasDocs: { type: Boolean, default: false },
            hasTypeScript: { type: Boolean, default: false },
            hasLinting: { type: Boolean, default: false },
            hasDocker: { type: Boolean, default: false },
            strengths: [{ type: String }],
            gaps: [{ type: String }],
        },
        aiSummary: { type: String, default: "" },
    },
    { timestamps: true }
);

export const GitHubAnalysis = mongoose.model<IGitHubAnalysis>("GitHubAnalysis", githubAnalysisSchema);
