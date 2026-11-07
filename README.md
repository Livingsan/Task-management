# Liv TaskFlow: AI-Powered Task & Project Management System

A full-stack task and project management application designed to streamline productivity and team collaboration. Liv TaskFlow combines a modern React interface, an Express.js backend, MongoDB data storage, role-based authentication, and locally hosted AI capabilities through Ollama (Mistral) for intelligent task breakdown and priority analysis.


---

---

## Preview

<div align="center">
  <img src="./docs/images/dashboard.png" alt="Liv TaskFlow Dashboard" width="850" style="max-width: 100%; height: auto;">
  <p><em>Liv TaskFlow — AI-powered task and project management dashboard</em></p>
</div>

---

## Features

### 📊 User & Project Management
- **Interactive Dashboard:** View personal tasks, upcoming deadlines, assigned projects, and productivity information.
- **Project Management:** Create, update, and delete projects with customizable colors, icons, and progress tracking.
- **Project Organization:** Organize projects through a structured project grid.
- **Profile Management:** Update personal information and profile avatars.

### 📋 Task Management & Collaboration
- **Kanban Board:** Organize and manage tasks through a responsive Kanban interface.
- **Task Operations:** Create, edit, comment on, and update task statuses.
- **Task Organization:** Filter tasks, manage tags, and track subtasks.
- **Notifications:** Receive in-app notifications for task assignments and upcoming deadlines.

### 🤖 AI-Powered Task Assistance
- **AI Task Breakdown:** Generate structured subtasks from task descriptions.
- **AI Priority Analysis:** Receive AI-generated recommendations to help prioritize tasks.
- **Local AI Integration:** Use Ollama with the Mistral 7B model for locally hosted AI inference.

### 🔐 Administration & Security
- **Secure Authentication:** JWT-based authentication with bcrypt password hashing.
- **Role-Based Access Control:** Separate application permissions for `ROLE_USER` and `ROLE_ADMIN`.
- **Admin Dashboard:** Dedicated administrative interface for system management.
- **User Management:** View, activate, deactivate, delete, and manage user roles.
- **System Oversight:** Administrators can oversee projects and tasks across the application.

---
---

## Screenshots

<div align="center">
  <img src="./docs/images/dashboard.png" alt="Liv TaskFlow dashboard" width="600" style="max-width: 100%; height: auto;">
  <p><em>Liv TaskFlow dashboard overview</em></p>
</div>

<div align="center">
  <img src="./docs/images/kanban_board.png" alt="Liv TaskFlow Kanban board" width="750" style="max-width: 100%; height: auto;">
  <p><em>Kanban board for tracking tasks across workflow stages</em></p>
</div>

<div align="center">
  <img src="./docs/images/projects_grid.png" alt="Liv TaskFlow projects grid" width="750" style="max-width: 100%; height: auto;">
  <p><em>Project overview with status, progress, and team details</em></p>
</div>

<div align="center">
  <img src="./docs/images/admin_panel.png" alt="Liv TaskFlow administration panel" width="750" style="max-width: 100%; height: auto;">
  <p><em>Administration panel with anonymized account details</em></p>
</div>

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript, Vite |
| **Styling & UI** | Tailwind CSS 4, Lucide React |
| **Backend API** | Node.js, Express.js |
| **Database** | MongoDB, Mongoose |
| **Authentication** | JSON Web Tokens (JWT), bcryptjs |
| **AI Runtime & Model** | Ollama, Mistral 7B |
| **Build Tools** | Vite, esbuild |
| **Containerization** | Docker, Docker Compose |

---

## Getting Started

### Prerequisites

Install the following software before running the application:

