describe('modificar oferta empresa', () => {
  it('Login session admin', () => {
    cy.visit('http://localhost:5173/')

    // Esperar que haya un título o texto específico
    cy.contains('Iniciar Sesión') // o lo que sea que muestra tu app
    cy.get('#email').type('contact@techinnovators.com')
    cy.get('#password').type('test')
    cy.get('.space-y-4 > .w-full').click()
    cy.url().should('include', '/company/dashboard')
    cy.get('[href="/company/managejobs"]').click()
    cy.url().should('include', '/company/managejobs')
    cy.get('.mt-4').click()
    cy.get(':nth-child(1) > .p-2').clear().type('Oferta Editada Cypress')
    cy.get('.justify-end > .bg-blue-600').click()
    cy.contains('Gestionar Ofertas de Empleo')
    })
})