import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useAppStore } from "../store/useAppStore";
import { JobProvider, NormalizedJob, SavedJob, SavedJobStatus } from "../types";
import {
    Briefcase,
    Search,
    MapPin,
    Globe,
    Sparkles,
    Bookmark,
    BookmarkCheck,
    ExternalLink,
    BrainCircuit,
    FileText,
    Loader2,
    Plus,
    X,
    RotateCcw,
    CheckCircle2,
    AlertTriangle,
    Clock,
    DollarSign,
    Building2,
    SlidersHorizontal,
    Trash2,
} from "lucide-react";

const ALL_PROVIDERS: { id: JobProvider; label: string; color: string }[] = [
    { id: "remotive", label: "Remotive", color: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30" },
    { id: "himalayas", label: "Himalayas", color: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30" },
    { id: "jobicy", label: "Jobicy", color: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
    { id: "arbeitnow", label: "Arbeitnow", color: "bg-purple-500/15 text-purple-300 border-purple-500/30" },
];

const COUNTRY_OPTIONS = [
    { code: "", label: "Worldwide / All" },
    { code: "IN", label: "India (IN)" },
    { code: "US", label: "United States (US)" },
    { code: "GB", label: "United Kingdom (GB)" },
    { code: "DE", label: "Germany (DE)" },
    { code: "CA", label: "Canada (CA)" },
];

const PROVIDER_BADGE: Record<JobProvider, string> = {
    remotive: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    himalayas: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    jobicy: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    arbeitnow: "bg-purple-500/15 text-purple-300 border-purple-500/30",
};

const getScoreBadgeClass = (score = 0) => {
    if (score >= 70) return "bg-emerald-500/15 text-emerald-300 border-emerald-500/35";
    if (score >= 45) return "bg-indigo-500/15 text-indigo-300 border-indigo-500/35";
    if (score > 0) return "bg-amber-500/15 text-amber-300 border-amber-500/35";
    return "bg-slate-800 text-slate-400 border-slate-700";
};

const formatRelativeDate = (iso: string) => {
    const diffMs = Date.now() - new Date(iso).getTime();
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    return new Date(iso).toLocaleDateString();
};

const JobsPage: React.FC = () => {
    const navigate = useNavigate();
    const {
        user,
        matchedJobs,
        savedJobs,
        jobAccountSkills,
        jobProvidersStatus,
        jobTotal,
        isFetchingJobs,
        jobsError,
        fetchMatchedJobs,
        fetchSavedJobs,
        toggleSaveJob,
        updateSavedJobStatus,
        removeSavedJob,
    } = useAppStore();

    const defaultRole = user?.targetRole || user?.profession || "Full Stack Developer";
    const [activeView, setActiveView] = useState<"discover" | "saved">("discover");
    const [query, setQuery] = useState(defaultRole);
    const [country, setCountry] = useState("");
    const [sort, setSort] = useState<"match" | "latest">("match");
    const [remoteOnly, setRemoteOnly] = useState(false);
    const [selectedProviders, setSelectedProviders] = useState<JobProvider[]>(
        ALL_PROVIDERS.map((p) => p.id)
    );
    const [skills, setSkills] = useState<string[]>([]);
    const [skillsInitialized, setSkillsInitialized] = useState(false);
    const [newSkill, setNewSkill] = useState("");
    const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

    // Initial load
    useEffect(() => {
        fetchMatchedJobs({ q: defaultRole, sort: "match", limit: 30 });
        fetchSavedJobs();
    }, [fetchMatchedJobs, fetchSavedJobs, defaultRole]);

    // Populate editable skills chips from backend response once
    useEffect(() => {
        if (!skillsInitialized && jobAccountSkills.length > 0) {
            setSkills(jobAccountSkills);
            setSkillsInitialized(true);
        }
    }, [jobAccountSkills, skillsInitialized]);

    const runSearch = (overrideSkills?: string[], overrideProviders?: JobProvider[]) => {
        const activeSkillsList = overrideSkills ?? skills;
        const activeProvidersList = overrideProviders ?? selectedProviders;
        fetchMatchedJobs({
            q: query.trim() || defaultRole,
            skills: activeSkillsList.length > 0 ? activeSkillsList : undefined,
            country: country || undefined,
            providers: activeProvidersList.length > 0 ? activeProvidersList : undefined,
            remoteOnly,
            sort,
            limit: 30,
        });
    };

    const handleSubmitSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setActiveView("discover");
        runSearch();
    };

    const handleToggleProvider = (id: JobProvider) => {
        const next = selectedProviders.includes(id)
            ? selectedProviders.filter((p) => p !== id)
            : [...selectedProviders, id];
        if (next.length === 0) return; // keep at least 1 provider active
        setSelectedProviders(next);
        runSearch(undefined, next);
    };

    const handleAddSkill = () => {
        const clean = newSkill.trim();
        if (!clean) return;
        if (skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
            setNewSkill("");
            return;
        }
        const next = [...skills, clean];
        setSkills(next);
        setNewSkill("");
        runSearch(next);
    };

    const handleRemoveSkill = (skill: string) => {
        const next = skills.filter((s) => s !== skill);
        setSkills(next);
        runSearch(next);
    };

    const handleResetSkills = () => {
        setSkills(jobAccountSkills);
        setQuery(defaultRole);
        setCountry("");
        setRemoteOnly(false);
        setSort("match");
        const all = ALL_PROVIDERS.map((p) => p.id);
        setSelectedProviders(all);
        fetchMatchedJobs({ q: defaultRole, skills: jobAccountSkills, sort: "match", limit: 30 });
    };

    const displayedJobs: NormalizedJob[] = useMemo(() => {
        if (activeView === "saved") {
            return savedJobs.map((s: SavedJob) => ({
                id: s.externalId,
                provider: s.provider,
                title: s.title,
                company: s.company,
                companyLogo: s.companyLogo,
                location: s.location,
                remote: s.remote,
                jobType: s.jobType,
                salary: s.salary,
                tags: s.tags,
                description: s.description,
                url: s.url,
                publishedAt: s.publishedAt,
                matchScore: s.matchScore,
                matchedSkills: s.matchedSkills,
                missingSkills: s.missingSkills,
            }));
        }
        return matchedJobs;
    }, [activeView, matchedJobs, savedJobs]);

    const selectedJob = useMemo(() => {
        if (displayedJobs.length === 0) return null;
        return displayedJobs.find((j) => j.id === selectedJobId) || displayedJobs[0];
    }, [displayedJobs, selectedJobId]);

    const savedRecordForSelected = useMemo(() => {
        if (!selectedJob) return undefined;
        return savedJobs.find((s) => s.externalId === selectedJob.id);
    }, [savedJobs, selectedJob]);

    return (
        <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
            <Navbar />

            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
                {/* Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
                    <div>
                        <div className="flex items-center gap-2.5 mb-1.5">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                                <Briefcase className="w-5 h-5 text-white" />
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-black text-white">
                                Skill-Matched <span className="text-cyan-400">Jobs</span>
                            </h1>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
                                4 Live APIs
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-400">
                            Aggregating top matches (4 per source) from Remotive, Himalayas, Jobicy &amp; Arbeitnow ranked by your Profile, ATS Resume &amp; GitHub tech stack.
                        </p>
                    </div>

                    {/* View Switcher */}
                    <div className="flex items-center gap-2 bg-slate-900/90 p-1.5 rounded-2xl border border-slate-800 self-start">
                        <button
                            onClick={() => setActiveView("discover")}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                activeView === "discover"
                                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25"
                                    : "text-slate-400 hover:text-white"
                            }`}
                        >
                            <Search className="w-3.5 h-3.5" />
                            <span>Discover ({jobTotal})</span>
                        </button>
                        <button
                            onClick={() => setActiveView("saved")}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                activeView === "saved"
                                    ? "bg-cyan-600 text-white shadow-md shadow-cyan-600/25"
                                    : "text-slate-400 hover:text-white"
                            }`}
                        >
                            <BookmarkCheck className="w-3.5 h-3.5" />
                            <span>Saved ({savedJobs.length})</span>
                        </button>
                    </div>
                </div>

                {/* Search & Skill Filter Panel */}
                {activeView === "discover" && (
                    <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/70 border border-slate-800/90 shadow-xl space-y-4">
                        <form onSubmit={handleSubmitSearch} className="grid grid-cols-1 md:grid-cols-12 gap-3">
                            {/* Role / Keyword Input */}
                            <div className="md:col-span-5 relative">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Role or keyword (e.g. Full Stack, React, Backend)"
                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                                />
                            </div>

                            {/* Country Selector (Himalayas country query) */}
                            <div className="md:col-span-3 relative">
                                <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <select
                                    value={country}
                                    onChange={(e) => {
                                        setCountry(e.target.value);
                                    }}
                                    className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 text-sm text-white focus:outline-none cursor-pointer"
                                >
                                    {COUNTRY_OPTIONS.map((c) => (
                                        <option key={c.code} value={c.code}>
                                            {c.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Sort Selector */}
                            <div className="md:col-span-2 relative">
                                <SlidersHorizontal className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <select
                                    value={sort}
                                    onChange={(e) => setSort(e.target.value as "match" | "latest")}
                                    className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 text-sm text-white focus:outline-none cursor-pointer"
                                >
                                    <option value="match">Best Match</option>
                                    <option value="latest">Newest First</option>
                                </select>
                            </div>

                            {/* Submit Search Button */}
                            <div className="md:col-span-2 flex gap-2">
                                <button
                                    type="submit"
                                    disabled={isFetchingJobs}
                                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white text-sm font-bold shadow-md shadow-indigo-600/20 transition-all cursor-pointer disabled:opacity-50"
                                >
                                    {isFetchingJobs ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Search className="w-4 h-4" />
                                    )}
                                    <span>Find Jobs</span>
                                </button>
                            </div>
                        </form>

                        {/* Active Skills Bar */}
                        <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                                    <span>Matching Against Your Skills ({skills.length})</span>
                                    {skills.length === 0 && (
                                        <Link to="/profile" className="text-cyan-400 hover:underline font-medium">
                                            + Add skills in Profile
                                        </Link>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={handleResetSkills}
                                    className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-white cursor-pointer"
                                >
                                    <RotateCcw className="w-3 h-3" />
                                    Reset to Account Defaults
                                </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                {skills.map((skill) => (
                                    <span
                                        key={skill}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-500/15 text-indigo-200 border border-indigo-500/25"
                                    >
                                        {skill}
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveSkill(skill)}
                                            className="text-slate-400 hover:text-rose-400 cursor-pointer"
                                            aria-label={`Remove ${skill}`}
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </span>
                                ))}

                                <div className="inline-flex items-center gap-1">
                                    <input
                                        type="text"
                                        value={newSkill}
                                        onChange={(e) => setNewSkill(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                e.preventDefault();
                                                handleAddSkill();
                                            }
                                        }}
                                        placeholder="Add skill (e.g. Docker)"
                                        className="w-36 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 focus:border-cyan-500 text-xs text-white focus:outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleAddSkill}
                                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600 text-slate-200 hover:text-white transition-colors cursor-pointer"
                                        title="Add skill filter"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Provider Pills & Remote Toggle */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                                    Sources:
                                </span>
                                {ALL_PROVIDERS.map((p) => {
                                    const active = selectedProviders.includes(p.id);
                                    const statusText = jobProvidersStatus[p.id];
                                    return (
                                        <button
                                            key={p.id}
                                            type="button"
                                            onClick={() => handleToggleProvider(p.id)}
                                            title={statusText || p.label}
                                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                                                active
                                                    ? p.color
                                                    : "bg-slate-950 text-slate-500 border-slate-800 hover:text-slate-300"
                                            }`}
                                        >
                                            {p.label}
                                            {statusText?.startsWith("ok") && active && (
                                                <span className="ml-1 opacity-75">
                                                    {statusText.replace("ok ", "")}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            <label className="flex items-center gap-2 text-xs font-semibold text-slate-300 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={remoteOnly}
                                    onChange={(e) => setRemoteOnly(e.target.checked)}
                                    className="rounded border-slate-700 bg-slate-950 text-cyan-500 focus:ring-cyan-500"
                                />
                                Remote Only
                            </label>
                        </div>
                    </div>
                )}

                {/* Error Banner */}
                {jobsError && (
                    <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs flex items-center gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                        <span>{jobsError}</span>
                    </div>
                )}

                {/* Main Content: Master-Detail Split View */}
                {isFetchingJobs && activeView === "discover" ? (
                    <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
                        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
                        <p className="text-sm font-semibold">
                            Scanning 4 job boards and matching your skills...
                        </p>
                    </div>
                ) : displayedJobs.length === 0 ? (
                    <div className="p-12 rounded-3xl bg-slate-900/60 border border-slate-800 text-center space-y-3">
                        <Briefcase className="w-10 h-10 text-slate-600 mx-auto" />
                        <h3 className="text-lg font-bold text-white">
                            {activeView === "saved" ? "No Saved Jobs Yet" : "No Matching Jobs Found"}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
                            {activeView === "saved"
                                ? "Bookmark jobs from the Discover tab to track applications here."
                                : "Try broadening your role keyword, changing the country filter, or enabling more job providers."}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Left Column: Job List */}
                        <div className="lg:col-span-5 space-y-3 max-h-[75vh] overflow-y-auto pr-1">
                            {displayedJobs.map((job) => {
                                const isSelected = selectedJob?.id === job.id;
                                const isSaved = savedJobs.some((s) => s.externalId === job.id);
                                return (
                                    <div
                                        key={job.id}
                                        onClick={() => setSelectedJobId(job.id)}
                                        className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                                            isSelected
                                                ? "bg-slate-900 border-cyan-500/70 shadow-lg shadow-cyan-500/10"
                                                : "bg-slate-900/55 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/80"
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-3 mb-2">
                                            <div className="flex items-center gap-3 overflow-hidden">
                                                {job.companyLogo ? (
                                                    <img
                                                        src={job.companyLogo}
                                                        alt={job.company}
                                                        className="w-10 h-10 rounded-xl object-contain bg-white p-1 shrink-0"
                                                        onError={(e) => {
                                                            (e.target as HTMLImageElement).style.display = "none";
                                                        }}
                                                    />
                                                ) : (
                                                    <div className="w-10 h-10 rounded-xl bg-slate-800 text-cyan-400 flex items-center justify-center font-bold text-sm shrink-0">
                                                        {job.company.slice(0, 2).toUpperCase()}
                                                    </div>
                                                )}
                                                <div className="overflow-hidden">
                                                    <h3 className="text-sm font-bold text-white truncate">
                                                        {job.title}
                                                    </h3>
                                                    <p className="text-xs text-slate-400 truncate flex items-center gap-1.5">
                                                        <Building2 className="w-3 h-3 shrink-0" />
                                                        {job.company}
                                                    </p>
                                                </div>
                                            </div>

                                            {typeof job.matchScore === "number" && (
                                                <span
                                                    className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold border shrink-0 ${getScoreBadgeClass(
                                                        job.matchScore
                                                    )}`}
                                                >
                                                    {job.matchScore}% Match
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 mb-2.5">
                                            <span
                                                className={`px-2 py-0.5 rounded-md border font-semibold capitalize ${PROVIDER_BADGE[job.provider]}`}
                                            >
                                                {job.provider}
                                            </span>
                                            <span className="flex items-center gap-1 truncate max-w-[160px]">
                                                <MapPin className="w-3 h-3 shrink-0" />
                                                {job.location}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Clock className="w-3 h-3" />
                                                {formatRelativeDate(job.publishedAt)}
                                            </span>
                                            {isSaved && (
                                                <BookmarkCheck className="w-3.5 h-3.5 text-cyan-400 ml-auto" />
                                            )}
                                        </div>

                                        {job.matchedSkills && job.matchedSkills.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5">
                                                {job.matchedSkills.slice(0, 4).map((skill) => (
                                                    <span
                                                        key={skill}
                                                        className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                                                    >
                                                        ✓ {skill}
                                                    </span>
                                                ))}
                                                {job.matchedSkills.length > 4 && (
                                                    <span className="text-[10px] text-slate-400 self-center">
                                                        +{job.matchedSkills.length - 4} more
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        {/* Right Column: Selected Job Details */}
                        {selectedJob && (
                            <div className="lg:col-span-7 p-6 sm:p-7 rounded-3xl bg-slate-900/75 border border-slate-800 shadow-2xl space-y-6 lg:sticky lg:top-20">
                                {/* Top Summary */}
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-800">
                                    <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span
                                                className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold border capitalize ${PROVIDER_BADGE[selectedJob.provider]}`}
                                            >
                                                Source: {selectedJob.provider}
                                            </span>
                                            <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-slate-800 text-slate-300">
                                                {selectedJob.jobType}
                                            </span>
                                            {selectedJob.remote && (
                                                <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                                                    Remote
                                                </span>
                                            )}
                                        </div>

                                        <h2 className="text-xl sm:text-2xl font-black text-white">
                                            {selectedJob.title}
                                        </h2>
                                        <p className="text-sm font-semibold text-indigo-300">
                                            {selectedJob.company} • {selectedJob.location}
                                        </p>
                                        {selectedJob.salary && (
                                            <p className="text-xs font-bold text-emerald-400 flex items-center gap-1 pt-1">
                                                <DollarSign className="w-3.5 h-3.5" />
                                                {selectedJob.salary}
                                            </p>
                                        )}
                                    </div>

                                    {typeof selectedJob.matchScore === "number" && (
                                        <div
                                            className={`px-4 py-2.5 rounded-2xl border text-center shrink-0 ${getScoreBadgeClass(
                                                selectedJob.matchScore
                                            )}`}
                                        >
                                            <div className="text-2xl font-black leading-none">
                                                {selectedJob.matchScore}%
                                            </div>
                                            <div className="text-[10px] font-bold uppercase tracking-wider mt-1">
                                                Skill Match
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* AspireAI Action Bar */}
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <a
                                        href={selectedJob.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 shadow-md shadow-cyan-600/20 transition-all"
                                    >
                                        <span>Apply on {selectedJob.provider}</span>
                                        <ExternalLink className="w-4 h-4" />
                                    </a>

                                    <button
                                        onClick={() => toggleSaveJob(selectedJob)}
                                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                                            savedRecordForSelected
                                                ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/35"
                                                : "bg-slate-950 text-slate-200 border-slate-800 hover:border-cyan-500/40"
                                        }`}
                                    >
                                        {savedRecordForSelected ? (
                                            <>
                                                <BookmarkCheck className="w-4 h-4 text-cyan-400" />
                                                <span>Saved</span>
                                            </>
                                        ) : (
                                            <>
                                                <Bookmark className="w-4 h-4" />
                                                <span>Save Job</span>
                                            </>
                                        )}
                                    </button>

                                    <button
                                        onClick={() => {
                                            const missing = (selectedJob.missingSkills || []).join(", ");
                                            navigate(
                                                `/builder?targetRole=${encodeURIComponent(selectedJob.title)}${
                                                    missing ? `&skills=${encodeURIComponent(missing)}` : ""
                                                }`
                                            );
                                        }}
                                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 transition-all cursor-pointer"
                                    >
                                        <FileText className="w-4 h-4" />
                                        <span>Tailor Resume</span>
                                    </button>

                                    <button
                                        onClick={() =>
                                            navigate(`/interview?field=${encodeURIComponent(selectedJob.title)}`)
                                        }
                                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 transition-all cursor-pointer"
                                    >
                                        <BrainCircuit className="w-4 h-4" />
                                        <span>Practice Interview</span>
                                    </button>
                                </div>

                                {/* Saved Job Application Status Control */}
                                {savedRecordForSelected && (
                                    <div className="p-3.5 rounded-2xl bg-slate-950/75 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                                            <span>Application Status:</span>
                                            <select
                                                value={savedRecordForSelected.status}
                                                onChange={(e) =>
                                                    updateSavedJobStatus(
                                                        savedRecordForSelected._id,
                                                        e.target.value as SavedJobStatus
                                                    )
                                                }
                                                className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none cursor-pointer"
                                            >
                                                <option value="saved">Saved</option>
                                                <option value="applied">Applied</option>
                                                <option value="interviewing">Interviewing</option>
                                                <option value="archived">Archived</option>
                                            </select>
                                        </div>
                                        <button
                                            onClick={() => removeSavedJob(savedRecordForSelected._id)}
                                            className="flex items-center gap-1 text-xs font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            Remove
                                        </button>
                                    </div>
                                )}

                                {/* Skill Match Breakdown */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80">
                                        <h4 className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 mb-2.5">
                                            <CheckCircle2 className="w-4 h-4" />
                                            Matched Your Skills ({selectedJob.matchedSkills?.length || 0})
                                        </h4>
                                        {selectedJob.matchedSkills && selectedJob.matchedSkills.length > 0 ? (
                                            <div className="flex flex-wrap gap-1.5">
                                                {selectedJob.matchedSkills.map((skill) => (
                                                    <span
                                                        key={skill}
                                                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                                                    >
                                                        {skill}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-xs text-slate-500 italic">
                                                No exact skill tags detected in this description.
                                            </p>
                                        )}
                                    </div>

                                    <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80">
                                        <h4 className="text-xs font-bold text-amber-400 flex items-center gap-1.5 mb-2.5">
                                            <Sparkles className="w-4 h-4" />
                                            Job Tags / Extra Keywords
                                        </h4>
                                        {selectedJob.missingSkills && selectedJob.missingSkills.length > 0 ? (
                                            <div className="flex flex-wrap gap-1.5">
                                                {selectedJob.missingSkills.map((tag) => (
                                                    <span
                                                        key={tag}
                                                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/20"
                                                    >
                                                        {tag}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-xs text-slate-500 italic">
                                                All listed tags match your skills.
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Job Description */}
                                <div className="space-y-2">
                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                                        Role Description
                                    </h4>
                                    <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 max-h-80 overflow-y-auto">
                                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                                            {selectedJob.description || "No detailed description provided by the listing. Click 'Apply' above to view full details on the job board."}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
};

export default JobsPage;
