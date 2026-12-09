---
paths: backend/src/modules/products/**
---

# Products Module Query Conventions

- Simple TypeORM queries (basic `find`/`findAndCount`/`findOne` with straightforward `where`/`order`/
  `take`/`skip`) go directly in `products.service.ts` — don't wrap them in a repository class.
- Complex queries (query builder, raw SQL, multi-table joins, aggregations) go in a dedicated
  `ProductComplexQueryRepository` class.
- If the module has no complex queries, skip creating `ProductComplexQueryRepository` entirely — don't
  create an empty/placeholder repository class just to have one.
