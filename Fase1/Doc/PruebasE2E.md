# Pruebas End-to-End (E2E) con Cypress en una Aplicación React

## ¿Qué son las pruebas E2E?

Las pruebas **End-to-End (E2E)** validan que una aplicación funcione correctamente desde el punto de vista del usuario. Se simulan interacciones reales en el navegador, como hacer clic, escribir texto, enviar formularios, etc. El objetivo es verificar que todos los componentes del sistema funcionen correctamente juntos.

**Cypress** es una herramienta moderna de testing E2E que permite automatizar pruebas en aplicaciones web. Ofrece un entorno completo con soporte para pruebas visuales, depuración en tiempo real y una API simple y poderosa.

---

## ¿Por qué Cypress?

- Fácil configuración en proyectos modernos.
- Gran integración con React y otros frameworks.
- Excelente documentación y comunidad.
- Soporte para pruebas visuales en tiempo real.
- Corre dentro del navegador, lo que permite ver lo que ocurre paso a paso.

---

## Requisitos

- Node.js instalado (preferentemente la última versión LTS).
- Un proyecto creado con React (por ejemplo, usando `create-react-app`).

---

## Instalación de Cypress en un proyecto React

```bash
# 1. Crear el proyecto React (si no tienes uno)
npx create-react-app my-app
cd my-app

# 2. Instalar Cypress como dependencia de desarrollo
npm install cypress --save-dev

# 3. Iniciar el proyecto de cypress
npx cypress open
```

eso creara una estrucuta parecida a esta

```bash
my-app/
├── cypress/
│   ├── e2e/
│   ├── fixtures/
│   ├── support/
├── cypress.config.js
```

</br>

---

</br>



## Prueba E2E: `aceptar-empresa.cy.js`

### Objetivo
Automatizar el **flujo completo de inicio de sesión como administrador** y la **aprobación de empresas pendientes** dentro del panel de administración de la aplicación React.

---

### Escenario cubierto

| Paso | Acción | Propósito |
|------|--------|-----------|
| 1 | `cy.visit('http://localhost:5173/')` | Abre la aplicación local arrancada con Vite. |
| 2 | `cy.contains('Iniciar Sesión')` | Verifica que la vista de login se haya renderizado correctamente. |
| 3 | `cy.get('#email').type(...)`<br>`cy.get('#password').type(...)` | Completa las credenciales del **usuario administrador**. |
| 4 | `cy.get(...).click()` | Envía el formulario de autenticación. |
| 5 | `cy.get(...).selectFile(...)` | Sube un archivo de autenticación. |
| 6 | `cy.get(...).click()` | Confirma el archivo cargado. |
| 7 | `cy.contains('dashboard de administrador')` | Confirma que el login fue exitoso. |
| 8 | `cy.get('[href=...]').click()` | Navega a empresas pendientes. |
| 9 | `cy.url().should(...)` | Verifica la URL esperada. |
| 10 | `cy.get(...).click()` | Aprueba una empresa pendiente. |

---

### Código del test

```js
// cypress/e2e/acptar'empresa.cy.js
describe('Login Administrador', () => {
  it('Login session admin', () => {
    cy.visit('http://localhost:5173/');

    // Verifica la pantalla de inicio de sesión
    cy.contains('Iniciar Sesión');

    // Ingresa credenciales
    cy.get('#email').type('admin1@email.com');
    cy.get('#password').type('test');
    cy.get('.space-y-4 > .w-full').click();

    // Sube archivo de autenticación y confirma
    cy.get('.mb-3').selectFile('cypress/fixtures/auth.ayd1');
    cy.get('.flex > .bg-green-600').click();

    // Verifica acceso al dashboard
    cy.contains('dashboard de administrador');

    // Accede a empresas pendientes
    cy.get('[href="/admin/companies/pending"]').click();
    cy.url().should('include', '/admin/companies/pending');

    // Aprueba la empresa
    cy.get('.bg-green-600').click();
  });
});
```

![Ejecución del test](./imgs/pruebasE2E/aceptar-empresa.png)

</br>

## Prueba E2E: `aplicar-trabajo.cy.js`

### Objetivo
Simular el flujo completo de un **usuario que inicia sesión** y **aplica a una oferta de trabajo** cargando su CV en formato PDF.

---

### Escenario cubierto

