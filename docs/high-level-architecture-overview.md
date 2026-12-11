# High-Level Architecture Diagram (Local vs Production)

![High-level architecture diagram](images/high-level-brief-infra.png)

## Local

The API and both background jobs (`order-expiry`, `send-pending-emails`) run as `setInterval` loops inside a single Node.js process, against a single Postgres instance — not as separate worker processes. Metrics and logging are included to preview a production-like setup.

**Simulated:**

- Payment provider (two buttons that force a success/failure outcome);
- Email provider (`SimulatedEmailTransport`, which randomly fails at a configured rate to exercise retry/backoff and dead-lettering);
- Refund confirmation email (synchronous — just logs the refund action).

## Production

The actual solutions between monolith/microservices/event-driven depends on business capabilities.
I would assume that this is an MVP proejct and it is okay to use monolith architecture. Here are the main improvements:

1. **Move background jobs out of the API process** — the in-process `setInterval` loops have limitations (see [`notes-and-comments.md`](docs/notes-and-comments.md#note-5-1)). A message broker (RabbitMQ or BullMQ+Redis) would let the API produce events/tasks for independent background workers to consume, with distributed locks so scaled-out workers don't double-handle the same task.
2. **Add caching** (e.g. Redis) to cut DB load and improve response times for frequently-read, rarely-changed data.
3. **Add a load balancer** in front of multiple stateless API instances for scalability and request validation at the gateway.
4. **Add observability infrastructure** — centralized log aggregation and metrics storage/visualization (e.g. Prometheus + Promtail/Loki + Grafana) beyond local JSON logs, plus redacting sensitive fields (tokens, passwords) from logs.
5. **Add real payment and email providers** — payment needs various additions, such as webhook handling, idempotency, supporting schema etc.
6. **Review application security** — authentication/authorization, rate limiting/abuse protection, secrets management (vault vs `.env`), and input sanitization beyond Zod (TypeORM already mitigates SQL injection).
7. **Improve reliability & data** — database backups/PITR/replication (single Postgres instance is currently a single point of failure), read replicas if read traffic outgrows writes, connection pooling (PgBouncer) once multiple app instances exist.
8. **Deployment/operability** — CI/CD pipeline (build, test, migrate, deploy) and a safe migration strategy for deploys.

Other questions remain open; their resolution depends on business priorities and is out of scope here.

## Overall picture

```mermaid
flowchart TB
    Browser["React SPA"]
    LB["Load Balancer<br/>TLS, routing, rate limiting"]
    API["API instances (N)<br/>products, orders, quote, payments, refunds"]
    Cache["Redis cache<br/>product catalog reads"]
    DB["Postgres<br/>primary + read replica"]
    Queue["Message broker<br/>RabbitMQ / Redis+BullMQ"]
    Workers["Background workers<br/>order-expiry, email-sender"]
    Payment["Payment provider"]
    EmailProvider["Email provider"]
    Observability["Prometheus + Loki → Grafana<br/>metrics & logs"]

    Browser -->|HTTPS| LB --> API
    API <--> Cache
    API <--> DB
    API -->|initiate payment| Payment
    Payment -->|webhook: outcome| LB
    API -->|enqueue jobs| Queue --> Workers
    Workers <--> DB
    Workers -->|send email| EmailProvider
    API -.->|metrics/logs| Observability
    Workers -.->|metrics/logs| Observability
```

**Component responsibilities:**

| Component          | Responsibility                                                                                                    |
| ------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Load Balancer      | routes requests across API instances, receives payment-provider webhooks                                          |
| API instances (N)  | Stateless Express app: product browsing, quoting, order creation, payment/refund endpoints                        |
| Redis cache        | Reduces DB load for frequently-read, rarely-changed data (product catalog)                                        |
| Postgres           | Single source of truth for orders/customers/products; primary for writes, replica for reads                       |
| Message broker     | Decouples the API from background work; durable queue for expiry/email/refund jobs                                |
| Background workers | Expire unpaid orders after 10 min (releasing stock) and send confirmation/refund emails with retry/dead-lettering |
| Payment provider   | External system that authorizes/captures payment and reports the outcome back via webhook                         |
| Email provider     | External system that delivers confirmation/refund emails                                                          |
| Observability      | Prometheus/Loki collect metrics and logs from the API and workers; Grafana visualizes both                        |

**Communication/data flows:**

1. The browser talks to the API exclusively through the load balancer over HTTPS.
2. API instances are stateless and interchangeable, enabling horizontal scaling behind the load balancer.
3. API instances read/write Redis and Postgres directly for product and order data.
4. Order creation, payment outcome, and refund requests enqueue jobs onto the broker instead of doing the work inline — the direct production fix for the local `setInterval`-in-process limitation (see [`notes-and-comments.md`](notes-and-comments.md#note-5) note 5).
5. Workers run as separate processes, consume jobs independently, and write results back to Postgres — a worker crash no longer takes down the API, and workers scale independently of it.
6. The payment provider calls back into the system via a webhook (through the load balancer) rather than the API polling for payment status.
7. The API and workers emit metrics/logs to the observability stack.