- [Node.js 20.19+ or 22.12+](https://nodejs.org/) and npm
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) or MongoDB Atlas
- [Ollama](https://ollama.com/) (Optional — required for AI features)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Optional — for containerized setup)

### Installation

**1. Clone the Repository**

```bash
git clone https://github.com/Livingsan/Task-management.git
cd Task-management
```

**2. Install Dependencies**

```bash
npm install
```

**3. Configure Environment Variables**

Create a local `.env` file using the provided `.env.example` template:

```bash
cp .env.example .env
```

Configure the required values:

```env
PORT=3000
NODE_ENV=development

MONGO_URI=mongodb://127.0.0.1:27017/taskflow
MONGO_DB_NAME=taskflow

JWT_SECRET=replace_with_a_unique_secret
JWT_EXPIRES_IN=24h

DEFAULT_ADMIN_PASSWORD=replace_with_a_unique_admin_password

# Required for Docker Compose; not needed for local MongoDB without authentication.
MONGO_ROOT_USERNAME=taskflow_root
MONGO_ROOT_PASSWORD=replace_with_a_unique_root_password
MONGO_APP_USERNAME=taskflow_app
MONGO_APP_PASSWORD=replace_with_a_unique_app_password

OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=mistral
```

> **Important:** `JWT_SECRET` and `DEFAULT_ADMIN_PASSWORD` are required for server startup. Replace the example values with strong, unique secrets. Never commit your actual `.env` file or credentials to GitHub.

Generate secrets locally, for example:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Use separate values for every credential.

**4. Set Up MongoDB**

Start your local MongoDB service or configure `MONGO_URI` with your MongoDB Atlas connection string.

The application uses the `taskflow` database by default.

**5. Configure AI Features (Optional)**

Install Ollama and download the Mistral model:

```bash
ollama pull mistral
```

Start the Ollama service:

```bash
ollama serve
```

The AI task breakdown and priority analysis features require Ollama to be running locally. The core application can operate without AI features.

---

## Running the Application

### Development Mode

Start the application:

```bash
npm run dev
```

This starts the Express backend with the Vite development middleware.

On the first run, the application automatically seeds an empty database with a default administrator account:

```text
Email: admin@example.test
Password: The value configured in DEFAULT_ADMIN_PASSWORD
```

The other seeded sample accounts receive independently generated random passwords and are not intended for login.

### Production Build

Build the application:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

The production build compiles the frontend and bundles the backend into the `dist/` directory.

### Docker Setup (Optional)

Create `.env` from `.env.example`, replace every Docker credential and application secret with a unique value, then run:

```bash
docker compose up --build
```

Stop the containers:

```bash
docker compose down
```

Compose starts MongoDB with authentication enabled, creates a least-privilege application user on first database initialization, and only publishes MongoDB on the host loopback interface.

The backend serves the API on port `3000`; the Nginx frontend serves the built UI on port `4173` and proxies API requests to the backend.

> **Database Upgrade Note:** The MongoDB initialization script only runs for a new data volume. Existing unauthenticated MongoDB volumes need a planned user-creation migration before upgrading. Do not remove the data volume to work around this.

---

## Project Structure

```text
Task-management/
│
├── src/
│   ├── components/           # React UI components
│   ├── contexts/             # React contexts
│   ├── server/               # Express handlers, auth, models, and database access
│   ├── App.tsx
│   └── server.ts
│
├── docker/                   # MongoDB initialization
├── backend/                  # Production Dockerfile
├── frontend/                 # Nginx frontend container
├── .env.example
├── docker-compose.yml
├── package.json
└── README.md
```

---

## Environment Configuration

The application uses environment variables to manage configuration and sensitive information.

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Backend server port |
| `NODE_ENV` | No | Application environment |
| `MONGO_URI` | No | MongoDB connection string |
| `MONGO_DB_NAME` | No | MongoDB database name |
| `JWT_SECRET` | Yes | Secret key for signing JWT tokens |
| `JWT_EXPIRES_IN` | No | JWT token expiration duration |
| `DEFAULT_ADMIN_PASSWORD` | Yes | Initial administrator account password |
| `MONGO_USERNAME` | Docker only | Least-privilege application database username |
| `MONGO_PASSWORD` | Docker only | Application database password |
| `MONGO_AUTH_SOURCE` | Docker only | MongoDB authentication database |
| `MONGO_ROOT_USERNAME` | Docker Compose only | MongoDB bootstrap administrator username |
| `MONGO_ROOT_PASSWORD` | Docker Compose only | MongoDB bootstrap administrator password |
| `OLLAMA_URL` | No | Local Ollama API endpoint |
| `OLLAMA_MODEL` | No | AI model used for task assistance |

---

## License & Disclaimer

This repository is published for **portfolio and educational purposes**.

No license is currently granted for redistribution, modification, or commercial use. All rights are reserved by the author.

AI-generated task breakdowns and priority recommendations are suggestions and should be reviewed by users before being applied to actual project workflows.

## Author

**LIVINGSAN**