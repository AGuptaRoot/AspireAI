import { create } from "zustand";
import { User, Resume, ChatMessage, Interview, BuilderResume, UpdateProfilePayload, NormalizedJob, SavedJob, JobProvider, SavedJobStatus } from "../types";
import { api, setAuthToken, getAuthToken } from "../services/api";

interface AppState {
    // Auth State
    user: User | null;
    isAuthenticated: boolean;
    isCheckingAuth: boolean;
    authLoading: boolean;
    authError: string | null;
    pendingVerificationEmail: string | null;

    // Resume State
    resumes: Resume[];
    activeResume: Resume | null;
    isUploading: boolean;
    isAnalyzing: boolean;
    resumeError: string | null;

    // Chat State
    chatMessages: ChatMessage[];
    isChatLoading: boolean;
    chatError: string | null;
    chatMode: "fast" | "deep";

    // Interview State
    interviews: Interview[];
    isFetchingInterviews: boolean;

    // Builder State
    builderResumes: BuilderResume[];
    activeBuilderResume: BuilderResume | null;
    isBuilderLoading: boolean;
    isAnalyzingBuilder: boolean;

    // Auth Actions
    checkAuth: () => Promise<void>;
    login: (payload: { email: string; password: string }) => Promise<boolean>;
    googleLogin: (credential: string) => Promise<boolean>;
    register: (payload: { username: string; email: string; password: string; profession: string }) => Promise<boolean>;
    verifyOtp: (payload: { email: string; otp: string | number }) => Promise<boolean>;
    resendOtp: (email: string) => Promise<boolean>;
    updateProfile: (payload: UpdateProfilePayload) => Promise<boolean>;
    logout: () => Promise<void>;
    clearAuthError: () => void;

    // Resume Actions
    fetchResumes: () => Promise<void>;
    uploadResume: (file: File) => Promise<boolean>;
    setActiveResume: (resume: Resume) => void;
    analyzeResume: (id: string) => Promise<void>;
    deleteResume: (id: string) => Promise<void>;

    // Chat Actions
    fetchChatHistory: (resumeId?: string) => Promise<void>;
    sendChatMessage: (query: string, resumeId?: string, overrideMode?: "fast" | "deep") => Promise<void>;
    clearChatHistory: (resumeId?: string) => Promise<void>;
    setChatMode: (mode: "fast" | "deep") => void;

    // Interview Actions
    fetchInterviews: () => Promise<void>;

    // Builder Actions
    fetchBuilderResumes: () => Promise<void>;
    generateAiResume: (
        payload?: { resumeId?: string; targetRole?: string; title?: string; customInstructions?: string },
        onChunk?: (chunk: string) => void
    ) => Promise<BuilderResume | null>;
    createBuilderResume: (payload: { title: string; targetRole: string; content: string; blocks?: any[] }) => Promise<BuilderResume | null>;
    updateBuilderResume: (id: string, payload: { title?: string; targetRole?: string; content?: string; blocks?: any[] }) => Promise<boolean>;
    deleteBuilderResume: (id: string) => Promise<boolean>;
    analyzeBuilderResume: (id: string, payload?: { content?: string; blocks?: any[] }) => Promise<boolean>;
    setActiveBuilderResume: (resume: BuilderResume | null) => void;

    // Jobs State & Actions
    matchedJobs: NormalizedJob[];
    savedJobs: SavedJob[];
    jobAccountSkills: string[];
    jobActiveSkills: string[];
    jobProvidersStatus: Record<string, string>;
    jobTotal: number;
    isFetchingJobs: boolean;
    jobsError: string | null;
    fetchMatchedJobs: (params?: {
        q?: string;
        skills?: string[];
        country?: string;
        providers?: JobProvider[];
        remoteOnly?: boolean;
        sort?: "match" | "latest";
        page?: number;
        limit?: number;
    }) => Promise<void>;
    fetchSavedJobs: () => Promise<void>;
    toggleSaveJob: (job: NormalizedJob) => Promise<boolean>;
    updateSavedJobStatus: (id: string, status: SavedJobStatus) => Promise<boolean>;
    removeSavedJob: (id: string) => Promise<boolean>;
}

