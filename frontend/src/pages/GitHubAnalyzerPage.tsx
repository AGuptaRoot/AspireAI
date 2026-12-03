import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import { api } from "../services/api";
import {
    GitBranch,
    Search,
    Loader2,
    Star,
    GitFork,
    ExternalLink,
    CheckCircle2,
    AlertCircle,
    Sparkles,
    History,
    Code2,
    Layers,
    Database,
    Wrench,
    Palette,
    Terminal,
    Building2,
    MapPin,
    Users,
    BookOpen,
} from "lucide-react";

interface GitHubAnalysisData {
    _id: string;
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
    analyzedRepos: Array<{
        name: string;
        description: string;
        language: string;
        stars: number;
        forks: number;
        updatedAt: string;
        repoUrl: string;
        isFork: boolean;
        detectedFiles: string[];
    }>;
    techStack: {
        frontend: string[];
        backend: string[];
        database: string[];
        language: string[];
        styling: string[];
        tools: string[];
    };
    qualityAnalysis: {
        score: number;
        hasDocs: boolean;
        hasTypeScript: boolean;
        hasLinting: boolean;
        hasDocker: boolean;
        strengths: string[];
        gaps: string[];
    };
    aiSummary: string;
    createdAt: string;
}

const GitHubAnalyzerPage: React.FC = () => {
    const [username, setUsername] = useState("");
    const [repoLimit, setRepoLimit] = useState<3 | 5>(5);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeAnalysis, setActiveAnalysis] = useState<GitHubAnalysisData | null>(null);
    const [history, setHistory] = useState<GitHubAnalysisData[]>([]);

    useEffect(() => {
        fetchHistory();
    }, []);

    const fetchHistory = async () => {
        try {
            const res = await api.github.getHistory();
            if (res.success && Array.isArray(res.data)) {
                setHistory(res.data);
                if (!activeAnalysis && res.data.length > 0) {
                    setActiveAnalysis(res.data[0]);
                }
            }
        } catch {
            // Silent fail on initial history load
        }
    };

    const handleAnalyze = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!username.trim() || isLoading) return;

        setIsLoading(true);
        setError(null);
        try {
            const res = await api.github.analyze({
                username: username.trim(),
                repoLimit,
            });
            if (res.success && res.data) {
                setActiveAnalysis(res.data);
                setHistory((prev) => [res.data, ...prev.filter((item) => item._id !== res.data._id)]);
                setUsername("");
            } else {
                setError(res.message || "Failed to analyze GitHub profile.");
            }
        } catch (err: any) {
            setError(err.message || "Failed to analyze GitHub profile.");
        } finally {
            setIsLoading(false);
        }
    };

    const techCategories = activeAnalysis
        ? [
              { label: "Frontend", items: activeAnalysis.techStack?.frontend || [], icon: Layers, color: "text-sky-400 bg-sky-500/10 border-sky-500/25" },
              { label: "Backend", items: activeAnalysis.techStack?.backend || [], icon: Terminal, color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/25" },
              { label: "Database", items: activeAnalysis.techStack?.database || [], icon: Database, color: "text-amber-400 bg-amber-500/10 border-amber-500/25" },
              { label: "Languages", items: activeAnalysis.techStack?.language || [], icon: Code2, color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/25" },
              { label: "Styling", items: activeAnalysis.techStack?.styling || [], icon: Palette, color: "text-pink-400 bg-pink-500/10 border-pink-500/25" },
              { label: "Tools", items: activeAnalysis.techStack?.tools || [], icon: Wrench, color: "text-purple-400 bg-purple-500/10 border-purple-500/25" },
          ]
        : [];

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100">
            <Navbar />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
                {/* Header & Search Form */}
                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 shadow-xl">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
                        <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center shadow-lg">
                                <GitBranch className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-2xl font-bold text-white">GitHub Profile Analyzer</h1>
                                <p className="text-xs sm:text-sm text-slate-400">
                                    Analyze recent repositories, tech stack, and code quality with Groq AI
                                </p>
                            </div>
                        </div>
                    </div>

                    <form onSubmit={handleAnalyze} className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Enter GitHub username (e.g. torvalds, AGuptaRoot)"
                                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                            />
                        </div>

                        <select
                            value={repoLimit}
                            onChange={(e) => setRepoLimit(Number(e.target.value) as 3 | 5)}
                            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                        >
                            <option value={3}>Latest 3 Repos (Faster)</option>
                            <option value={5}>Latest 5 Repos (Deeper)</option>
                        </select>

                        <button
                            type="submit"
                            disabled={isLoading || !username.trim()}
                            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold text-white flex items-center justify-center gap-2 transition-all cursor-pointer"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Analyzing...
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-4 h-4" />
                                    Analyze Profile
                                </>
                            )}
                        </button>
                    </form>

                    {error && (
                        <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs sm:text-sm flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {/* History Sidebar */}
                    <aside className="lg:col-span-1 bg-slate-900/60 border border-slate-800 rounded-2xl p-4 h-fit">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-200 mb-3 pb-2 border-b border-slate-800">
                            <History className="w-4 h-4 text-indigo-400" />
                            <span>Recent Analyses</span>
                        </div>
                        {history.length === 0 ? (
                            <p className="text-xs text-slate-500 py-4 text-center">No GitHub analyses yet.</p>
                        ) : (
                            <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                                {history.map((item) => (
                                    <button
                                        key={item._id}
                                        onClick={() => setActiveAnalysis(item)}
                                        className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                                            activeAnalysis?._id === item._id
                                                ? "bg-indigo-600/15 border-indigo-500/50 text-white"
                                                : "bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700"
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-semibold truncate">@{item.githubUsername}</span>
                                            <span className="text-xs font-bold text-emerald-400">
                                                {item.qualityAnalysis?.score ?? 0}/100
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-slate-400 mt-1">
                                            {item.analyzedRepos?.length || 0} repos • {new Date(item.createdAt).toLocaleDateString()}
                                        </p>
                                    </button>
                                ))}
                            </div>
                        )}
                    </aside>

                    {/* Main Analysis View */}
                    <section className="lg:col-span-3 space-y-6">
                        {!activeAnalysis ? (
                            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-12 text-center">
                                <GitBranch className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                                <h2 className="text-lg font-semibold text-slate-200">Analyze a GitHub Developer Profile</h2>
                                <p className="text-sm text-slate-400 mt-1">
                                    Enter any public GitHub username above to inspect their tech stack, documentation quality, and AI summary.
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Profile + Quality Score */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="md:col-span-2 bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <h2 className="text-lg font-bold text-white">
                                                    {activeAnalysis.profile.name || activeAnalysis.githubUsername}
                                                </h2>
                                                <p className="text-xs text-indigo-400">@{activeAnalysis.githubUsername}</p>
                                            </div>
                                            {activeAnalysis.profile.profileUrl && (
                                                <a
                                                    href={activeAnalysis.profile.profileUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5"
                                                >
                                                    <span>View Profile</span>
                                                    <ExternalLink className="w-3.5 h-3.5" />
                                                </a>
                                            )}
                                        </div>

                                        {activeAnalysis.profile.bio && (
                                            <p className="text-sm text-slate-300 mt-3">{activeAnalysis.profile.bio}</p>
                                        )}

                                        <div className="flex flex-wrap gap-4 mt-4 text-xs text-slate-400">
                                            <span className="flex items-center gap-1">
                                                <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                                                {activeAnalysis.profile.publicRepos} repos
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Users className="w-3.5 h-3.5 text-emerald-400" />
                                                {activeAnalysis.profile.followers} followers • {activeAnalysis.profile.following} following
                                            </span>
                                            {activeAnalysis.profile.company && (
                                                <span className="flex items-center gap-1">
                                                    <Building2 className="w-3.5 h-3.5 text-amber-400" />
                                                    {activeAnalysis.profile.company}
                                                </span>
                                            )}
                                            {activeAnalysis.profile.location && (
                                                <span className="flex items-center gap-1">
                                                    <MapPin className="w-3.5 h-3.5 text-rose-400" />
                                                    {activeAnalysis.profile.location}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                                        <div>
                                            <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                                                Engineering Quality
                                            </span>
                                            <div className="text-3xl font-extrabold text-emerald-400 mt-1">
                                                {activeAnalysis.qualityAnalysis?.score ?? 0}
                                                <span className="text-base text-slate-500 font-normal"> / 100</span>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
                                            {[
                                                { label: "Docs", ok: activeAnalysis.qualityAnalysis?.hasDocs },
                                                { label: "TypeScript", ok: activeAnalysis.qualityAnalysis?.hasTypeScript },
                                                { label: "Linting", ok: activeAnalysis.qualityAnalysis?.hasLinting },
                                                { label: "Docker", ok: activeAnalysis.qualityAnalysis?.hasDocker },
                                            ].map((badge) => (
                                                <div
                                                    key={badge.label}
                                                    className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 ${
                                                        badge.ok
                                                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                                                            : "bg-slate-950 border-slate-800 text-slate-500"
                                                    }`}
                                                >
                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                    <span>{badge.label}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* AI Summary */}
                                {activeAnalysis.aiSummary && (
                                    <div className="bg-slate-900/70 border border-indigo-500/30 rounded-2xl p-5">
                                        <div className="flex items-center gap-2 text-sm font-semibold text-indigo-300 mb-2">
                                            <Sparkles className="w-4 h-4" />
                                            <span>AI Developer Summary</span>
                                        </div>
                                        <p className="text-sm text-slate-200 leading-relaxed">{activeAnalysis.aiSummary}</p>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-800">
                                            <div>
                                                <h4 className="text-xs font-semibold uppercase text-emerald-400 mb-2">Strengths</h4>
                                                <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                                                    {(activeAnalysis.qualityAnalysis?.strengths || []).map((s, i) => (
                                                        <li key={i}>{s}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-semibold uppercase text-amber-400 mb-2">Gaps & Improvements</h4>
                                                <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                                                    {(activeAnalysis.qualityAnalysis?.gaps || []).map((g, i) => (
                                                        <li key={i}>{g}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Tech Stack */}
                                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
                                    <h3 className="text-sm font-semibold text-white mb-4">Detected Technology Stack</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {techCategories.map((cat) => {
                                            const Icon = cat.icon;
                                            return (
                                                <div key={cat.label} className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5">
                                                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 mb-2.5">
                                                        <Icon className="w-3.5 h-3.5 text-indigo-400" />
                                                        <span>{cat.label}</span>
                                                    </div>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {cat.items.length > 0 ? (
                                                            cat.items.map((tech, idx) => (
                                                                <span
                                                                    key={idx}
                                                                    className={`text-[11px] px-2 py-0.5 rounded-md border ${cat.color}`}
                                                                >
                                                                    {tech}
                                                                </span>
                                                            ))
                                                        ) : (
                                                            <span className="text-[11px] text-slate-600">None detected</span>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Analyzed Repositories */}
                                <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
                                    <h3 className="text-sm font-semibold text-white mb-4">
                                        Analyzed Repositories ({activeAnalysis.analyzedRepos.length})
                                    </h3>
                                    <div className="space-y-3">
                                        {activeAnalysis.analyzedRepos.map((repo, idx) => (
                                            <div
                                                key={idx}
                                                className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                            >
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2">
                                                        <a
                                                            href={repo.repoUrl}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-sm font-semibold text-indigo-400 hover:underline flex items-center gap-1"
                                                        >
                                                            {repo.name}
                                                            <ExternalLink className="w-3 h-3" />
                                                        </a>
                                                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                                                            {repo.language}
                                                        </span>
                                                    </div>
                                                    {repo.description && (
                                                        <p className="text-xs text-slate-400">{repo.description}</p>
                                                    )}
                                                    {repo.detectedFiles?.length > 0 && (
                                                        <div className="flex flex-wrap gap-1 pt-1">
                                                            {repo.detectedFiles.map((file, fIdx) => (
                                                                <span
                                                                    key={fIdx}
                                                                    className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-400"
                                                                >
                                                                    {file}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-3 text-xs text-slate-400 shrink-0">
                                                    <span className="flex items-center gap-1">
                                                        <Star className="w-3.5 h-3.5 text-amber-400" />
                                                        {repo.stars}
                                                    </span>
                                                    <span className="flex items-center gap-1">
                                                        <GitFork className="w-3.5 h-3.5 text-slate-400" />
                                                        {repo.forks}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </>
                        )}
                    </section>
                </div>
            </main>
        </div>
    );
};

export default GitHubAnalyzerPage;
