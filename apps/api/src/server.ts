import { existsSync, mkdirSync } from "fs";
import http from "http";
import { env } from "./config/env";
import { createApp } from "./app";
import { initSocket } from "./lib/socket";
import { startMarketStream } from "./services/market.service";
import { startSignalScheduler } from "./services/signal-scheduler.service";

if (!existsSync(env.UPLOAD_DIR)) {
  mkdirSync(env.UPLOAD_DIR, { recursive: true });
}

const app = createApp();
const server = http.createServer(app);

initSocket(server);
startMarketStream();
startSignalScheduler();

server.listen(env.PORT, () => {
  console.info(`SignalX Pro API listening on port ${env.PORT}`);
});
