describe('Login de Usuario', () => {
  it('Login session', () => {
    cy.visit('http://localhost:5173/')
    cy.get('#email').type('contact@techsolutions.com')
    cy.get('#password').type('test')
    cy.get('.space-y-4 > .w-full').click()


    })
})