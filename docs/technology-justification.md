# Technology Justifications

## Backend

**Stack**: Node.js and TypeScript
**Description**: skipped (defined by the task)

## Frontend

**Stack**: React
**Description**: skipped (defined by the task)

## Database

**Stack**: PostgreSQL, TypeORM
**Description**:

The data is structured according to the relational-based approach. This is because the relational model fits more naturally with the given business requirements, for the following reasons:

### Why relation model

- The data is interconnected. An order references a customer, order items reference products with quantities, money/VAT calculations depend on consistent joins across customer → order → line items → product;
- Normalization. Although you can normalize data in both document and relational models, the latter is better designed for the normalization process. This lets you avoid inconsistency risk, reduce disk space, and increase maintainability;
- In the current task, usual operations can include "list orders for customer X", "sum revenue by status", and "find orders still pending after 10 minutes" for the expiry worker. Those are exactly the access patterns relational databases and SQL are built for — joins, aggregates, indexed range queries on status/timestamps. Document models require more effort in handling these operations, which increases complexity.

### Why PostgreSQL

- It was built specifically on ACID principles. That's why it is a handy tool for creating consistent and reliable operations, such as money-related operations.
- It compensates for a weak point of the relational model. PostgreSQL supports the JSONB format, which helps compensate for the lesser flexibility (in comparison to the document model) of the relational schema. This also helps create denormalizations more easily.
- It has a lot of advanced tools which can be useful in the future. Due to the high variety of useful tools, PostgreSQL often makes it easy to add new features on top of existing ones in the future.

### Why TypeORM

This ORM covers all the requirements the task describes. Also, it makes the project more maintainable, as this technology is well-known among developers.
