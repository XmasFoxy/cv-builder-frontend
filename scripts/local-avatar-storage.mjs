import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join, resolve } from "node:path";

const port = Number(process.env.LOCAL_AVATAR_PORT ?? 3023);
const secret = process.env.LOCAL_AVATAR_SECRET;
const directory = process.env.LOCAL_AVATAR_DIRECTORY;
if (!secret || !directory || !Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("Set LOCAL_AVATAR_SECRET, LOCAL_AVATAR_DIRECTORY and a valid LOCAL_AVATAR_PORT.");
}

const storage = resolve(directory);
const origin = "http://127.0.0.1:" + port;
const uploadPath = "/v1_1/cv-local/image/upload";
const uploadLimit = 500 * 1024;
const mime = { png: "image/png", jpg: "image/jpeg", gif: "image/gif" };

await mkdir(storage, { recursive: true });

function respond(response, code, body) {
  response.writeHead(code, { "Content-Type": "application/json" }).end(JSON.stringify(body));
}

function validSignature(form) {
  const signature = form.get("signature");
  const timestamp = Number(form.get("timestamp"));
  if (form.get("api_key") !== "cv-local" || typeof signature !== "string" ||
      !/^[a-f0-9]{40}$/.test(signature) || !Number.isFinite(timestamp) || Math.abs(Date.now() / 1000 - timestamp) > 300) {
    return false;
  }

  const unsigned = new Set(["api_key", "file", "signature"]);
  const signed = [...form]
    .filter(([key, value]) => !unsigned.has(key) && typeof value === "string" && value)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => (key + "=" + value).replaceAll("&", "%26"))
    .join("&");
  const expected = createHash("sha1").update(signed + secret).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

function parseImage(value) {
  const prefix = typeof value === "string" ? /^data:image\/(png|jpeg|gif);base64,/.exec(value) : null;
  if (!prefix) return null;
  const encoded = value.slice(prefix[0].length);
  const bytes = Buffer.from(encoded, "base64");
  if (bytes.toString("base64") !== encoded || bytes.length > 375_000) return null;

  // Match the content to the media type before serving it from a public URL.
  const type = prefix[1];
  if (type === "png" && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return { extension: "png", bytes };
  }
  if (type === "jpeg" && bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) {
    return { extension: "jpg", bytes };
  }
  if (type === "gif" && ["GIF87a", "GIF89a"].includes(bytes.toString("ascii", 0, 6))) {
    return { extension: "gif", bytes };
  }
  return null;
}

async function acceptUpload(request, response) {
  const contentType = request.headers["content-type"];
  if (!contentType?.startsWith("multipart/form-data;")) {
    return respond(response, 400, { error: { message: "Expected a multipart upload" } });
  }

  const chunks = [];
  let length = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > uploadLimit) {
      request.resume();
      return respond(response, 400, { error: { message: "Upload exceeds the size limit" } });
    }
    chunks.push(chunk);
  }

  const form = await new Response(Buffer.concat(chunks), { headers: { "Content-Type": contentType } })
    .formData().catch(() => null);
  if (!form || !validSignature(form)) {
    return respond(response, 401, { error: { message: "Invalid upload signature" } });
  }

  const image = parseImage(form.get("file"));
  if (!image) return respond(response, 400, { error: { message: "Invalid image" } });

  const name = randomUUID() + "." + image.extension;
  await writeFile(join(storage, name), image.bytes, { flag: "wx" });
  return respond(response, 200, { secure_url: origin + "/avatars/" + name });
}

async function serve(request, response) {
  if (request.method === "POST" && request.url === uploadPath) {
    return acceptUpload(request, response);
  }

  const avatar = /^\/avatars\/([0-9a-f-]{36}\.(png|jpg|gif))$/.exec(request.url);
  if (!avatar || !["GET", "HEAD"].includes(request.method)) return respond(response, 404, {});
  const [, name, extension] = avatar;
  const bytes = await readFile(join(storage, name)).catch((error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (!bytes) return respond(response, 404, {});

  response.writeHead(200, {
    "Cache-Control": "public, max-age=31536000, immutable",
    "Content-Length": bytes.length,
    "Content-Type": mime[extension],
    "X-Content-Type-Options": "nosniff",
  }).end(request.method === "GET" ? bytes : undefined);
}

const server = createServer({ requestTimeout: 15_000 }, (request, response) => {
  serve(request, response).catch(() => {
    if (!response.headersSent) respond(response, 500, { error: { message: "Avatar storage is unavailable" } });
    else response.destroy();
  });
});
server.listen(port, "127.0.0.1", () => process.stdout.write("Local avatar storage listening on " + origin + "\n"));
