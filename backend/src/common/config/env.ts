import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  app: z.object({
    port: z.coerce.number().int().positive(),
    corsAllowedOrigins: z
      .string()
      .transform((value) =>
        value
          .split(",")
          .map((origin) => origin.trim())
          .filter((origin) => origin.length > 0),
      )
      .pipe(z.array(z.string().url()).min(1)),
  }),
  database: z.object({
    host: z.string().min(1),
    port: z.coerce.number().int().positive(),
    username: z.string().min(1),
    password: z.string().min(1),
    name: z.string().min(1),
  }),
  logger: z.object({
    level: z.string(),
  }),
  orders: z.object({
    paymentTtlMinutes: z.coerce.number().int().min(1),
    expirySweepIntervalMs: z.coerce.number().int().min(1000),
    expirySweepBatchSize: z.coerce.number().int().min(1).max(500),
    // Precomputed below (not z.coerce.boolean()): Boolean("false") === true, which would make a
    // coerced boolean schema silently ignore an explicit "false" in the env file.
    expirySweepEnabled: z.boolean().default(true),
  }),
  nodeEnv: z.enum(["development", "production"]),
});

function loadEnv() {
  const result = envSchema.safeParse({
    app: {
      port: Number(process.env.APP_PORT),
      corsAllowedOrigins: process.env.APP_CORS_ALLOWED_ORIGINS,
    },
    database: {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      name: process.env.DB_NAME,
    },
    logger: {
      level: process.env.LOG_LEVEL,
    },
    orders: {
      paymentTtlMinutes: Number(process.env.ORDER_PAYMENT_TTL_MINUTES),
      expirySweepIntervalMs: Number(process.env.ORDER_EXPIRY_SWEEP_INTERVAL_MS),
      expirySweepBatchSize: Number(process.env.ORDER_EXPIRY_SWEEP_BATCH_SIZE),
      expirySweepEnabled: process.env.ORDER_EXPIRY_SWEEP_ENABLED === "true",
    },
    nodeEnv: process.env.NODE_ENV,
  });

  if (!result.success) {
    console.error(
      "Invalid environment variables",
      JSON.stringify(z.treeifyError(result.error), null, 2),
    );

    process.exit(1);
  }

  return result.data;
}

export const ENV_VARS = loadEnv();
