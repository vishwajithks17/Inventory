# OpenAPI Specification

This directory contains the shared OpenAPI specification for the e-commerce application, used by both backend and frontend.

## File Structure

- `api-spec.yaml` - OpenAPI 3.0.3 specification defining all API endpoints, request/response models, and authentication

## Backend Usage

The backend (Spring Boot) uses this spec to generate:
- API interfaces in `com.example.template.api` package
- Model classes (DTOs) in `com.example.template.api.model` package with Lombok annotations (@Data, @Builder, @AllArgsConstructor)

The generation is configured in `template/pom.xml` using the `openapi-generator-maven-plugin` and runs automatically during the Maven build process.

**Backend Configuration:**
```xml
<inputSpec>${project.basedir}/../openapi/api-spec.yaml</inputSpec>
```

Generated files are placed in: `template/target/generated-sources/openapi/`

## Frontend Usage

The frontend can use this spec to generate TypeScript types and API client code.

**Recommended Setup for React + TypeScript:**

1. Install OpenAPI generator:
```bash
cd template-frontend
pnpm add -D @openapitools/openapi-generator-cli
```

2. Add generation script to `package.json`:
```json
{
  "scripts": {
    "generate-api": "openapi-generator-cli generate -i ../openapi/api-spec.yaml -g typescript-axios -o src/api"
  }
}
```

3. Run the generator:
```bash
pnpm run generate-api
```

## API Overview

### Authentication
- JWT bearer token authentication
- OTP-based login via SMS

### Endpoints

**Auth API** (no authentication required):
- `POST /auth/send-otp` - Send OTP to phone number
- `POST /auth/login` - Login with phone number and OTP
- `POST /auth/register` - Register new user

**Admin API** (requires ADMIN role):
- `GET /admin/inventory` - Get all inventory items
- `POST /admin/inventory` - Upload inventory from CSV

**Customer API** (requires USER role):
- `GET /customer/items` - Get available items
- `GET /customer/cart` - Get user's cart
- `PUT /customer/cart` - Add item to cart
- `POST /customer/checkout` - Checkout cart
- `POST /customer/confirm` - Confirm payment
- `GET /customer/track` - Track purchase

## Making Changes

1. Edit `api-spec.yaml` with your API changes
2. Backend: Run `mvn compile` to regenerate Java models
3. Frontend: Run `pnpm run generate-api` to regenerate TypeScript types

## Important Notes

- The spec contains test Razorpay keys - never commit production secrets
- Keep the spec synchronized when adding/modifying endpoints
- Generated code should not be manually edited - modify the spec instead
