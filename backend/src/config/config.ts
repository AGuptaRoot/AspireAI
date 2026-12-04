import { configDotenv } from "dotenv";

configDotenv();

export const config = {
    Port: parseInt(process.env.PORT || "8000", 10),
    Node_env: process.env.NODE_ENV || "development",
    Mongodb_uri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/aspire_ai",
    Jwt_Secret: process.env.JWT_SECRET || "default_jwt_secret_key_change_in_prod",
    Jwt_Access_Expires_In: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
    Jwt_Refresh_Expires_In: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
    Client_Url: process.env.CLIENT_URL || "http://localhost:5173",
    Google: {
        ClientId: process.env.GOOGLE_CLIENT_ID || "",
    },
    Gemini: {
        ApiKey: process.env.GEMINI_API_KEY || "",
        Model: process.env.GEMINI_MODEL || "gemini-3.6-flash", // Working fast flash model
        EmbeddingModel: process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-2",
        Temperature: parseFloat(process.env.GEMINI_TEMPERATURE || "0.2"), // 0.2-0.4 for deterministic output
        MaxTokens: parseInt(process.env.GEMINI_MAX_TOKENS || "3000", 10), // Tightly capped token limit
    },
    Groq: {
        ApiKey: process.env.GROQ_API_KEY || "",
        Model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        Temperature: parseFloat(process.env.GROQ_TEMPERATURE || "0.2"),
        MaxTokens: parseInt(process.env.GROQ_MAX_TOKENS || "3000", 10),
    },
    OpenRouter: {
        ApiKey: process.env.OPENROUTER_API_KEY || "",
        Model: process.env.OPENROUTER_MODEL || "meta-llama/llama-3.3-70b-instruct", // High-throughput alternative
        BaseUrl: process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1",
    },
    AiProvider: (process.env.AI_PROVIDER || (process.env.OPENROUTER_API_KEY ? "openrouter" : "gemini")) as "gemini" | "openrouter",
    Email: {
        Service: process.env.EMAIL_SERVICE || "gmail",
        User: process.env.EMAIL_USER || "adarshguptacoder@gmail.com",
        AppPassword: process.env.EMAIL_APP_PASSWORD || "",
        From: process.env.EMAIL_FROM || '"AspireAI" <adarshguptacoder@gmail.com>',
    },
};