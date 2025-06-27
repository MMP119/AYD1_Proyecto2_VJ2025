describe('Editar empresas admin', () => {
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
    cy.get('[href="/admin/companies/approved"]').click()
    cy.url().should('include', '/admin/companies/approved')
    cy.get(':nth-child(1) > :nth-child(7) > .relative > .px-2').click()
    cy.contains('Editar').click();
    cy.get(':nth-child(1) > .w-full').clear().type('Empresa Editada Cypress')
    cy.get('.bg-blue-600').click()  
    cy.contains('Empresas Aprobadas')
    })
})