| Paso | Acción | Propósito |
|------|--------|-----------|
| 1 | `cy.visit('http://localhost:5173/')` | Abre la aplicación web en local. |
| 2 | `cy.get('#email').type(...)`<br>`cy.get('#password').type(...)` | Ingresa las credenciales del usuario. |
| 3 | `cy.get(...).click()` | Envía el formulario de inicio de sesión. |
| 4 | `cy.get('[href="/user/job-offers"]').click()` | Navega a la sección de ofertas de empleo. |
| 5 | `cy.url().should('include', '/job-offers')` | Verifica la URL actual para asegurar navegación correcta. |
| 6 | `cy.get(':nth-child(1) > .px-4').click()` | Selecciona la primera oferta de trabajo de la lista. |
| 7 | `cy.get('#cv-upload').selectFile(...)` | Sube el archivo CV en PDF desde las fixtures. |
| 8 | `cy.get('.mt-6 > .bg-blue-600').click()` | Envía la aplicación a la oferta seleccionada. |

---

### Código del test

```js
// cypress/e2e/aplicar-trabajo.cy.js
describe('Login de Usuario', () => {
  it('Login session', () => {
    // Accede a la app
    cy.visit('http://localhost:5173/');

    // Inicia sesión con usuario válido
    cy.get('#email').type('carlos.garcia@email.com');
    cy.get('#password').type('test');
    cy.get('.space-y-4 > .w-full').click();

    // Navega a las ofertas de trabajo
    cy.get('[href="/user/job-offers"]').click();
    cy.url().should('include', '/job-offers');

    // Aplica a la primera oferta
    cy.get(':nth-child(1) > .px-4').click();

    // Sube el CV y lo envía
    cy.get('#cv-upload').selectFile('cypress/fixtures/cv-prueba.pdf');
    cy.get('.mt-6 > .bg-blue-600').click();
  });
});
```

![Ejecución del test](./imgs/pruebasE2E/aplicar-trabajo.png)

</br>

## Prueba E2E: `eliminar-aplicacion.cy.js`

### Objetivo
Simular el flujo donde un **usuario inicia sesión** y luego **elimina una aplicación previa a una oferta de trabajo** desde su historial de aplicaciones.

---

### Escenario cubierto

| Paso | Acción | Propósito |
|------|--------|-----------|
| 1 | `cy.visit('http://localhost:5173/')` | Accede a la aplicación web local. |
| 2 | `cy.get('#email').type(...)`<br>`cy.get('#password').type(...)` | Inicia sesión con un usuario válido. |
| 3 | `cy.get(...).click()` | Envía el formulario de login. |
| 4 | `cy.get('[href="/user/job-applications"]').click()` | Navega a la sección de aplicaciones enviadas. |
| 5 | `cy.url().should('include', '/job-applications')` | Verifica que la URL sea la esperada. |
| 6 | `cy.get(':nth-child(7) > .px-3').click()` | Simula la acción de eliminar la séptima aplicación listada. |

---

### Código del test

```js
// cypress/e2e/eliminar-aplicacion.cy.js
describe('Login de Usuario', () => {
  it('Login session', () => {
    // Inicia la aplicación
    cy.visit('http://localhost:5173/');

    // Login del usuario
    cy.get('#email').type('carlos.garcia@email.com');
    cy.get('#password').type('test');
    cy.get('.space-y-4 > .w-full').click();

    // Accede al historial de aplicaciones
    cy.get('[href="/user/job-applications"]').click();
    cy.url().should('include', '/job-applications');

    // Elimina una aplicación específica
    cy.get(':nth-child(7) > .px-3').click();
  });
});
```

![Ejecución del test](./imgs/pruebasE2E/eliminar-aplicacion.png)

</br>

## Prueba E2E: `login-admin.cy.js`

### Objetivo
Simular el flujo de **inicio de sesión para un administrador**, incluyendo la autenticación con archivo adicional (como token o certificado), y verificar acceso correcto al panel de administrador.

---

### Escenario cubierto

