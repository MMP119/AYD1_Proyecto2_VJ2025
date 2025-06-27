describe('Eliminar aplicacion trabajo', () => {
  it('Login session', () => {
    cy.visit('http://localhost:5173/')
    cy.get('#email').type('carlos.gomez@example.com')
    cy.get('#password').type('test')
    cy.get('.space-y-4 > .w-full').click()

    cy.get('[href="/user/job-applications"]').click()
    cy.url().should('include', '/job-applications')
    cy.get(':nth-child(7) > .px-3').click()
    })
})