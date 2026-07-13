# PM Cockpit Pro

PM Cockpit Pro is a full-stack enterprise project management and office operations platform built during Mahathi AI internship project work. It combines project lifecycle management, secure authentication, administration, document and recording workflows, audit logging, reporting, and AI-assisted governance foundations.

## Features

- JWT authentication and role-based access control
- Pending-user approval and account lifecycle controls
- Project, task, sprint, document, recording, notes, and report modules
- Administration and configuration workflows
- Audit logs and login audit logs
- Authenticated document and recording download endpoints
- Upload size, extension, and MIME validation
- Frontend module navigation for control, define, plan, execute, admin, config, and AI policies

## Tech Stack

**Frontend:** React, TypeScript, Vite, Recharts, Lucide React  
**Backend:** Node.js, Express, PostgreSQL, JWT, Helmet, CORS, Multer  
**Security:** RBAC, bcrypt password hashing, audit logging, encrypted PII helpers  
**AI:** OpenAI integration foundation for policy and governance workflows

## Project Structure

```text
project/
  backend/              Express API, routes, controllers, middleware, services
  frontend/             React TypeScript PM Cockpit UI
  database/             PostgreSQL schema
  PROJECT_STATUS_LOG.md Product/security maturity notes
```

## Local Setup

### Backend

```bash
cd backend
npm install
cp .env.example .env
npm start
```

Update `.env` with your local PostgreSQL credentials and strong secrets before running.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Security Notes

- Do not commit `.env`, uploads, runtime logs, local archives, or production secrets.
- Replace all values in `backend/.env.example` with strong local values before running.
- Uploaded documents and recordings are intentionally excluded from Git.

## Portfolio Note

This project demonstrates enterprise full-stack product architecture, secure backend API design, workflow modeling, admin operations, auditability, and professional project documentation.
