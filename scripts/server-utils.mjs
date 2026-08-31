import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));

const types = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".map", "application/json; charset=utf-8"],
]);

function route(pathname) {
  if (pathname === "/") return join(packageRoot, "demo", "index.html");
  if (pathname === "/demo.js" || pathname === "/styles.css") {
    return join(packageRoot, "demo", pathname.slice(1));
  }
  if (pathname === "/dist/index.js" || pathname === "/dist/index.js.map") {
    return join(packageRoot, pathname.slice(1));
  }
  return null;
}

export async function startDemoServer(port = 0) {
  const server = createServer(async (request, response) => {
    const pathname = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
    const file = route(pathname);
    if (file === null) {
      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      response.end("Not found");
      return;
    }

    try {
      await stat(file);
      response.writeHead(200, {
        "cache-control": "no-store",
        "content-type": types.get(extname(file)) ?? "application/octet-stream",
        "x-content-type-options": "nosniff",
      });
      createReadStream(file).pipe(response);
    } catch {
      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      response.end("Not found");
    }
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });

  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("Demo server did not expose a TCP address");
  }

  return {
    origin: `http://127.0.0.1:${address.port}`,
    server,
  };
}

export async function stopDemoServer(server) {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}
