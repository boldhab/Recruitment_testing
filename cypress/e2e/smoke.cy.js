describe("OrangeHRM Smoke Test", () => {

  it("Verify login page is available", () => {

    cy.visit("/web/index.php/auth/login");

    cy.get('input[name="username"]')
      .should("be.visible");

    cy.get('input[name="password"]')
      .should("be.visible");

    cy.get('button[type="submit"]')
      .should("be.visible");

  });

});