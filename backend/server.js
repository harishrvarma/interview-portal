// restarted: 2026-06-30T06:43:40Z
require("dotenv").config();
const http = require("http");
const app = require("./src/app");
const { connectDB } = require("./src/config/db");
const { initSocket } = require("./src/config/socket");

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '192.168.0.19';

const server = http.createServer(app);
initSocket(server);

connectDB().then(() => {
  server.listen(PORT, HOST, () => console.log(`Server running on port ${PORT}`));
});
