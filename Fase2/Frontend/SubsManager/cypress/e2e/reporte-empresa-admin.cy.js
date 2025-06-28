describe('Resolver reporte ', () => {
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
    cy.get('[href="/admin/reportcompanyuser"]').click()
    cy.url().should('include', '/admin/reportcompanyuser')
    cy.get(':nth-child(1) > .space-x-2 > .bg-blue-500').click()
    cy.get(':nth-child(1) > :nth-child(6) > .px-2').contains('resolved')
  })
})