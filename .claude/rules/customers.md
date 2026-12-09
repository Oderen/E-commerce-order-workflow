---
paths: backend/src/modules/customers/**
---

# Customers Module Query Conventions

- Simple TypeORM queries (basic `find`/`findOne` with straightforward `where`) go directly in the
  service of whichever module consumes them — don't wrap them in a repository class here. The
  customers module has no service of its own; if a query is only ever used from one other module's
  service, it belongs inlined there, not in this module.
- Complex queries (query builder, raw SQL, multi-table joins, aggregations) go in a dedicated
  `CustomerComplexQueryRepository` class in this module — in particular when a query is shared by
  more than one consuming module, keeping it here (rather than duplicated at each call site) avoids
  repeating the same query-builder logic.
- If the module has no complex queries, skip creating `CustomerComplexQueryRepository` entirely —
  don't create an empty/placeholder repository class just to have one.
