# 🕹️ Alias Game

A backend service for the **Alias Game**, built with **NestJS**, **MongoDB**, **Redis**, and **WebSockets**.  
It powers user authentication, multiplayer rooms, chat, and live game sessions — all in real time.

👉 **Live App:** [https://wondrous-tarsier-b9246a.netlify.app/main](https://wondrous-tarsier-b9246a.netlify.app/main)

---

## 📘 Table of Contents

- [Getting Started](#getting-started)
  - [Installation](#installation)
- [API Documentation (Swagger)](#api-documentation-swagger)
  - [Access the Docs](#access-the-docs)
  - [Deployed Applications](#deployed-applications)
- [Project Structure](#project-structure)
- [Running Tests](#running-tests)
- [Environment Variables](#environment-variables)
- [Tech Stack](#tech-stack)
- [Development Workflow](#development-workflow)
- [Contributing Guide](./CONTRIBUTING.md)

## Getting Started

### Installation

```bash
npm install

Run the app

npm run start:dev


npm run start:prod

The API will be available at:
	http://localhost:3000
```

## API Documentation (Swagger)

This project includes built-in Swagger (OpenAPI) documentation for all endpoints.

### Access the Docs

- **Local:** [http://localhost:3000/api/docs](http://localhost:3000/api/docs)
- **Production (API):** [https://alias-game-q2g6.onrender.com/api/docs](https://alias-game-q2g6.onrender.com/api/docs)

### Swagger provides:

    •	Interactive API explorer (try endpoints directly)
    •	Request & response schemas
    •	Authentication and error details
    •	Auto-updated documentation synced with code

### Deployed Applications

| Environment                | URL                                                                                                  |
| -------------------------- | ---------------------------------------------------------------------------------------------------- |
| **Frontend (Netlify)**     | [https://wondrous-tarsier-b9246a.netlify.app/main](https://wondrous-tarsier-b9246a.netlify.app/main) |
| **Backend (Render - AWS)** | [https://alias-game-q2g6.onrender.com](https://alias-game-q2g6.onrender.com)                         |
| **Swagger Docs**           | [https://alias-game-q2g6.onrender.com/api/docs](https://alias-game-q2g6.onrender.com/api/docs)       |

⸻

### Project Structure

```
src/
├── modules/
│ ├── auth/ 		# Authentication & JWT strategies
│ ├── users/		# User management
│ ├── chat/			# Real-time chat via Socket.IO
│ ├── room/ 		# Game room management
│ ├── game/     	# Core game logic & scoring
│ └── words/    	# Word generation & similarity
│
├── infra/
│ └── database/ 	# Mongoose schemas & models
│
├── main.ts 		# App entry point
└── app.module.ts 	# Root NestJS module
```

⸻

### Running Tests

```
#unit + integration tests
npm test

# watch mode
npm run test:watch

# coverage report
npm run test:cov

```

⸻

### Environment Variables

Create a .env file in the project root with the following values:

```
# Server

NODE_ENV=development
PORT=3000
API_PORT=3000

# Frontend (Client)

FRONTEND_URL=http://localhost:5173/

# Auth

JWT_SECRET=super-secret-change-me
JWT_EXPIRES=900
JWT_REFRESH_EXPIRES=7

# MongoDB

MONGO_HOST=localhost
MONGO_PORT=27017
MONGO_DB_NAME=alias
MONGO_URI=mongodb://mongo:27017/alias

# Redis

REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_URL=redis://redis:6379

# Cloudinary

CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_URL=

```

⸻

### Tech Stack

    • NestJS — Progressive Node.js framework
    • MongoDB + Mongoose — Data persistence layer
    • Redis — Real-time session & caching
    • Socket.IO — Real-time WebSocket connections
    • JWT — Secure authentication
    • Swagger — Auto-generated REST documentation
    • Docker — Containerized local dev & CI/CD

### Development Workflow

#### 1. Create or switch to a feature branch:

```
git checkout -b feature/awesome-feature
```

#### 2. Push changes and open a PR to develop.

#### 3. After review, merge into main for production deployment.

⸻

### Contributing Guide

#### Branches

##### Create a feature branch from develop:

	•	feature/<short-slug> — new features
	•	fix/<short-slug> — bug fixes
	•	chore/<short-slug> — tooling/infrastructure

Examples:

	•	feature/jwt-refresh-rotation
	•	fix/room-joining-bug
	•	chore/docker-healthcheck

⸻

#### Commits (Conventional)

##### Follow conventional commit prefixes:

	•	feat: — new features
	•	fix: — bug fixes
	•	chore: — maintenance tasks
	•	docs: — documentation
	•	refactor: — non-breaking code improvements
	•	test: — testing additions or fixes

Examples:

	•	feat: add refresh token rotation (auth)
	•	fix: prevent double joining (room)
	•	chore: add test coverage upload (ci)

⸻

##### Pull Requests
	•	Link the related issue: Closes #123
	•	Fill in the PR template
	•	Keep PRs small & focused
	•	Require 1 approval + CI green (lint + tests)