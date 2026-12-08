import winston from "winston";
import { ENV_VARS } from "./env.js";

const level = ENV_VARS.logger.level ?? "info";
const isProduction = ENV_VARS.nodeEnv === "production";

const devLoggingFormat = winston.format.combine(
  winston.format.errors({ stack: true }),
  winston.format.prettyPrint(),
);
const prodLoggingFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json(),
);

export const logger = winston.createLogger({
  level,
  defaultMeta: { service: "backend" },
  transports: [
    new winston.transports.Console({
      format: isProduction ? prodLoggingFormat : devLoggingFormat,
      stderrLevels: ["error"],
      handleExceptions: true,
      handleRejections: true,
    }),
  ],
});
