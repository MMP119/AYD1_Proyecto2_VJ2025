// describe('My First Test', () => {
//   it('Does not do much!', () => {
//     expect(true).to.equal(true)
//   })
// })



// describe('Login de Usuario', () => {
//   it('Login session', () => {
//     cy.visit('http://192.168.1.5:5173/')
//     cy.get('#email').type('carlos.garcia@email.com')
//     cy.get('#password').type('test')
//     cy.get('.space-y-4 > .w-full').click()
//     })
// })


describe('Funcionalidad después del login', () => {
  beforeEach(() => {
    // Aquí solo lo usas como paso previo
    cy.visit('http://192.168.1.5:5173/')
    cy.get('#email').type('carlos.garcia@email.com')
    cy.get('#password').type('test')
    cy.get('.space-y-4 > .w-full').click()
  })

  it('Postula a un trabajo', () => {
    // Aquí ya estás logueado
    cy.get('[href="/user/job-offers"]').click()
    cy.url().should('include', '/job-offers')
    cy.get(':nth-child(1) > .px-4').click()
    cy.get('#cv-upload').selectFile('cypress/fixtures/cv-prueba.pdf')
    cy.get('.mt-6 > .bg-blue-600').click()
  })

    it('Cancelar postulacion a un trabajo', () => {
    // Aquí ya estás logueado
    cy.get('[href="/user/job-applications"]').click()
    cy.url().should('include', '/job-applications')
    cy.get(':nth-child(7) > .px-3').click()
  })

})



// describe('Login Administrador', () => {
//   it('Login session admin', () => {
//     cy.visit('http://192.168.1.5:5173/')

//     // Esperar que haya un título o texto específico
//     cy.contains('Iniciar Sesión') // o lo que sea que muestra tu app
//     cy.get('#email').type('admin1@email.com')
//     cy.get('#password').type('test')
//     cy.get('.space-y-4 > .w-full').click()
//     cy.get('.mb-3').selectFile('cypress/fixtures/auth.ayd1')
//     cy.get('.flex > .bg-green-600').click()
//     cy.contains('dashboard de administrador')
    
//     })
// })