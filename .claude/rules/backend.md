---
paths:
  - "../../backend/**/*.ts"
---

# Express.js + TypeScript Standards

## 1. Architecture & Layering

- **Routes (`*.routes.ts`):** Define Express `Router` paths and attach middleware only. Never put handler logic inline in route files.
- **Controllers (`*.controller.ts`):** Extract validated inputs from `req`, call one service method, and send the HTTP response. Never access the database or ORM directly in controllers.
- **Services (`*.service.ts`):** Own all business logic. Services accept plain typed DTOs and return domain objects—never pass Express `req` or `res` into a service.
- **Repositories (`*.repository.ts`):** Encapsulate all database queries.

## 2. Request Validation & Typing

- **Never trust unvalidated `req` fields:** Validate `req.body`, `req.query`, and `req.params` at the route/controller boundary using schema validation (e.g., Zod) before touching business logic.
- **Avoid global `Express.Request` mutation hacks:** If middleware attaches auth/context data, define explicit typed helpers or narrow the request type cleanly rather than scattering `as any` casts.
- **Controller signatures:** Type handlers explicitly (`Request`, `Response`, `NextFunction`) and avoid returning values from `res.json(...)` unless `return;` is used purely for early exit.

## 3. Async Control Flow & Error Handling

- **Async propagation:** On Express 4, wrap async route handlers (or use an `asyncHandler` wrapper) so rejected promises always reach `next(err)`. On Express 5, let rejected promises bubble naturally to the error middleware.
- **Domain errors:** Throw custom `AppError` subclasses (with `statusCode`, `code`, and `isOperational`) from services instead of calling `res.status(4xx)` inside business logic.
- **Centralized error middleware:** Handle all error formatting in a single `(err: unknown, req: Request, res: Response, next: NextFunction)` middleware registered last in `app.ts`. Never expose `err.stack` or raw DB errors in production responses.

## 4. Security & Operational Hygiene

- **App vs. Server split:** Export the configured Express `app` from `app.ts` and call `app.listen()` only in `server.ts` so integration tests (e.g., Supertest) can import `app` without binding a port.
- **No `console.log`:** Use the structured application logger with request/correlation IDs.
- **Graceful shutdown:** Handle `SIGTERM`/`SIGINT` in `server.ts` to close the HTTP server and database connections cleanly.
