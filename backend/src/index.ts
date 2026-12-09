import "reflect-metadata";
import { createApp } from "./app.js";
import { ENV_VARS } from "./common/config/env.js";
import { logger } from "./common/config/logger.js";

createApp().listen(ENV_VARS.app.port, () => {
  logger.info(`backend listening on http://localhost:${ENV_VARS.app.port}`);
});