export const useAppStore = create<AppState>((set, get) => ({
    user: null,
    isAuthenticated: false,
    isCheckingAuth: true,
    authLoading: false,
    authError: null,
    pendingVerificationEmail: null,

    resumes: [],
    activeResume: null,
    isUploading: false,
    isAnalyzing: false,
    resumeError: null,

    chatMessages: [],
    isChatLoading: false,
    chatError: null,
    chatMode: "fast",
    setChatMode: (mode: "fast" | "deep") => set({ chatMode: mode }),

    interviews: [],
    isFetchingInterviews: false,

    builderResumes: [],
    activeBuilderResume: null,
    isBuilderLoading: false,
    isAnalyzingBuilder: false,

    matchedJobs: [],
    savedJobs: [],
    jobAccountSkills: [],
    jobActiveSkills: [],
    jobProvidersStatus: {},
    jobTotal: 0,
    isFetchingJobs: false,
    jobsError: null,

    checkAuth: async () => {
        set({ isCheckingAuth: true });
        const token = getAuthToken();
        if (!token) {
            set({ isAuthenticated: false, user: null, isCheckingAuth: false });
            return;
        }

        try {
            const res = await api.auth.getMe();
            if (res.success && res.user) {
                set({ user: res.user, isAuthenticated: true, isCheckingAuth: false });
                // Automatically fetch user's resumes and interviews
                get().fetchResumes();
                get().fetchInterviews();
                get().fetchBuilderResumes();
            } else {
                setAuthToken(null);
                set({ user: null, isAuthenticated: false, isCheckingAuth: false });
            }
        } catch {
            setAuthToken(null);
            set({ user: null, isAuthenticated: false, isCheckingAuth: false });
        }
    },

    login: async ({ email, password }) => {
        set({ authLoading: true, authError: null });
        try {
            const res = await api.auth.login({ email, password });
            if (res.success && res.accessToken && res.user) {
                setAuthToken(res.accessToken);
                set({
                    user: res.user,
                    isAuthenticated: true,
                    authLoading: false,
                    authError: null,
                    pendingVerificationEmail: null,
                });
                get().fetchResumes();
                get().fetchInterviews();
                get().fetchBuilderResumes();
                return true;
            }
            return false;
        } catch (err: any) {
            set({
                authLoading: false,
                authError: err.message || "Failed to log in",
                pendingVerificationEmail: err.requiresVerification ? email : null,
            });
            return false;
        }
    },

    googleLogin: async (credential) => {
        set({ authLoading: true, authError: null });
        try {
            const res = await api.auth.googleLogin(credential);
            if (res.success && res.accessToken && res.user) {
                setAuthToken(res.accessToken);
                set({
                    user: res.user,
                    isAuthenticated: true,
                    authLoading: false,
                    authError: null,
                    pendingVerificationEmail: null,
                });
                get().fetchResumes();
                get().fetchInterviews();
                get().fetchBuilderResumes();
                return true;
            }
            set({ authLoading: false, authError: res.message || "Google sign-in failed" });
            return false;
        } catch (err: any) {
            set({
                authLoading: false,
                authError: err.message || "Google sign-in failed",
            });
            return false;
        }
    },

    register: async (payload) => {
        set({ authLoading: true, authError: null });
        try {
            const res = await api.auth.register(payload);
            if (res.success) {
                set({
                    authLoading: false,
                    pendingVerificationEmail: payload.email,
                    authError: null,
                });
                return true;
            }
            return false;
        } catch (err: any) {
            set({ authLoading: false, authError: err.message || "Registration failed" });
            return false;
        }
    },

    verifyOtp: async ({ email, otp }) => {
        set({ authLoading: true, authError: null });
        try {
            const res = await api.auth.verifyOtp({ email, otp });
            if (res.success && res.accessToken && res.user) {
                setAuthToken(res.accessToken);
                set({
                    user: res.user,
                    isAuthenticated: true,
                    authLoading: false,
                    pendingVerificationEmail: null,
                });
                get().fetchResumes();
                get().fetchInterviews();
                get().fetchBuilderResumes();
                return true;
            }
            return false;
        } catch (err: any) {
            set({ authLoading: false, authError: err.message || "Invalid OTP code" });
            return false;
        }
    },

    resendOtp: async (email) => {
        try {
            const res = await api.auth.resendOtp({ email });
            return res.success;
        } catch (err: any) {
            set({ authError: err.message || "Failed to resend OTP" });
            return false;
        }
    },

    updateProfile: async (payload) => {
        set({ authLoading: true, authError: null });
        try {
            const res = await api.auth.updateProfile(payload);
            if (res.success && res.user) {
                set({ user: res.user, authLoading: false, authError: null });
                return true;
            }
            set({ authLoading: false });
            return false;
        } catch (err: any) {
            set({ authLoading: false, authError: err.message || "Failed to update profile" });
            return false;
        }
    },

    logout: async () => {
        try {
            await api.auth.logout();
        } catch (e) {
            console.error(e);
        }
        setAuthToken(null);
        set({
            user: null,
            isAuthenticated: false,
            resumes: [],
            activeResume: null,
            chatMessages: [],
            interviews: [],
            builderResumes: [],
            activeBuilderResume: null,
        });
    },

    clearAuthError: () => set({ authError: null }),

    fetchResumes: async () => {
        try {
            const res = await api.resume.getAll();
            if (res.success && res.resumes) {
                set({ resumes: res.resumes });
                if (res.resumes.length > 0 && !get().activeResume) {
                    // Fetch full analytics of latest resume
                    const latestRes = await api.resume.getLatest();
                    if (latestRes.success && latestRes.resume) {
                        set({ activeResume: latestRes.resume });
                        get().fetchChatHistory(latestRes.resume._id);
                    }
                }
            }
        } catch (err: any) {
            console.error("Failed to fetch resumes:", err.message);
        }
    },

    uploadResume: async (file: File) => {
        set({ isUploading: true, resumeError: null });
        try {
            const res = await api.resume.upload(file);
            if (res.success && res.resume) {
                set((state) => ({
                    resumes: [res.resume!, ...state.resumes],
                    activeResume: res.resume,
                    isUploading: false,
                }));
                get().fetchChatHistory(res.resume._id);
                return true;
            }
            set({ isUploading: false, resumeError: "Failed to upload resume" });
            return false;
        } catch (err: any) {
            set({ isUploading: false, resumeError: err.message || "Upload error" });
            return false;
        }
    },

    setActiveResume: (resume: Resume) => {
        set({ activeResume: resume });
        get().fetchChatHistory(resume._id);
    },

    analyzeResume: async (id: string) => {
        set({ isAnalyzing: true, resumeError: null });
        try {
            const res = await api.resume.analyzeById(id);
            if (res.success && res.analysis) {
                set((state) => {
                    const updated = state.resumes.map((r) =>
                        r._id === id ? { ...r, analysis: res.analysis, status: "analyzed" as const } : r
                    );
                    const currentActive = state.activeResume?._id === id
                        ? { ...state.activeResume, analysis: res.analysis, status: "analyzed" as const }
                        : state.activeResume;
                    return { resumes: updated, activeResume: currentActive, isAnalyzing: false };
                });
            } else {
                set({ isAnalyzing: false });
            }
        } catch (err: any) {
            set({ isAnalyzing: false, resumeError: err.message || "Analysis failed" });
        }
    },

    deleteResume: async (id: string) => {
        try {
            const res = await api.resume.deleteById(id);
            if (res.success) {
                set((state) => {
                    const remaining = state.resumes.filter((r) => r._id !== id);
                    const nextActive = state.activeResume?._id === id
                        ? (remaining.length > 0 ? remaining[0] : null)
                        : state.activeResume;
                    return { resumes: remaining, activeResume: nextActive };
                });
            }
        } catch (err: any) {
            set({ resumeError: err.message || "Failed to delete resume" });
        }
    },

    fetchChatHistory: async (resumeId?: string) => {
        try {
            const res = await api.resume.getChatHistory(resumeId);
            if (res.success && res.messages) {
                set({ chatMessages: res.messages });
            } else {
                set({ chatMessages: [] });
            }
        } catch (err: any) {
            console.error("Failed to fetch chat history:", err.message);
            set({ chatMessages: [] });
        }
    },

    sendChatMessage: async (query: string, resumeId?: string, overrideMode?: "fast" | "deep") => {
        const trimmed = query.trim();
        if (!trimmed) return;

        const activeId = resumeId || get().activeResume?._id;
        const currentMode = overrideMode || get().chatMode;

        // Optimistically add user message and prepare streaming assistant message
        const optimisticUserMsg: ChatMessage = {
            role: "user",
            content: trimmed,
            createdAt: new Date().toISOString(),
        };

        const initialAssistantMsg: ChatMessage = {
            role: "assistant",
            content: "",
            sources: [],
            mode: currentMode,
            createdAt: new Date().toISOString(),
        };

        set((state) => ({
            chatMessages: [...state.chatMessages, optimisticUserMsg, initialAssistantMsg],
            isChatLoading: true,
            chatError: null,
        }));

        let streamedText = "";
        let metaSources: string[] = [];
        let returnedMode: "fast" | "deep" | "fastAi" | "deepThink" = currentMode;

        try {
            await api.resume.chatStream(
                { query: trimmed, resumeId: activeId, mode: currentMode },
                (chunk, meta) => {
                    if (meta) {
                        if (meta.sources) metaSources = meta.sources;
                        if (meta.mode) returnedMode = meta.mode;
                    }
                    if (chunk) {
                        streamedText += chunk;
                        set((state) => {
                            const msgs = [...state.chatMessages];
                            const last = msgs[msgs.length - 1];
                            if (last && last.role === "assistant") {
                                last.content = streamedText;
                                last.mode = returnedMode;
                                if (metaSources.length > 0) last.sources = metaSources;
                            }
                            return { chatMessages: msgs, isChatLoading: false };
                        });
                    }
                },
                () => {
                    set({ isChatLoading: false });
                }
            );

            // If streaming yielded no content, fallback to standard post
            if (!streamedText) {
                const res = await api.resume.chat({ query: trimmed, resumeId: activeId, mode: currentMode });
                if (res.success && res.response) {
                    set((state) => {
                        const msgs = [...state.chatMessages];
                        const last = msgs[msgs.length - 1];
                        if (last && last.role === "assistant") {
                            last.content = res.response || "";
                            last.sources = res.sources;
                            last.mode = (res.mode as any) || currentMode;
                        }
                        return { chatMessages: msgs, isChatLoading: false };
                    });
                } else {
                    set((state) => {
                        const msgs = [...state.chatMessages];
                        const last = msgs[msgs.length - 1];
                        if (last && last.role === "assistant" && !last.content) {
                            msgs.pop();
                        }
                        return {
                            chatMessages: msgs,
                            isChatLoading: false,
                            chatError: res.message || "Failed to get AI career response. Please try again.",
                        };
                    });
                }
            }
        } catch (err: any) {
            if (!streamedText) {
                try {
                    const res = await api.resume.chat({ query: trimmed, resumeId: activeId, mode: currentMode });
                    if (res.success && res.response) {
                        set((state) => {
                            const msgs = [...state.chatMessages];
                            const last = msgs[msgs.length - 1];
                            if (last && last.role === "assistant") {
                                last.content = res.response || "";
                                last.sources = res.sources;
                                last.mode = (res.mode as any) || currentMode;
                            }
                            return { chatMessages: msgs, isChatLoading: false };
                        });
                        return;
                    }
                } catch {
                    // Fallthrough to error
                }
            }
            set((state) => {
                const msgs = [...state.chatMessages];
                const last = msgs[msgs.length - 1];
                if (last && last.role === "assistant" && !last.content) {
                    msgs.pop();
                }
                return {
                    chatMessages: msgs,
                    isChatLoading: false,
                    chatError: err?.message || "AI Career Coach encountered an error. Please try again.",
                };
            });
        }
    },

    clearChatHistory: async (resumeId?: string) => {
        const activeId = resumeId || get().activeResume?._id;
        try {
            await api.resume.clearChatHistory(activeId);
            set({ chatMessages: [] });
        } catch (err: any) {
            console.error("Failed to clear chat history:", err.message);
        }
    },

    fetchInterviews: async () => {
        set({ isFetchingInterviews: true });
        try {
            const res = await api.interview.getAll();
            if (res.success && res.interviews) {
                set({ interviews: res.interviews, isFetchingInterviews: false });
            } else {
                set({ isFetchingInterviews: false });
            }
        } catch (err: any) {
            console.error("Failed to fetch interviews:", err.message);
            set({ isFetchingInterviews: false });
        }
    },

    fetchBuilderResumes: async () => {
        set({ isBuilderLoading: true });
        try {
            const res = await api.builder.getAll();
            if (res.success && res.resumes) {
                set({
                    builderResumes: res.resumes,
                    isBuilderLoading: false,
                    activeBuilderResume: get().activeBuilderResume || (res.resumes.length > 0 ? res.resumes[0] : null),
                });
            } else {
                set({ isBuilderLoading: false });
            }
        } catch (err: any) {
            console.error("Failed to fetch builder resumes:", err.message);
            set({ isBuilderLoading: false });
        }
    },

    generateAiResume: async (payload, onChunk) => {
        set({ isBuilderLoading: true });
        try {
            let streamedResume: BuilderResume | null = null;
            await api.builder.generateStream(
                payload || {},
                (chunk) => {
                    if (onChunk) onChunk(chunk);
                },
                (doneData) => {
                    if (doneData?.resume) {
                        streamedResume = doneData.resume;
                    }
                }
            );

            if (streamedResume) {
                set((state) => ({
                    builderResumes: [streamedResume!, ...state.builderResumes],
                    activeBuilderResume: streamedResume,
                    isBuilderLoading: false,
                }));
                return streamedResume;
            }

            // Fallback to non-streaming endpoint
            const res = await api.builder.generate(payload);
            if (res.success && res.resume) {
                set((state) => ({
                    builderResumes: [res.resume!, ...state.builderResumes],
                    activeBuilderResume: res.resume,
                    isBuilderLoading: false,
                }));
                return res.resume;
            }
            set({ isBuilderLoading: false });
            return null;
        } catch (err: any) {
            console.error("Failed to generate AI resume:", err.message);
            set({ isBuilderLoading: false });
            return null;
        }
    },

    createBuilderResume: async (payload) => {
        set({ isBuilderLoading: true });
        try {
            const res = await api.builder.create(payload);
            if (res.success && res.resume) {
                set((state) => ({
                    builderResumes: [res.resume!, ...state.builderResumes],
                    activeBuilderResume: res.resume,
                    isBuilderLoading: false,
                }));
                return res.resume;
            }
            set({ isBuilderLoading: false });
            return null;
        } catch (err: any) {
            console.error("Failed to create builder resume:", err.message);
            set({ isBuilderLoading: false });
            return null;
        }
    },

    updateBuilderResume: async (id, payload) => {
        try {
            const res = await api.builder.update(id, payload);
            if (res.success && res.resume) {
                set((state) => ({
                    builderResumes: state.builderResumes.map((r) => (r._id === id ? res.resume! : r)),
                    activeBuilderResume: state.activeBuilderResume?._id === id ? res.resume! : state.activeBuilderResume,
                }));
                return true;
            }
            return false;
        } catch (err: any) {
            console.error("Failed to update builder resume:", err.message);
            return false;
        }
    },

    deleteBuilderResume: async (id) => {
        try {
            const res = await api.builder.delete(id);
            if (res.success) {
                set((state) => {
                    const remaining = state.builderResumes.filter((r) => r._id !== id);
                    return {
                        builderResumes: remaining,
                        activeBuilderResume: state.activeBuilderResume?._id === id ? (remaining.length > 0 ? remaining[0] : null) : state.activeBuilderResume,
                    };
                });
                return true;
            }
            return false;
        } catch (err: any) {
            console.error("Failed to delete builder resume:", err.message);
            return false;
        }
    },

    analyzeBuilderResume: async (id, payload) => {
        set({ isAnalyzingBuilder: true });
        try {
            const res = await api.builder.analyze(id, payload);
            if (res.success && res.resume) {
                set((state) => ({
                    builderResumes: state.builderResumes.map((r) => (r._id === id ? res.resume! : r)),
                    activeBuilderResume: state.activeBuilderResume?._id === id ? res.resume! : state.activeBuilderResume,
                    isAnalyzingBuilder: false,
                }));
                return true;
            }
            set({ isAnalyzingBuilder: false });
            return false;
        } catch (err: any) {
            console.error("Failed to analyze builder resume:", err.message);
            set({ isAnalyzingBuilder: false });
            return false;
        }
    },

    setActiveBuilderResume: (resume) => {
        set({ activeBuilderResume: resume });
    },

    fetchMatchedJobs: async (params) => {
        set({ isFetchingJobs: true, jobsError: null });
        try {
            const res = await api.jobs.match(params);
            if (res.success) {
                set({
                    matchedJobs: res.jobs || [],
                    jobAccountSkills: res.accountSkills || [],
                    jobActiveSkills: res.activeSkills || [],
                    jobProvidersStatus: res.providersStatus || {},
                    jobTotal: res.total || 0,
                    isFetchingJobs: false,
                });
            } else {
                set({ isFetchingJobs: false, jobsError: "Failed to load job matches" });
            }
        } catch (err: any) {
            set({ isFetchingJobs: false, jobsError: err.message || "Failed to fetch job matches" });
        }
    },

    fetchSavedJobs: async () => {
        try {
            const res = await api.jobs.getSaved();
            if (res.success) {
                set({ savedJobs: res.savedJobs || [] });
            }
        } catch (err: any) {
            console.error("Failed to load saved jobs:", err.message);
        }
    },

    toggleSaveJob: async (job) => {
        const existing = get().savedJobs.find((s) => s.externalId === job.id);
        if (existing) {
            return await get().removeSavedJob(existing._id);
        }
        try {
            const res = await api.jobs.save(job);
            if (res.success && res.savedJob) {
                set((state) => ({ savedJobs: [res.savedJob, ...state.savedJobs] }));
                return true;
            }
            return false;
        } catch (err: any) {
            console.error("Failed to save job:", err.message);
            return false;
        }
    },

    updateSavedJobStatus: async (id, status) => {
        try {
            const res = await api.jobs.updateStatus(id, status);
            if (res.success && res.savedJob) {
                set((state) => ({
                    savedJobs: state.savedJobs.map((j) => (j._id === id ? res.savedJob : j)),
                }));
                return true;
            }
            return false;
        } catch (err: any) {
            console.error("Failed to update saved job status:", err.message);
            return false;
        }
    },

    removeSavedJob: async (id) => {
        try {
            const res = await api.jobs.removeSaved(id);
            if (res.success) {
                set((state) => ({
                    savedJobs: state.savedJobs.filter((j) => j._id !== id && j.externalId !== id),
                }));
                return true;
            }
            return false;
        } catch (err: any) {
            console.error("Failed to delete saved job:", err.message);
            return false;
        }
    },
}));
