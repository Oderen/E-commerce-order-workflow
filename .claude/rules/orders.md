---
paths: backend/src/modules/orders/**
---

# Orders Module Query Conventions

- Simple TypeORM queries (basic `find`/`findOne`/`save` with straightforward `where`/`order`/`take`/
  `skip`) go directly in `orders.service.ts` — don't wrap them in a repository class.
- Complex queries (query builder, raw SQL, multi-table joins, aggregations) go in a dedicated
  `OrderComplexQueryRepository` class.
- If the module has no complex queries, skip creating `OrderComplexQueryRepository` entirely — don't
  create an empty/placeholder repository class just to have one.
