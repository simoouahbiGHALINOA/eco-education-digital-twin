const MAX_CAPACITY = 100_000;

function requireText(value, field) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} is required`);
  }
  return value.trim();
}

function requireCount(value, field, maximum = MAX_CAPACITY) {
  if (!Number.isSafeInteger(value) || value < 0 || value > maximum) {
    throw new Error(`${field} must be an integer between 0 and ${maximum}`);
  }
  return value;
}

export function createCourse({ id, title, capacity }) {
  return {
    id: requireText(id, "id"),
    title: requireText(title, "title"),
    capacity: requireCount(capacity, "capacity"),
  };
}

export function createCohort({ id, courseId, learnerCount }) {
  return {
    id: requireText(id, "id"),
    courseId: requireText(courseId, "courseId"),
    learnerCount: requireCount(learnerCount, "learnerCount"),
  };
}

export function createResource({ id, name, capacity, allocated }) {
  const resourceCapacity = requireCount(capacity, "capacity");
  const allocatedCount = requireCount(allocated, "allocated", resourceCapacity);
  return {
    id: requireText(id, "id"),
    name: requireText(name, "name"),
    capacity: resourceCapacity,
    allocated: allocatedCount,
  };
}

export function summarizeTwin({ courses, cohorts, resources }) {
  const courseById = new Map(courses.map((course) => [course.id, course]));
  const courseTotals = new Map(courses.map((course) => [course.id, 0]));

  for (const cohort of cohorts) {
    const course = courseById.get(cohort.courseId);
    if (!course) throw new Error(`cohort ${cohort.id} references an unknown course`);
    const total = courseTotals.get(course.id) + cohort.learnerCount;
    if (total > course.capacity) {
      throw new Error(`course ${course.id} capacity exceeded`);
    }
    courseTotals.set(course.id, total);
  }

  return {
    courses: courses.map((course) => ({
      ...course,
      enrolled: courseTotals.get(course.id),
      available: course.capacity - courseTotals.get(course.id),
      utilization: course.capacity === 0 ? 0 : courseTotals.get(course.id) / course.capacity,
    })),
    resources: resources.map((resource) => ({
      ...resource,
      available: resource.capacity - resource.allocated,
      utilization: resource.capacity === 0 ? 0 : resource.allocated / resource.capacity,
    })),
  };
}

export function assertUniqueId(records, record, collection) {
  if (records.some((existing) => existing.id === record.id)) {
    throw new Error(`${collection} id already exists`);
  }
}
