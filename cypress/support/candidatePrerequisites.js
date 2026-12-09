import { listRecruitmentRecords } from "./recruitmentRecords.js";
import { findExact, prerequisites } from "../../utils/recruitmentData.js";

export function discoverCandidatePrerequisites() {
  const { jobTitle, employee, vacancy, candidate, status } = prerequisites;
  const result = {};

  listRecruitmentRecords("jobTitle", { activeOnly: true }).then((records) => {
    result.jobTitle = findExact(records, { title: jobTitle });
    expect(result.jobTitle, "active prerequisite job title").to.exist;
  });
  listRecruitmentRecords("employee", { employeeId: employee.employeeId, includeEmployees: "currentAndPast" })
    .then((records) => {
      result.manager = findExact(records, { employeeId: employee.employeeId });
      expect(result.manager, "current prerequisite hiring manager").to.include({ ...employee, terminationId: null });
    });
  listRecruitmentRecords("vacancy", { name: vacancy.name, model: "detailed" }).then((records) => {
    result.vacancy = findExact(records, { name: vacancy.name });
    expect(result.vacancy, "prerequisite vacancy").to.include(vacancy);
    expect(result.vacancy.jobTitle.id).to.equal(result.jobTitle.id);
    expect(result.vacancy.hiringManager.id).to.equal(result.manager.empNumber);
  });
  return listRecruitmentRecords("candidate", { model: "detailed" }).then((records) => {
    result.candidate = findExact(records, { email: candidate.email });
    expect(result.candidate, "known prerequisite candidate").to.include(candidate);
    expect(result.candidate.vacancy.id).to.equal(result.vacancy.id);
    expect(result.candidate.status.label).to.equal(status);
    return result;
  });
}
