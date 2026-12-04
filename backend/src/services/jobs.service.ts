export type JobProvider = "jobicy" | "himalayas" | "arbeitnow" | "remotive";

export interface NormalizedJob {
    id: string;
    provider: JobProvider;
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
}

export interface JobSearchOptions {
    skills: string[];
    query?: string;
    country?: string;
    providers?: JobProvider[];
    remoteOnly?: boolean;
    sort?: "match" | "latest";
}

const PER_PROVIDER_LIMIT = 4; // 3-5 jobs per provider

const fetchJson = async <T = any>(url: string): Promise<T> => {
    const res = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": "AspireAI-JobMatcher/1.0" },
        signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
};

const stripHtml = (html = ""): string =>
    html
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/\s+/g, " ")
        .trim();

const toIsoDate = (value: unknown): string => {
    if (typeof value === "number") {
        return new Date(value < 1e12 ? value * 1000 : value).toISOString();
    }
    const d = new Date(String(value || ""));
    return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
};

const cleanRoleQuery = (rawQuery?: string, skills: string[] = []) => {
    const base = (rawQuery || "").trim() || skills[0] || "full stack";
    const search = base
        .toLowerCase()
        .replace(/\b(senior|junior|mid-level|lead|developer|engineer)\b/gi, "")
        .replace(/\s+/g, " ")
        .trim() || "full stack";

    return {
        search,
        tag: search.replace(/\s+/g, "-"),
    };
};

// 1. Jobicy: https://jobicy.com/api/jobs?tag=full-stack
export const fetchJobicyJobs = async (query?: string, skills: string[] = []): Promise<NormalizedJob[]> => {
    const { tag } = cleanRoleQuery(query, skills);
    const data = await fetchJson<{ jobs?: any[] }>(
        `https://jobicy.com/api/jobs?tag=${encodeURIComponent(tag)}&count=${PER_PROVIDER_LIMIT}`
    );

    return (data.jobs || []).slice(0, PER_PROVIDER_LIMIT).map((job) => ({
        id: `jobicy-${job.id}`,
        provider: "jobicy",
        title: job.jobTitle || "Untitled Role",
        company: job.companyName || "Unknown Company",
        companyLogo: job.companyLogo || undefined,
        location: job.jobGeo || "Remote",
        remote: true,
        jobType: Array.isArray(job.jobType) ? job.jobType.join(", ") : job.jobType || "Full-time",
        tags: Array.isArray(job.jobIndustry) ? job.jobIndustry : job.jobIndustry ? [job.jobIndustry] : [],
        description: stripHtml(job.jobDescription || job.jobExcerpt || ""),
        url: job.url,
        publishedAt: toIsoDate(job.pubDate),
    }));
};

// 2. Himalayas: https://himalayas.app/jobs/api/search?q=full%20stack&country=IN
export const fetchHimalayasJobs = async (
    query?: string,
    country?: string,
    skills: string[] = []
): Promise<NormalizedJob[]> => {
    const { search } = cleanRoleQuery(query, skills);
    const params = new URLSearchParams({
        q: search,
        limit: String(PER_PROVIDER_LIMIT),
    });
    if (country?.trim()) params.set("country", country.trim().toUpperCase());

    const data = await fetchJson<{ jobs?: any[] }>(
        `https://himalayas.app/jobs/api/search?${params.toString()}`
    );

    return (data.jobs || []).slice(0, PER_PROVIDER_LIMIT).map((job) => ({
        id: `himalayas-${job.guid || job.applicationLink}`,
        provider: "himalayas",
        title: job.title || "Untitled Role",
        company: job.companyName || "Unknown Company",
        companyLogo: job.companyLogo || undefined,
        location:
            Array.isArray(job.locationRestrictions) && job.locationRestrictions.length > 0
                ? job.locationRestrictions.join(", ")
                : "Remote (Worldwide)",
        remote: true,
        jobType: job.employmentType || "Full-time",
        salary:
            job.minSalary || job.maxSalary
                ? `${job.currency || "USD"} ${job.minSalary || ""}${job.minSalary && job.maxSalary ? " - " : ""}${job.maxSalary || ""}`
                : undefined,
        tags: Array.isArray(job.categories) ? job.categories : [],
        description: stripHtml(job.description || job.excerpt || ""),
        url: job.applicationLink || job.guid,
        publishedAt: toIsoDate(job.pubDate),
    }));
};

