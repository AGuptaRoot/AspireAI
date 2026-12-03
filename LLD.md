# AspireAI — Low-Level Design (LLD)

## 1. System Architecture
AspireAI is a decoupled full-stack web application:
- **Backend**: Node.js + Express 5 + TypeScript (`backend/src/`)
- **Database**: MongoDB + Mongoose (`backend/src/models/`)
- **AI Engine**: LangChain + Groq AI (`@langchain/groq`, `openai/gpt-oss-120b`) as primary LLM, with Google Gemini (`@langchain/google-genai`) for `deep` RAG embeddings (`gemini-embedding-2`) and LLM fallback.
- **Frontend**: React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + Zustand (`frontend/src/`)

---

## 2. Backend Module Design

### 2.1 Configuration & Database (`backend/src/config/`)
- `config.ts`: Loads `.env` via `dotenv` and exports typed configuration (`Port`, `Mongodb_uri`, `Jwt_Secret`, `Groq`, `Gemini`, `Email`, `Client_Url`).
- `mongodb_connect.ts`: Connects Mongoose to `config.Mongodb_uri` and registers `connected`, `error`, and `disconnected` listeners.

### 2.2 Middleware Pipeline (`backend/src/middlewares/`)
- `auth.middleware.ts`: Extracts Bearer JWT from `Authorization` header, verifies with `config.Jwt_Secret`, and attaches `req.user`.
- `validate.middleware.ts`: Validates `req.body` against Zod schemas (`backend/src/schemas/user.schemas.ts`).
- `upload.middleware.ts`: Multer memory storage for PDF uploads.

### 2.3 Data Models (`backend/src/models/`)
| Model | File | Purpose |
|---|---|---|
| `User` | `users.models.ts` | User profile, hashed password (`bcrypt`), verification status |
| `Session` | `session.models.ts` | Refresh token sessions and device metadata |
| `Otp` | `Otp.model.ts` | 6-digit email OTP with 5-minute MongoDB TTL |
| `Resume` | `resume.models.ts` | Parsed PDF text, semantic chunks, ATS score & analysis |
| `BuilderResume` | `builderResume.models.ts` | Structured BlockNote resume documents |
| `Chat` | `chat.models.ts` | Career coach conversation history (`fastAi` / `deepThink`) |
| `Interview` | `interview.models.ts` | AI-generated MCQ interview sessions, answers, and scores |

### 2.4 API Routes (`backend/src/routes/`)
- `/api/auth` (`auth.routes.ts`): Register, verify OTP, login, refresh token, logout, forgot/reset password.
- `/api/users` (`users.routes.ts`): Get/update user profile.
- `/api/resume` (`resume.routes.ts`): Upload PDF, ATS analysis, resume history, RAG career coach streaming chat.
- `/api/builder` (`builder.routes.ts`): Create/read/update/delete builder resumes, AI bullet/resume generation.
- `/api/interview` (`interview.routes.ts`): Generate MCQ questions by field, submit answers, retrieve results.

### 2.5 AI & RAG Service (`backend/src/services/ai.service.ts`)
- `getChatModel(temperature, jsonMode, maxTokens)`:
  - Primary: `ChatGroq` (`config.Groq.Model`, default `openai/gpt-oss-120b`) when `GROQ_API_KEY` is set; uses `modelKwargs: { response_format: { type: "json_object" } }` in `jsonMode`.
  - Fallback: `ChatGoogleGenerativeAI` when `GROQ_API_KEY` is absent.
- `getEmbeddingModel()`: `GoogleGenerativeAIEmbeddings` (`gemini-embedding-2`) for `deep` mode `MemoryVectorStore` retrieval.
- `parseJsonSafely<T>(rawText, fallback)`: Strips markdown fences and repairs malformed JSON locally in `<1ms` via `jsonrepair`.
- `streamCareerCoachChat(...)`:
  - `fast` mode: Passes resume text directly for ultra-low-latency streaming.
  - `deep` mode: Retrieves top-k semantic chunks from `MemoryVectorStore` (falls back to `fast` if embeddings are unavailable).
  - Prompts instruct the LLM to format output in GitHub-Flavored Markdown for `react-markdown` + `remark-gfm`.

---

## 3. Frontend Module Design

### 3.1 State Management (`frontend/src/store/useAppStore.ts`)
- Zustand store managing authentication state, active resume, resume list, career coach chat messages, `chatMode` (`"fast"` | `"deep"`), loading/error states, and API actions.

### 3.2 Key Pages & Components (`frontend/src/`)
- `CareerCoachChat.tsx`: Streams AI responses and renders assistant messages using `react-markdown` + `remark-gfm` with custom dark-theme Tailwind components (headings, lists, code blocks, tables, blockquotes, links).
- `ResumeBuilderPage.tsx`: Rich-text resume editor powered by `@blocknote/react` + `@blocknote/mantine` with PDF export via `html2pdf.js`.
- `InterviewPage.tsx` & `InterviewResultPage.tsx`: Interactive AI MCQ interview flow and score breakdown.
- `DashboardPage.tsx` & `ResumeUploader.tsx`: PDF upload, ATS score visualization, and resume history.
