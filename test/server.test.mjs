import test from "node:test";
import assert from "node:assert/strict";
import { rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createCohort, createCourse, createResource, summarizeTwin } from "../src/domain.mjs";
import { createApp } from "../src/server.mjs";

test("twin calculates bounded course capacity and resource utilization", () => {
  const summary = summarizeTwin({
    courses: [createCourse({ id: "c1", title: "Foundations", capacity: 30 })],
    cohorts: [createCohort({ id: "g1", courseId: "c1", learnerCount: 18 })],
    resources: [createResource({ id: "lab", name: "Computer lab", capacity: 20, allocated: 15 })],
  });
  assert.deepEqual(summary.courses[0], {
    id: "c1", title: "Foundations", capacity: 30, enrolled: 18, available: 12, utilization: 0.6,
  });
  assert.deepEqual(summary.resources[0], {
    id: "lab", name: "Computer lab", capacity: 20, allocated: 15, available: 5, utilization: 0.75,
  });
});

test("twin rejects capacity overflow and invalid resource allocation", () => {
  const course = createCourse({ id: "c1", title: "Foundations", capacity: 10 });
  assert.throws(() => summarizeTwin({
    courses: [course],
    cohorts: [createCohort({ id: "g1", courseId: "c1", learnerCount: 11 })],
    resources: [],
  }), /capacity exceeded/);
  assert.throws(() => createResource({ id: "lab", name: "Lab", capacity: 4, allocated: 5 }), /allocated/);
  assert.throws(() => createCourse({ id: "large", title: "Large", capacity: 100_001 }), /capacity/);
});

test("API persists valid records and rejects a cohort that exceeds its course", async (t) => {
  const dataFile = path.join(path.dirname(fileURLToPath(import.meta.url)), `.digital-twin-${process.pid}-${Date.now()}.json`);
  const server = createApp({ dataFile });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await rm(dataFile, { force: true });
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const course = await fetch(`${baseUrl}/courses`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: "c1", title: "Foundations", capacity: 8 }),
  });
  assert.equal(course.status, 201);
  const overflow = await fetch(`${baseUrl}/cohorts`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: "g1", courseId: "c1", learnerCount: 9 }),
  });
  assert.equal(overflow.status, 400);
  const twin = await fetch(`${baseUrl}/twin`).then((response) => response.json());
  assert.equal(twin.courses[0].enrolled, 0);
});
