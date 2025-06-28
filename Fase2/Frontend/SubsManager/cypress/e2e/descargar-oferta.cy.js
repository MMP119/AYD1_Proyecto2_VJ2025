describe('Descargar oferta trabajo', () => {
  it('Login session', () => {
    cy.visit('http://localhost:5173/')
    cy.get('#email').type('carlos.gomez@example.com')
    cy.get('#password').type('test')
    cy.get('.space-y-4 > .w-full').click()

    cy.get('[href="/user/job-offers"]').click()
    cy.url().should('include', '/job-offers')
    cy.get(':nth-child(1) > .px-4').click()
    cy.get('#cv-upload').selectFile('cypress/fixtures/cv-prueba.pdf')
    cy.get('.mt-6 > .bg-blue-600').click()
    cy.get('.bg-green-600').click()
    })
})