const GITHUB_API = "https://api.github.com";

const PRIORITY_FILES = [
    "README.md",
    "ARCHITECTURE.md",
    "CONTRIBUTING.md",
    "API.md",
    "DATABASE.md",
    "DESIGN.md",
    "CHANGELOG.md",
    "package.json",
    "tsconfig.json",
    "eslint.config.js",
    "docker-compose.yml",
    "prisma/schema.prisma",
];

const getGitHubHeaders = () => ({
    Accept: "application/vnd.github+json",
    "User-Agent": "AspireAI-GitHub-Analyzer",
    ...(process.env.GITHUB_TOKEN
        ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
        : {}),
});

export const fetchGitHubProfile = async (username: string) => {
    const res = await fetch(`${GITHUB_API}/users/${encodeURIComponent(username)}`, {
        headers: getGitHubHeaders(),
    });
    if (!res.ok) {
        throw new Error(`GitHub user "${username}" not found (${res.status})`);
    }
    const data: any = await res.json();

    return {
        username: data.login,
        name: data.name || data.login,
        bio: data.bio || "",
        profileUrl: data.html_url || "",
        publicRepos: data.public_repos ?? 0,
        followers: data.followers ?? 0,
        following: data.following ?? 0,
        company: data.company || "",
        location: data.location || "",
    };
};

export const fetchLatestRepos = async (username: string, limit = 5) => {
    const res = await fetch(
        `${GITHUB_API}/users/${encodeURIComponent(username)}/repos?sort=pushed&direction=desc&per_page=${limit}`,
        { headers: getGitHubHeaders() }
    );
    if (!res.ok) {
        throw new Error(`Failed to fetch repositories for "${username}" (${res.status})`);
    }
    const repos: any[] = await res.json();

    return repos.map((r) => ({
        name: r.name,
        description: r.description || "",
        language: r.language || "Unknown",
        stars: r.stargazers_count ?? 0,
        forks: r.forks_count ?? 0,
        updatedAt: r.updated_at || "",
        repoUrl: r.html_url || "",
        isFork: Boolean(r.fork),
    }));
};

export const fetchRepoKeyFiles = async (username: string, repoName: string) => {
    const results = await Promise.allSettled(
        PRIORITY_FILES.map(async (filePath) => {
            const res = await fetch(
                `${GITHUB_API}/repos/${encodeURIComponent(username)}/${encodeURIComponent(repoName)}/contents/${filePath}`,
                { headers: getGitHubHeaders() }
            );
            if (!res.ok) return null;
            const data: any = await res.json();
            if (!data.content) return null;

            const decoded = Buffer.from(data.content, "base64").toString("utf-8");
            const maxChars = filePath.endsWith(".md") ? 1500 : 800;
            return { filePath, content: decoded.slice(0, maxChars) };
        })
    );

    return results
        .filter(
            (r): r is PromiseFulfilledResult<{ filePath: string; content: string } | null> =>
                r.status === "fulfilled" && r.value !== null
        )
        .map((r) => r.value!);
};

export const fetchGitHubDataForAnalysis = async (username: string, repoLimit = 5) => {
    const [profile, repos] = await Promise.all([
        fetchGitHubProfile(username),
        fetchLatestRepos(username, repoLimit),
    ]);

    const reposWithFiles = await Promise.all(
        repos.map(async (repo) => ({
            ...repo,
            files: await fetchRepoKeyFiles(username, repo.name),
        }))
    );

    return { profile, repos: reposWithFiles };
};
