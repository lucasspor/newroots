export function getGroupApplicationStats(people) {
  return people.map((person) => ({
    person,
    applicationCount: person.applications,
    responseCount: person.responses,
  }));
}
