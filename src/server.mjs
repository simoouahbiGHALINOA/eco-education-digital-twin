import { createServer } from "node:http";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { assertUniqueId, createCohort, createCourse, createResource, summarizeTwin } from "./domain.mjs";

const port = Number(process.env.PORT ?? 4173);
const defaultDataFile = path.resolve(process.env.ECO_DATA_DIR ?? ".data", "education-digital-twin.json");
const emptyState = () => ({ courses: [], cohorts: [], resources: [] });

async function loadState(dataFile) {
  await mkdir(path.dirname(dataFile), { recursive: true });
  try {
    const state = JSON.parse(await readFile(dataFile, "utf8"));
    return { ...emptyState(), ...state };
  } catch (error) {
    if (error.code === "ENOENT") return emptyState();
    throw error;
  }
}

async function saveState(dataFile, state) {
  await mkdir(path.dirname(dataFile), { recursive: true });
  const temporaryFile = `${dataFile}.tmp`;
  await writeFile(temporaryFile, JSON.stringify(state, null, 2), "utf8");
  await rename(temporaryFile, dataFile);
}

function send(response, status, body) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

async function readBody(request) {
  let text = "";
  for await (const chunk of request) text += chunk;
  return JSON.parse(text);
}

export function createApp({ dataFile = defaultDataFile } = {}) {
  return createServer(async (request, response) => {
    try {
      if (request.method === "GET" && request.url === "/health") {
        return send(response, 200, { status: "ok", service: "eco-education-digital-twin" });
      }

      const state = await loadState(dataFile);
      if (request.method === "GET" && request.url === "/twin") {
        return send(response, 200, summarizeTwin(state));
      }

      const collectionByPath = {
        "/courses": ["courses", createCourse],
        "/cohorts": ["cohorts", createCohort],
        "/resources": ["resources", createResource],
      };
      const collection = collectionByPath[request.url];
      if (collection && request.method === "GET") return send(response, 200, { records: state[collection[0]] });
      if (collection && request.method === "POST") {
        const [name, createRecord] = collection;
        const record = createRecord(await readBody(request));
        assertUniqueId(state[name], record, name);
        const nextState = { ...state, [name]: [...state[name], record] };
        summarizeTwin(nextState);
        await saveState(dataFile, nextState);
        return send(response, 201, record);
      }
      return send(response, 404, { error: "not found" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "invalid request";
      send(response, 400, { error: message });
    }
  });
}

if (process.argv[1] && import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}`) {
  createApp().listen(port, "127.0.0.1", () => console.log(`eco-education-digital-twin listening on http://127.0.0.1:${port}`));
}
