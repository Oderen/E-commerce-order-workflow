# Testing Strategy

According to the task description, the main point is to showcase the testing choice and approach. Therefore, in order to avoid unnecessary complexity, the testing strategy will cover only critical parts of business logic with unit tests.

More explicitly, these are Vitest unit tests covering the **pure functions** in `orders/helpers/` (pricing, coupon-eligibility, payment expiry/transitions, supported countries) — no Express, no TypeORM, no database involved.

Service-layer/HTTP-layer code, concurrency-sensitive locking, and email transport/rendering are
deliberately left out here, since they require investment beyond unit-testing pure functions and are therefore out of scope.
