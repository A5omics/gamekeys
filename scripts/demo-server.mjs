import { startDemoServer } from "./server-utils.mjs";

const port = Number.parseInt(process.env.PORT ?? "4178", 10);
const { origin } = await startDemoServer(port);
console.log(`gamekeys demo: ${origin}`);
