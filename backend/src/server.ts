import app from "./app.js";
import { logger } from "./utils/logger.js";

const PORT = Number(process.env.PORT) || 3001;

app.listen(PORT, "0.0.0.0", () => {
  logger.info("server.started", {
    port: PORT,
    host: "0.0.0.0",
  });
});
