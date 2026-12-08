describe("Excel Data Verification", () => {

  it("Read authentication dataset", () => {

    cy.task("readExcel",
      "cypress/fixtures/authentication.xlsx"
    ).then((data) => {

      expect(data).to.have.length(6);
      expect(data[0].caseId).to.equal("AUTH-01");

    });

  });

  it("Read candidate dataset", () => {

    cy.task("readExcel",
      "cypress/fixtures/candidates.xlsx"
    ).then((data) => {

      expect(data).to.have.length(16);

    });

  });

  it("Read vacancy dataset", () => {

    cy.task("readExcel",
      "cypress/fixtures/vacancies.xlsx"
    ).then((data) => {

      expect(data).to.have.length(12);

    });

  });

});