# Architecture: education operations twin

## Domain model

The service owns three bounded record collections:

- **Course**: stable identifier, title, and maximum learner capacity.
- **Cohort**: identifier, referenced course, and learner count.
- **Resource**: identifier, label, total capacity, and current allocation.

`src/domain.mjs` contains pure constructors and the twin projection. Counts must be safe non-negative integers no greater than 100,000. Resource allocations cannot exceed resource capacity. The twin projection verifies that every cohort references a course and the aggregate learners in each course stay within its limit; an invalid state is never persisted by the API.

## Request and persistence flow

`src/server.mjs` exposes JSON endpoints using Node's built-in HTTP server. A write parses and validates a domain record, validates the projected whole-twin constraints, then serializes the updated state to a sibling temporary file and renames it over the state file. This protects against partially written JSON during process interruption. `GET /twin` derives totals and ratios from source records rather than persisting redundant aggregate values.

Course/resource utilization is `used / capacity`; when capacity is zero the reported ratio is zero. Course availability is `capacity - enrolled`; resource availability is `capacity - allocated`.

## Boundaries and operational limitations

The 100,000 count ceiling and per-course capacity are deliberate domain bounds. The JSON file store is suitable for local demonstrations and one process only: it does not coordinate concurrent writers, provide authentication, or replace a transactional database. Deployment integrations and student identity are intentionally outside the model.

## Quality checks

The Node test suite covers capacity math, utilization, hard bounds, and an HTTP-level attempt to exceed course capacity. `npm run lint`, `npm test`, and `npm run build` are the local CI commands.
