export function countApplicationsByOwner(applications, ownerName) {
  return applications.filter(
    (application) => application.ownerName === ownerName,
  ).length;
}

export function countResponsesByOwner(applications, ownerName) {
  return applications.filter(
    (application) =>
      application.ownerName === ownerName &&
      application.responseState === "sim",
  ).length;
}

export function getGroupApplicationStats(people, applications) {
  return people.map((person) => ({
    person,
    applicationCount: countApplicationsByOwner(applications, person.name),
    responseCount: countResponsesByOwner(applications, person.name),
  }));
}
