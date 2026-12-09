import "reflect-metadata";
import { DataSource } from "typeorm";
import { ENV_VARS } from "../common/config/env.js";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: ENV_VARS.database.host,
  port: ENV_VARS.database.port,
  username: ENV_VARS.database.username,
  password: ENV_VARS.database.password,
  database: ENV_VARS.database.name,
  entities: ["src/database/entities/**/*.ts"],
  migrations: ["src/database/migrations/**/*.ts"],
  synchronize: false,
});
