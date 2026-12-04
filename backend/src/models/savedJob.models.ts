import mongoose, { Document, Schema } from "mongoose";

export type SavedJobStatus = "saved" | "applied" | "interviewing" | "archived";

export interface ISavedJob extends Document {
    _id: mongoose.Types.ObjectId;
    user: mongoose.Types.ObjectId;
    externalId: string;
    provider: "jobicy" | "himalayas" | "arbeitnow" | "remotive";
    title: string;
    company: string;
    companyLogo?: string;
    location: string;
    remote: boolean;
    jobType: string;
    salary?: string;
    tags: string[];
    description: string;
    url: string;
    publishedAt: string;
    matchScore?: number;
    matchedSkills?: string[];
    missingSkills?: string[];
    status: SavedJobStatus;
    createdAt: Date;
    updatedAt: Date;
}

const SavedJobSchema = new Schema<ISavedJob>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "user",
            required: true,
            index: true,
        },
        externalId: {
            type: String,
            required: true,
            trim: true,
        },
        provider: {
            type: String,
            enum: ["jobicy", "himalayas", "arbeitnow", "remotive"],
            required: true,
        },
        title: { type: String, required: true, trim: true },
        company: { type: String, required: true, trim: true },
        companyLogo: { type: String, default: "" },
        location: { type: String, default: "Remote" },
        remote: { type: Boolean, default: true },
        jobType: { type: String, default: "Full-time" },
        salary: { type: String, default: "" },
        tags: { type: [String], default: [] },
        description: { type: String, default: "" },
        url: { type: String, required: true },
        publishedAt: { type: String, default: "" },
        matchScore: { type: Number, default: 0 },
        matchedSkills: { type: [String], default: [] },
        missingSkills: { type: [String], default: [] },
        status: {
            type: String,
            enum: ["saved", "applied", "interviewing", "archived"],
            default: "saved",
        },
    },
    { timestamps: true }
);

SavedJobSchema.index({ user: 1, externalId: 1 }, { unique: true });

export const SavedJob = mongoose.model<ISavedJob>("savedJob", SavedJobSchema);
