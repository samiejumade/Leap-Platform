# 🎓 MetaLearn Certificate Platform

A production-grade blockchain certificate issuance and verification platform for online courses.

## Tech Stack

| Layer          | Technology                            |
| -------------- | ------------------------------------- |
| Frontend       | Next.js 14, React, TailwindCSS, Axios |
| Backend        | Node.js, NestJS, TypeORM              |
| Blockchain     | Hyperledger Besu, Solidity, ethers.js |
| Storage        | IPFS via Pinata                       |
| Database       | PostgreSQL                            |
| Infrastructure | Docker, Docker Compose                |

## Quick Start

### Prerequisites

- Node.js ≥ 20
- Docker & Docker Compose
- PostgreSQL (or use Docker)

### 1. Clone & Install

```bash
git clone <repo-url>
cd metalearn-certificate-platform
cp .env.example .env
# Fill in your .env values
npm install
```

### 2. Start Infrastructure

```bash
# Start PostgreSQL + Redis + Kafka + IPFS
npm run docker:up

# Start Hyperledger Besu network
npm run docker:besu
```

### 3. Apply Database Schema

```bash
npm run db:migrate
```

### 4. Deploy Smart Contracts

```bash
npm run deploy:contracts
# Copy the deployed contract address to CERTIFICATE_REGISTRY_ADDRESS in .env
```

### 5. Start Development Servers

```bash
# Terminal 1 — Backend
npm run dev:backend

# Terminal 2 — Frontend
npm run dev:frontend
```

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001/api/v1
- **API Docs (Swagger)**: http://localhost:3001/api/docs
- **Kafka UI**: http://localhost:8090
- **Besu Explorer**: http://localhost:25000

## Project Structure

```
metalearn-certificate-platform/
├── apps/
│   ├── backend/          # NestJS API (8 modules)
│   └── frontend/         # Next.js 14 App Router
├── smart-contracts/      # Solidity + Hardhat
├── infrastructure/
│   └── docker/           # Docker Compose configs
├── database/
│   └── schema.sql        # PostgreSQL DDL
└── .env.example
```

## Core Flow

```
Student completes course → course.completed event
  → Certificate Service: generate PDF
  → Upload to IPFS (Pinata) → get CID
  → Sign blockchain TX → store on Besu
  → Save metadata to PostgreSQL
  → Email student with certificate link
```

## API Documentation

Full Swagger UI available at `/api/docs` when backend is running.

## Certificate Verification

Any certificate can be publicly verified (no login required):

- UI: `http://localhost:3000/verify/{certificateId}`
- API: `GET http://localhost:3001/api/v1/certificates/verify/{certificateId}`