| Paso | Acción | Propósito |
|------|--------|-----------|
| 1 | `cy.visit('http://localhost:5173/')` | Abre la aplicación local. |
| 2 | `cy.contains('Iniciar Sesión')` | Verifica que se haya cargado la vista de login. |
| 3 | `cy.get('#email').type(...)`<br>`cy.get('#password').type(...)` | Completa los datos de inicio de sesión para un usuario administrador. |
| 4 | `cy.get(...).click()` | Envía el formulario de autenticación inicial. |
| 5 | `cy.get(...).selectFile(...)` | Sube un archivo de autenticación (`.ayd1`) como segundo factor. |
| 6 | `cy.get(...).click()` | Confirma el inicio de sesión con el archivo. |
| 7 | `cy.contains('dashboard de administrador')` | Verifica que el panel de administración se haya cargado exitosamente. |

---

### Código del test

```js
// cypress/e2e/login-admin.cy.js
describe('Login Administrador', () => {
  it('Login session admin', () => {
    cy.visit('http://localhost:5173/');

    // Verifica la vista de login
    cy.contains('Iniciar Sesión');

    // Ingresa credenciales de administrador
    cy.get('#email').type('admin1@email.com');
    cy.get('#password').type('test');
    cy.get('.space-y-4 > .w-full').click();

    // Carga el archivo de autenticación y lo envía
    cy.get('.mb-3').selectFile('cypress/fixtures/auth.ayd1');
    cy.get('.flex > .bg-green-600').click();

    // Verifica que se haya ingresado al dashboard
    cy.contains('dashboard de administrador');
  });
});
```

![Ejecución del test](./imgs/pruebasE2E/login-admin.png)

</br>

## Prueba E2E: `nueva-oferta-trabajo.cy.js`

### Objetivo
Simular el flujo donde una **empresa inicia sesión** en la plataforma y **publica una nueva oferta de trabajo** completando todos los campos requeridos.

---

### Escenario cubierto

| Paso | Acción | Propósito |
|------|--------|-----------|
| 1 | `cy.visit('http://localhost:5173/')` | Abre la aplicación. |
| 2 | `cy.get('#email').type(...)`<br>`cy.get('#password').type(...)` | Inicia sesión con una cuenta empresarial. |
| 3 | `cy.get(...).click()` | Envía el formulario de inicio de sesión. |
| 4 | `cy.get('[href="/company/joboffers"]').click()` | Navega a la sección de creación de ofertas laborales. |
| 5 | `cy.url().should('include', '/company/joboffers')` | Verifica la navegación correcta. |
| 6–13 | `cy.get(...).type(...)`<br>`cy.get(...).select(...)` | Completa los campos del formulario: título, ubicación, salario, tipo de contrato, modalidad, descripción, educación mínima, experiencia, idiomas, edad mínima y máxima. |
| 14 | `cy.get('.mt-4').click()` | Publica la oferta. |

---

### Código del test

```js
// cypress/e2e/nueva-oferta-trabajo.cy.js
describe('Login de Usuario', () => {
  it('Login session', () => {
    // Accede a la aplicación
    cy.visit('http://localhost:5173/');

    // Login como empresa
    cy.get('#email').type('contact@techsolutions.com');
    cy.get('#password').type('test');
    cy.get('.space-y-4 > .w-full').click();

    // Ir a la sección de ofertas de empleo
    cy.get('[href="/company/joboffers"]').click();
    cy.url().should('include', '/company/joboffers');

    // Completar el formulario de nueva oferta
    cy.get(':nth-child(1) > .p-2').type('DevOps Engineer');
    cy.get(':nth-child(2) > .p-2').type('Antigua Guatemala');
    cy.get(':nth-child(3) > .p-2').type('7500');
    cy.get(':nth-child(4) > .p-2').select('Indefinido');
    cy.get(':nth-child(5) > .p-2').select('Medio Tiempo');
    cy.get(':nth-child(6) > .p-2').select('Remoto');
    cy.get(':nth-child(7) > .p-2').type('Trabajo como desarrollador DevOps con experiencia en AWS y Kubernetes.');
    cy.get('[name="MinimumEducation"]').type('Ingeniería en Sistemas');
    cy.get('[name="YearsOfExperience"]').type('2');
    cy.get('[name="languages"]').type('Inglés, Español');
    cy.get('[placeholder="Edad Mínima"]').type('18');
    cy.get('[placeholder="Edad Máxima"]').type('70');

    // Publicar la oferta
    cy.get('.mt-4').click();
  });
});
```

![Ejecución del test](./imgs/pruebasE2E/nueva-oferta-trabajo.png)
