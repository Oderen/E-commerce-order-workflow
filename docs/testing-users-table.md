# Testing users table

There is a list of already-created testing customers, generated from seed data. The aim of this data is to make testing smooth. The following table represents the users:

| Email               | Discount (coupon)                                                                                                          | Delivery Country                  | Currency |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | -------- |
| alice@example.com   | `GB-WELCOME10` — 10% off (any category); `GB-SOFA20` — 20% off Furniture; `GB-OLD50` — 50% off (any category, **expired**) | GB                                | GBP      |
| brendan@example.com | `IE-TECH15` — 15% off Electronics                                                                                          | IE                                | EUR      |
| elodie@example.com  | none                                                                                                                       | FR (unsupported delivery country) | EUR      |

Source: `backend/src/database/seeds/seed-data.ts`.
