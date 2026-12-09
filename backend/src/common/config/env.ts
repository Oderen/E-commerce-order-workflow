import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  app: z.object({
    port: z.coerce.number().int().positive(),
  }),
  database: z.object({
    host: z.string().min(1).default("localhost"),
    port: z.coerce.number().int().positive().default(5432),
    username: z.string().min(1).default("postgres"),
    password: z.string().min(1).default("postgres"),
    name: z.string().min(1).default("orders_db"),
  }),
  logger: z.object({
    level: z.string(),
  }),
  nodeEnv: z.enum(["development", "production"]),
});

function loadEnv() {
  const result = envSchema.safeParse({
    app: {
      port: Number(process.env.PORT),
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
    nodeEnv: process.env.NODE_ENV,
  });

  if (!result.success) {
    console.error("Invalid environment variables", {
      issues: z.treeifyError(result.error),
    });
    process.exit(1);
  }

  return result.data;
}

export const ENV_VARS = loadEnv();
