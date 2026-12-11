# High-Level Architecture Diagram (Local vs Production)

![High-level architecture diagram](images/high-level-brief-infra.png)

## Local

The local implementation runs the API and background jobs inside a single Node.js process against one Postgres instance. More explicitly, the API layer (Express routes/controllers/services for products and orders), Postgres as the single data store, and both background jobs (`order-expiry`, `send-pending-emails`) — but running as `setInterval` loops inside the same Node.js process as the API, not as separate worker processes.

The application also showcases an initial production-like setup in the local environment by adding metrics and logging.

**Simulated:**

- The payment provider (two buttons that force a success/failure outcome);
- Email provider (`SimulatedEmailTransport`, which randomly fails at a configured rate to exercise retry/backoff and dead-lettering, instead of calling a real transactional-email API);
- Refund confirmation email (simulated synchronously — just logs the action of the refund);

## Production

There are a lot of things to improve here. What can be done also depends on what type of architecture the business is ready to support: monolith, microservices or event-driven. I will assume that it will be a monolith architecture and will focus only on the main improvements.

**Improvements:**

1. Move `setInterval` loops out of the Node.js process into a separate process/instance.

As mentioned in [`notes-and-comments.md`](docs/notes-and-comments.md#note-5-1) the local decision has certain limitations. In order to eliminate them it is recommended to make handling background tasks independent and move them into a separate process/instance. The main application can produce events/tasks and background workers will consume and handle them. Tools such as RabbitMQ or BullMQ+Redis can be used to achieve this goal.

Also, in order to be able to scale background workers, there is a need to add distributed locks so that multiple instances will not handle the same event/task twice.

2. Add caching

Caching will allow the application to spend fewer resources on extra database queries, thus increasing its performance and response time.

3. Add a load balancer

A load balancer in front of multiple stateless API instances will allow traffic to be redirected across different servers, which will increase the scalability of the system. Also, the load balancer can serve as a gateway that can validate some requests.

4. Add observability and monitoring infrastructure

Although metrics and logs are added in the local application, there is still a lot of work to be done here. There is a need to create centralized log aggregation beyond local JSON logs. For example, collect and store metrics (e.g. via Prometheus) and collect and store logs (e.g. via Promtail and Loki), and display them in a visualization tool (e.g. Grafana).

The logging itself can also be improved by adding additional monitoring fields, and securing logs from displaying various vulnerable data, such as authentication and authorization tokens, passwords, etc.

5. Add real payment and email providers

Of course, the production setup will need to have real payment and email providers. In the context of payment, there will need to be additional infrastructure added with webhook and idempotency handling, a new schema, and much more.

6. Review application security

- Application needs authentication and authorization
- Rate limiting / abuse protection at the gateway or app layer
- Secrets management (env vars → a vault/secrets manager, not .env files)
- Input sanitization beyond Zod validation (e.g., SQL injection is mitigated by TypeORM, but worth stating explicitly)

7. Improve reliability & data

- Make database backups, point-in-time recovery, and a replication/failover strategy (currently single Postgres instance = single point of failure)
- Read replicas if read traffic (product browsing) grows faster than writes
- Connection pooling (PgBouncer) once multiple app instances exist

8. Deployment / operability

- Add CI/CD pipeline (build, test, migrate, deploy)
- Database migration strategy in CI (how migration:run fits into deploys safely — e.g. run before new version is live)

Finishing the main points above will make the system more reliable, scalable and maintainable. However, there are a lot of other questions opened. Their solutions will depend on business capabilities, prioritizations, plans, etc. As this is out of scope, I will skip them.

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
