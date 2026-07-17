"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const root = path.join(__dirname, "..", "public");
const port = Number(process.env.PORT || 4273);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png"
};

function localNetworkAddresses() {
  const interfaces = os.networkInterfaces();
  const addresses = [];
  Object.keys(interfaces).forEach((name) => {
    (interfaces[name] || []).forEach((entry) => {
      if (entry.family === "IPv4" && !entry.internal) {
        addresses.push(entry.address);
      }
    });
  });
  return addresses;
}

function resolvePath(url) {
  const pathname = decodeURIComponent(String(url || "/").split("?")[0]);
  const file = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const resolved = path.normalize(path.join(root, file));
  if (!resolved.startsWith(root)) return null;
  return resolved;
}

const server = http.createServer((request, response) => {
  const filePath = resolvePath(request.url);
  if (!filePath) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    response.writeHead(200, {
      "content-type": types[path.extname(filePath)] || "application/octet-stream"
    });
    response.end(data);
  });
});

server.listen(port, () => {
  console.log(`IA Coach Express 360 running at http://localhost:${port}`);
  const addresses = localNetworkAddresses();
  if (addresses.length) {
    console.log("Pour tester sur telephone (meme reseau Wi-Fi) :");
    addresses.forEach((address) => {
      console.log(`  http://${address}:${port}`);
    });
  }
});