// 3. Remotive: https://remotive.com/api/remote-jobs?search=full%20stack
export const fetchRemotiveJobs = async (query?: string, skills: string[] = []): Promise<NormalizedJob[]> => {
    const { search } = cleanRoleQuery(query, skills);
    const data = await fetchJson<{ jobs?: any[] }>(
        `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(search)}&limit=${PER_PROVIDER_LIMIT}`
    );

    return (data.jobs || []).slice(0, PER_PROVIDER_LIMIT).map((job) => ({
        id: `remotive-${job.id}`,
        provider: "remotive",
        title: job.title || "Untitled Role",
        company: job.company_name || "Unknown Company",
        companyLogo: job.company_logo || undefined,
        location: job.candidate_required_location || "Remote",
        remote: true,
        jobType: job.job_type || "Full-time",
        salary: job.salary || undefined,
        tags: [...(job.category ? [job.category] : []), ...(Array.isArray(job.tags) ? job.tags : [])],
        description: stripHtml(job.description || ""),
        url: job.url,
        publishedAt: toIsoDate(job.publication_date),
    }));
};

// 4. Arbeitnow: https://www.arbeitnow.com/api/job-board-api
export const fetchArbeitnowJobs = async (query?: string, skills: string[] = []): Promise<NormalizedJob[]> => {
    const { search } = cleanRoleQuery(query, skills);
    const data = await fetchJson<{ data?: any[] }>("https://www.arbeitnow.com/api/job-board-api");
    const keywords = [search, ...skills.map((s) => s.toLowerCase())].filter(Boolean);

    const matched = (data.data || []).filter((job) => {
        const text = `${job.title || ""} ${(job.tags || []).join(" ")} ${job.description || ""}`.toLowerCase();
        return keywords.some((kw) => text.includes(kw));
    });

    const picked = (matched.length > 0 ? matched : data.data || []).slice(0, PER_PROVIDER_LIMIT);

    return picked.map((job) => ({
        id: `arbeitnow-${job.slug}`,
        provider: "arbeitnow",
        title: job.title || "Untitled Role",
        company: job.company_name || "Unknown Company",
        location: job.location || (job.remote ? "Remote" : "On-site"),
        remote: Boolean(job.remote),
        jobType: Array.isArray(job.job_types) && job.job_types.length ? job.job_types.join(", ") : "Full-time",
        tags: Array.isArray(job.tags) ? job.tags : [],
        description: stripHtml(job.description || ""),
        url: job.url,
        publishedAt: toIsoDate(job.created_at),
    }));
};

export const scoreJobBySkills = (job: NormalizedJob, skills: string[]): NormalizedJob => {
    const uniqueSkills = Array.from(new Set(skills.map((s) => s.trim()).filter(Boolean)));
    if (uniqueSkills.length === 0) return { ...job, matchScore: 0, matchedSkills: [], missingSkills: [] };

    const haystack = `${job.title} ${job.tags.join(" ")} ${job.description}`.toLowerCase();
    const matchedSkills = uniqueSkills.filter((skill) => haystack.includes(skill.toLowerCase()));
    const missingSkills = job.tags
        .filter((tag) => !uniqueSkills.some((s) => s.toLowerCase() === tag.toLowerCase()))
        .slice(0, 5);

    const matchScore =
        matchedSkills.length === 0
            ? 0
            : Math.min(99, Math.round((matchedSkills.length / Math.min(uniqueSkills.length, 6)) * 100));

    return { ...job, matchScore, matchedSkills, missingSkills };
};

export const findMatchedJobs = async (options: JobSearchOptions) => {
    const activeProviders: JobProvider[] = options.providers?.length
        ? options.providers
        : ["jobicy", "himalayas", "remotive", "arbeitnow"];

    const tasks: Record<JobProvider, () => Promise<NormalizedJob[]>> = {
        jobicy: () => fetchJobicyJobs(options.query, options.skills),
        himalayas: () => fetchHimalayasJobs(options.query, options.country, options.skills),
        remotive: () => fetchRemotiveJobs(options.query, options.skills),
        arbeitnow: () => fetchArbeitnowJobs(options.query, options.skills),
    };

    const results = await Promise.allSettled(activeProviders.map((p) => tasks[p]()));
    const providersStatus: Record<string, string> = {};
    let jobs: NormalizedJob[] = [];

    results.forEach((res, i) => {
        const provider = activeProviders[i];
        if (res.status === "fulfilled") {
            providersStatus[provider] = `ok (${res.value.length})`;
            jobs = jobs.concat(res.value);
        } else {
            providersStatus[provider] = `error: ${res.reason?.message || "failed"}`;
        }
    });

    const scored = jobs
        .filter((j) => (options.remoteOnly ? j.remote : true))
        .map((j) => scoreJobBySkills(j, options.skills))
        .sort((a, b) =>
            options.sort === "latest"
                ? new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
                : (b.matchScore || 0) - (a.matchScore || 0)
        );

    const { search } = cleanRoleQuery(options.query, options.skills);

    return {
        total: scored.length,
        page: 1,
        limit: scored.length,
        appliedQuery: search,
        appliedCountry: (options.country || "").toUpperCase(),
        providersStatus,
        jobs: scored,
    };
};
