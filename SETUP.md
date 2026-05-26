# Workforce HRMS — Setup Guide

## Requirements

- Node.js 20+
- pnpm (`npm install -g pnpm`)
- MySQL 8.0+ database

## Quick Start

### 1. Install dependencies

```bash
pnpm install
```

### 2. Create the MySQL database

Open your MySQL client and run:

```sql
CREATE DATABASE workforce_hrms;
```

### 3. Set environment variables

Create a `.env` file in the project root:

```
DATABASE_URL=mysql://user:password@localhost:3306/workforce_hrms
SESSION_SECRET=any-random-secret-string
```

Replace `user` and `password` with your MySQL credentials.

### 4. Push the database schema

```bash
pnpm --filter @workspace/db run push
```

This creates all tables automatically.

### 5. Start the API server — Terminal 1

```bash
PORT=8080 pnpm --filter @workspace/api-server run dev
```

### 6. Start the frontend — Terminal 2

```bash
PORT=3000 BASE_PATH=/ pnpm --filter @workspace/workforce-hrms run dev
```

### 7. Open in browser

Go to **http://localhost:3000**

---

> **Windows users:** Replace `PORT=8080 pnpm ...` with:
> - Command Prompt: `set PORT=8080 && pnpm ...`
> - PowerShell: `$env:PORT=8080; pnpm ...`

---

## Pages

| Route | Description |
|---|---|
| `/` | Dashboard — live stats, activity feed, designation chart |
| `/workers` | Worker registry — add/edit/deactivate workers |
| `/workers/:id` | Worker detail — profile, attendance history, overtime |
| `/sites` | Site management — add/edit construction sites |
| `/attendance` | Clock-in/out panel + attendance log |
| `/overtime` | Overtime entries and settlement |

## Stack

- **Frontend:** React 19, Vite, TailwindCSS, TanStack Query, Wouter
- **Backend:** Express 5, Node.js 24, TypeScript
- **Database:** MySQL 8 + Drizzle ORM
- **Workspace:** pnpm monorepo
