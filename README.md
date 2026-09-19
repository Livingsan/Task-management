# Liv TaskFlow - Professional Task Management System

Liv TaskFlow is a full-stack, enterprise-grade task and project management system designed to streamline team collaboration. It features an integrated AI assistant powered by Ollama (Mistral) for task breakdowns and priority analysis, a secure role-based authentication system, and a responsive Kanban board.

## 🚀 Features & System Functions

### 1. General System Functions
- **Secure Authentication**: JWT-based session management with strict environment-based secrets.
- **AI Task Assistance**: Integration with local Ollama (Mistral 7B) for generating intelligent task breakdowns and priority recommendations.
- **Project Management**: Full CRUD capabilities for projects, featuring customizable colors, icons, and progress tracking.
- **Task Management**: Responsive Kanban board (Drag-and-Drop ready design) with filtering, tagging, and subtask tracking.
- **Real-Time Notifications**: Simulated in-app notification center for deadlines and assignments.

### 2. User Functions (`ROLE_USER`)
- **Dashboard Access**: View personal tasks, upcoming deadlines, and assigned projects.
- **Task Operations**: Create, edit, comment on, and manage the status of assigned tasks.
- **Profile Management**: Update personal details and avatar.
- **AI Features**: Utilize the "✨ AI Break Down Task" and "✨ AI Analyze Priority" tools.

### 3. Admin Functions (`ROLE_ADMIN`)
- **Full Access**: All user capabilities plus unrestricted system access.
- **Admin Panel**: Dedicated dashboard to manage user accounts.
- **User Management**: View, activate/deactivate, and delete users. Change user roles (promote to Admin).
- **System Oversight**: Oversee all projects and tasks across the organization.

## 💻 Technology Stack

**Frontend:**
- React 19 with TypeScript
- Vite for fast build tooling
- Tailwind CSS 4 for utility-first styling
- Lucide React for consistent iconography
- Framer Motion for smooth micro-animations

**Backend:**
- Node.js & Express
- Mongoose (MongoDB) for robust schema-based data modeling
- JSON Web Tokens (jsonwebtoken) & bcryptjs for security and auth
- Ollama local inference integration (Mistral)

## 🔒 Security Best Practices for GitHub Upload

This repository has been audited for security before being made public:
1. **No Hardcoded Secrets**: All passwords, API keys, and JWT secrets have been removed from the source code.
2. **Environment Variables**: Sensitive configuration is managed entirely through `.env` files.
3. **.gitignore Configured**: Ensuring `.env`, `node_modules/`, and local databases are never uploaded to GitHub.
4. **Strict Enforcement**: The server will intentionally crash on startup if required secrets (`JWT_SECRET`, `DEFAULT_ADMIN_PASSWORD`) are missing, preventing insecure deployments.

## 🛠️ Installation & Setup

### Prerequisites
- Node.js (v18+)
- MongoDB (Local or Atlas)
- [Ollama](https://ollama.com/) (Optional — required only for AI features)

### 1. Clone & Install
```bash
git clone <your-github-repo-url>
cd task-management-system
npm install
```

### 2. Configure Environment Variables
```bash
cp .env.example .env
```

Open `.env` and set your values. The required variables are:

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | `3000` | Server port |
| `NODE_ENV` | No | `development` | Environment mode |
| `MONGO_URI` | No | `mongodb://127.0.0.1:27017/taskflow` | MongoDB connection string |
| `MONGO_DB_NAME` | No | `taskflow` | MongoDB database name |
| `JWT_SECRET` | **Yes** | — | Secret key for signing JWT tokens. Server will not start without this. |
| `JWT_EXPIRES_IN` | No | `24h` | JWT token expiration duration |
| `DEFAULT_ADMIN_PASSWORD` | **Yes** | — | Password for the auto-seeded admin user. Server will not start without this. |
| `OLLAMA_URL` | No | `http://localhost:11434` | Ollama API endpoint |
| `OLLAMA_MODEL` | No | `mistral` | Ollama model to use for AI features |
| `VITE_API_BASE_URL` | No | `http://localhost:3000` | API base URL for the frontend |

> **Important:** `JWT_SECRET` and `DEFAULT_ADMIN_PASSWORD` are strictly required. The server will crash on startup if either is missing.

### 3. Setup MongoDB

**Option A — Local MongoDB:**
1. [Install MongoDB Community Edition](https://www.mongodb.com/docs/manual/installation/)
2. Start the MongoDB service:
   ```bash
   # macOS (Homebrew)
   brew services start mongodb-community

   # Linux (systemd)
   sudo systemctl start mongod

   # Windows
   net start MongoDB
   ```
3. The default `MONGO_URI` (`mongodb://127.0.0.1:27017/taskflow`) will connect automatically.

**Option B — MongoDB Atlas (Cloud):**
1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Set `MONGO_URI` in `.env` to your Atlas connection string.

### 4. Setup AI (Optional)

AI features (task breakdown, priority analysis) require [Ollama](https://ollama.com/) running locally with the Mistral model:

```bash
# Install Ollama (see https://ollama.com/download)
# Then pull and start the Mistral model:
ollama pull mistral
ollama serve
```

The AI endpoints will return a `503` error with guidance if Ollama is not running. The rest of the application works without it.

### 5. Run — Development
```bash
npm run dev
```
This starts both the Express backend and the Vite frontend dev server on the configured `PORT`.

On the first run, the system auto-seeds the database with a default admin user (`admin@taskflow.dev`) using the password you set in `DEFAULT_ADMIN_PASSWORD`.

### 6. Run — Production Build
```bash
npm run build
npm start
```
- `npm run build` compiles the frontend (Vite) and bundles the backend (esbuild) into `dist/`.
- `npm start` runs the production server from `dist/server.mjs`.

### 7. Run — Docker Compose

A `docker-compose.yml` is included for containerized deployment:

```bash
# Set the required secrets in your shell environment first:
export JWT_SECRET="your-strong-secret"
export DEFAULT_ADMIN_PASSWORD="your-strong-password"

# Start all services (MongoDB, Backend, Frontend):
docker compose up --build

# Stop:
docker compose down
```

Services:
- **mongodb** — MongoDB on port `27017` with a persistent volume
- **backend** — Express API on port `3000`
- **frontend** — Vite preview on port `4173`

## 🤝 Contributing
Contributions, issues, and feature requests are welcome.

