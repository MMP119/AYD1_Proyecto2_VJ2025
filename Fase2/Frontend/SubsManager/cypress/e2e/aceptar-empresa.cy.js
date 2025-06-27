describe('Aceptar empresa admin', () => {
  it('Login session admin', () => {
    cy.visit('http://localhost:5173/')

    // Esperar que haya un título o texto específico
    cy.contains('Iniciar Sesión') // o lo que sea que muestra tu app
    cy.get('#email').type('admin1@company.com')
    cy.get('#password').type('test')
    cy.get('.space-y-4 > .w-full').click()
    cy.get('.mb-3').selectFile('cypress/fixtures/auth.ayd1')
    cy.get('.flex > .bg-green-600').click()
    cy.contains('dashboard de administrador')
    cy.get('[href="/admin/companies/pending"]').click()
    cy.url().should('include', '/admin/companies/pending')
    cy.get('.bg-green-600').click()
    
    })
})