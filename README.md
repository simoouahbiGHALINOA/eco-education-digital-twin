# ECO-SYS Education Digital Twin

A bounded, dependency-free digital twin for course capacity, cohort enrollment, and education resource utilization. The service rejects enrollments that exceed a course's configured capacity and reports available capacity and utilization ratios.

## Run locally

Requires Node.js 20 or newer.

```sh
npm ci
npm test
npm run lint
npm run build
npm start
```

The API listens on `http://127.0.0.1:4173`. Set `PORT` to change the port and `ECO_DATA_DIR` to change the directory used for the atomic JSON state file.

## API

- `GET /health` — service status.
- `GET /courses`, `POST /courses` — define courses using `id`, `title`, and integer `capacity`.
- `GET /cohorts`, `POST /cohorts` — register cohorts using `id`, `courseId`, and integer `learnerCount`.
- `GET /resources`, `POST /resources` — register resources using `id`, `name`, integer `capacity`, and integer `allocated`.
- `GET /twin` — report each course's enrolled, available, and utilization values and each resource's available capacity and utilization.

Example:

```sh
curl -X POST http://127.0.0.1:4173/courses \
  -H 'content-type: application/json' \
  -d '{"id":"biology-101","title":"Biology 101","capacity":40}'
curl -X POST http://127.0.0.1:4173/cohorts \
  -H 'content-type: application/json' \
  -d '{"id":"fall-a","courseId":"biology-101","learnerCount":28}'
curl http://127.0.0.1:4173/twin
```

Counts are non-negative safe integers capped at 100,000; allocated resource counts cannot exceed their capacity. A cohort must reference a known course, and the sum of cohorts for a course cannot exceed course capacity. A zero-capacity entity reports zero utilization.

## Design and scope

See [the architecture guide](docs/architecture.md). State is stored locally as JSON and atomically replaced on writes; this starter is intended for a single process, not concurrent multi-instance deployment. Authentication, external SIS/LMS integrations, and distributed persistence are outside its scope.
