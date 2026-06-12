# Inventory

A full-stack inventory management system with shopping and payment capabilities.

## Stack

- **Backend**: Spring Boot 4.0.2 (Java 21) — REST API on port 8089
- **Frontend**: React 19 + TypeScript + Vite — dev server on port 5173
- **Database**: PostgreSQL
- **Storage**: MinIO (object storage for product images)
- **Payments**: Razorpay
- **SMS**: Twilio

## Prerequisites

- Java 21
- Node.js + pnpm
- PostgreSQL running on `localhost:5432` with database `inventory`
- MinIO running on `localhost:9000` (download from https://min.io/download)

## Setup

**Backend**
```bash
cp backend/src/main/resources/application.properties.example backend/src/main/resources/application.properties
# Fill in credentials in application.properties
cd backend && ./mvnw spring-boot:run
```

**Frontend**
```bash
cp frontend/.env.example frontend/.env
# Fill in credentials in .env
cd frontend && pnpm install && pnpm dev
```

## API

The API contract is defined in `openapi/api-spec.yaml`. Both backend and frontend generate code from this spec.
