# Education digital twin API

A bounded, dependency-free service for course capacity, cohort enrollment, and education resource utilization. Enrollments that exceed a course's configured capacity are rejected; the twin reports available capacity and utilization ratios.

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

## Endpoints

- `GET /health` — service status.
- `GET /courses`, `POST /courses` — define courses with `id`, `title`, and integer `capacity`.
- `GET /cohorts`, `POST /cohorts` — register cohorts with `id`, `courseId`, and integer `learnerCount`.
- `GET /resources`, `POST /resources` — register resources with `id`, `name`, integer `capacity`, and integer `allocated`.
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

Counts are non-negative safe integers capped at 100,000. Resource allocation cannot exceed its capacity. A cohort must reference a known course, and cohorts cannot exceed course capacity. Zero-capacity entities report zero utilization.

See the [architecture guide](architecture.md) for the data model and persistence boundaries.
