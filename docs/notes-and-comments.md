# Notes and Comments

## Business requirements (assumptions/notes)

### 7.1. Order Creation

#### Note 1

The task requires browsing products and creating an order. It also requires calculating the discount and VAT price for the selected orders. In order to provide a good UX for both of these requirements, we need to add a shopping cart as an intermediate step between product choosing and order creation. Thus, customers will be able to smoothly manage the quantity of products and review prices before order creation.

#### Note 2

Although, according to the task description, customer authentication is out of scope, the business still requires minor authentication. Business requirements:
`If a customer with the provided email address does not exist, the order cannot be created` and `Orders are currently supported in the United Kingdom and Ireland`, `It should be possible to ... view a list of previously created orders ...`.

In order to validate whether a customer's email exists, you have to have an existing list of emails. As the whole authentication flow is out of scope, I am adding a minimum authentication step for email validation.

Regarding the country support check, there is no clear requirement on how the country code must be obtained from the customer. Based on the `customer.deliveryCountry` schema description, the country code must be obtained during registration. As registration is out of scope, I will assume that for this task it will be enough to create a pre-stored list of customers with already defined country codes.

Regarding the order review, it also requires authentication in order to define customer ownership and which orders exactly to list. As a result, there is again a need for pre-defined users.

##### Existing Table of testing users

There is a list of already-created testing customers, generated from seed data. The aim of this data is to make testing smooth. The following table represents the users:

| Email               | Discount (coupon)                                                                                                          | Delivery Country                  | Currency |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | -------- |
| alice@example.com   | `GB-WELCOME10` — 10% off (any category); `GB-SOFA20` — 20% off Furniture; `GB-OLD50` — 50% off (any category, **expired**) | GB                                | GBP      |
| brendan@example.com | `IE-TECH15` — 15% off Electronics                                                                                          | IE                                | EUR      |
| elodie@example.com  | none                                                                                                                       | FR (unsupported delivery country) | EUR      |

Source: `backend/src/database/seeds/seed-data.ts`.

#### Note 3

According to the `customer.discountCoupons` entity, I assume that the coupon must belong to a customer or customers. This means that it will be valid for one user or users, and invalid for others.

#### Note 4

Despite the task description stating `Existing customers and products are provided as initial data, which you can use to seed your database.`, I did not receive any seed data, so I generated my own.

#### Note 5

Based on the `discount-coupon.category` entity, I assume that the coupon must be applicable only to some categories.

#### Note 6

Assume that after expiration, the item must be released from stock and `order.abandontOrderCount` must decrease.

### 7.2. Order Payments

#### Note 1

As the main point is only to simulate a payment, I assume it will be enough to add 2 buttons for simulating successful and unsuccessful payments.

#### Note 2

I will assume that a failed payment is retryable and an order is payable whenever `status === pending` and `paymentStatus` is `pending` or `failed`. A successful simulated payment also moves the order's `status` from `pending` to `confirmed`.

#### Note 3

As authentication/access checks are out of scope for this task, I assume I don't need to add ownership/auth checks during payment.

#### Note 4

Due to the task description, I will assume that there is no need to create a separate service and simulate webhook handling.

#### Note 5

As there is no need to integrate third-party libraries, I decided to implement a simple scheduler inside the application process. The simple version can be implemented either via cron or via an ordinary setInterval approach. I chose to go with the second one, as it naturally aligns with the next order confirmation requirements. You can send the email as a background job so as not to block other execution.

It showcases the understanding of the background tasks and does not introduce unnecessary complexity. However, there are limitations of this approach:

1. If the Node.js process crashes, the background task also stops working;
2. Background tasks take resources from the main thread in the Node.js process;
3. If background tasks crash, they can also crash the whole process.

In production, I would move background tasks out of the main process. It can be done via Redis+BullMQ or RabbitMQ tools. Thus, it will eliminate the 3 issues described above and will run independently. Also, later these background tasks can be run on demand in a cloud environment, e.g. in AWS Lambda.

### 7.3. Order Confirmation

#### Note 1: Email Flow

During successful payment processing, only a new `email_notifications` record will be created. The actual email sending will happen in the background. Thus, the email sending operation will not block the payment processing.

##### Email flow: Short explanation

Payment is successful --> create `email_notifications` record --> background process picks up pending email record --> send email --> (optional) if sending fails try again.

##### Email flow: Wide explanation

1. Trigger — `OrdersService.simulatePayment` (`orders.service.ts`)
   When a simulated payment outcome resolves to `PaymentStatus.PAID`, inside the same DB transaction that updates the order's status, it calls `emailNotificationService.enqueueOrderConfirmation`. If the outcome isn't `PAID`, nothing is enqueued.

2. Enqueue — `EmailNotificationService.enqueueOrderConfirmation` (`notifications.service.ts`)
   Creates an `EmailNotification` row and saves it via the same manager/transaction as the payment update.

3. Registering Background job — `registerSendPendingEmailsJob` (`jobs/send-pending-emails.job.ts`)

Registered on the generic scheduler, where each tick calls `emailService.sendPendingEmails(batchSize)` and records duration/outcome metrics and logs. Skipped entirely if `ENV_VARS.email.sendEnabled` is `false`. The interval is configured by `ENV_VARS.email.sendIntervalMs`.

4. Claim — `EmailService.claimNextPendingEmail` (`email.service.ts`)
   In its own transaction, uses raw SQL with `FOR UPDATE SKIP LOCKED` (`EmailNotificationComplexQueryRepository.claimNextPendingEmailId`) to atomically grab one due, pending notification — letting multiple workers run safely in parallel.

5. Send and record outcome — `EmailService.sendAndRecordOutcome`
   With no transaction open, renders the email (`renderOrderConfirmationEmail`) and calls `emailTransport.send(...)`. The transport is `SimulatedEmailTransport` — a fake send that either succeeds, or randomly throws `EmailDeliveryError` per `ENV_VARS.email.simulatedFailureRate` to exercise retry logic.

In a separate transaction record outcome:

- Success → status: `SENT`;
- Failure, attempts remaining → lastError set, stays pending → retried later;
- Failure, `isMaxAttemptReach` (attemptCount >= outboxMaxAttempts) → status: `FAILED` (dead-lettered), no further retries.

### 7.4. Refunds

#### Refund flow

1. POST `/api/orders/:id/refunds` receives a request and handles the refund by `OrdersService.requestRefund`:

- only orders with `status === CONFIRMED && paymentStatus === PAID` can be refunded
- enqueue refund notification sending by `emailNotificationService.enqueueOrderRefundNotification`

2. Background scheduler will pick up the refund job and will simulate email sending

#### Note 1

There is no time-sensitivity requirement, so I will make the refund a synchronous operation.

#### Note 2

In the refund operation, I will assume that there is no need to handle edge cases in this task, such as stock restoration, coupon/customer-counter changes, refund time window, etc.

Business requirements do not clarify whether the customer is supposed to receive a notification about the refund or not. As this is a crucial part of this operation, I will add a simulation for the new notification sending.

- No ownership auth check — consistent with existing /payments endpoint but flagged as a known gap

#### Note 3

As authentication/access management is out of scope, I will not add an ownership/authentication check on the refund API.
