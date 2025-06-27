describe('Registro de usuario', () => {
  it('Login session admin', () => {
    cy.visit('http://localhost:5173/')

    // Esperar que haya un título o texto específico
    cy.contains('Regístrate') // o lo que sea que muestra tu app
    cy.get('.text-green-600').click()
    cy.url().should('include', '/register')
    cy.get('.bg-green-600').click()
    cy.get('#Name').type('Coche Andres')
    cy.get('#LastName').type('Hinestroza')
    cy.get('#CUI').type('1234567890123')
    cy.get(':nth-child(4) > .w-full').select('Masculino')
    cy.get('#Address').type('Calle Falsa 123')
    cy.get('#Phone').type('1234567890')
    cy.get('#DateOfBirth').type('2000-02-10')
    cy.get('#Email').type('test@test.com')
    cy.get('#Password').type('testTEST1')
    cy.get('#ConfirmPassword').type('testTEST1')
    cy.get(':nth-child(11) > .w-full').selectFile('cypress/fixtures/hines.png')
    cy.get(':nth-child(12) > .w-full').selectFile('cypress/fixtures/dpi-prueba.pdf')
    cy.get('.space-y-4 > .text-white').click()
    cy.url().should('include', '/')
    })
})