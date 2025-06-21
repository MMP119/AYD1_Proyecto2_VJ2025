# Historias de Usuario - TechTrabajo

## Gestión de Usuarios y Autenticación

### Registro de Usuario
**Como** una persona que busca empleo  
**Quiero** registrarme en la plataforma TechTrabajo  
**Para** poder acceder a las ofertas laborales disponibles

**Criterios de Aceptación:**
- Debo poder ingresar: nombre, apellidos, CUI, género, dirección, teléfono, fecha de nacimiento, correo electrónico y contraseña
- La contraseña debe tener mínimo 8 caracteres, al menos una minúscula, una mayúscula y un número
- El sistema debe validar que el correo electrónico tenga formato válido
- El sistema debe validar que el CUI sea único
- Debo recibir confirmación de registro exitoso
- La contraseña debe almacenarse encriptada en la base de datos

**Estimación:** 5 puntos  
**Prioridad:** Alta

---

### Autenticación de Usuario
**Como** un usuario registrado  
**Quiero** iniciar sesión en la plataforma  
**Para** acceder a las funcionalidades del sistema

**Criterios de Aceptación:**
- Debo poder iniciar sesión con mi correo electrónico y contraseña
- Si mis credenciales son incorrectas, debo ver un mensaje de error claro
- Si no estoy registrado, debe aparecer un enlace para registrarme
- Una vez autenticado, debo ser redirigido a la página principal
- No necesito aprobación previa para iniciar sesión

**Estimación:** 3 puntos  
**Prioridad:** Alta

---

### Registro de Empresa
**Como** una empresa  
**Quiero** registrarme en la plataforma TechTrabajo  
**Para** poder publicar ofertas de trabajo

**Criterios de Aceptación:**
- Debo poder ingresar: nombre de empresa, NIT, dirección física, teléfono, giro de negocio, correo electrónico y contraseña
- La contraseña debe cumplir los mismos criterios que los usuarios
- El NIT debe ser único en el sistema
- Después del registro, debo esperar aprobación del administrador
- Debo recibir confirmación de que mi solicitud fue enviada

**Estimación:** 5 puntos  
**Prioridad:** Alta

---

### Autenticación de Empresa
**Como** una empresa registrada y aprobada  
**Quiero** iniciar sesión en la plataforma  
**Para** gestionar mis ofertas de trabajo

**Criterios de Aceptación:**
- Solo puedo iniciar sesión si mi empresa ha sido aprobada por el administrador
- Si no he sido aprobada, debo ver un mensaje informativo
- Si mis credenciales son incorrectas, debo ver un mensaje de error
- Debe haber un enlace para registrarme si aún no lo he hecho
- Una vez autenticada, debo acceder al panel de empresa

**Estimación:** 4 puntos  
**Prioridad:** Alta

---

## Funcionalidades del Administrador

### Autenticación de Administrador
**Como** un administrador del sistema  
**Quiero** acceder con doble autenticación  
**Para** garantizar la seguridad del sistema

**Criterios de Aceptación:**
- Debo iniciar sesión con credenciales predeterminadas
- Después debo subir un archivo auth.ayd1 con contraseña encriptada
- Las dos contraseñas deben ser diferentes
- Solo después de ambas validaciones puedo acceder al panel de administración
- Si cualquier paso falla, debo ver un mensaje de error específico

**Estimación:** 8 puntos  
**Prioridad:** Alta

---

### Aprobar Empresas
**Como** un administrador  
**Quiero** revisar y aprobar solicitudes de empresas  
**Para** controlar qué empresas pueden publicar ofertas

**Criterios de Aceptación:**
- Debo ver una lista de empresas pendientes de aprobación
- Para cada empresa debo ver: nombre, NIT, dirección, teléfono, giro de negocio, correo
- Debo poder aprobar o rechazar cada solicitud
- Las empresas aprobadas deben poder iniciar sesión
- Las empresas rechazadas no deben poder acceder al sistema

**Estimación:** 5 puntos  
**Prioridad:** Alta

---

### Gestionar Empresas Activas
**Como** un administrador  
**Quiero** ver y gestionar empresas activas  
**Para** mantener control sobre las empresas en la plataforma

**Criterios de Aceptación:**
- Debo ver una lista de todas las empresas aprobadas
- Debo poder dar de baja a cualquier empresa
- Cuando dé de baja una empresa, esta no debe poder iniciar sesión
- Debo poder ver la información completa de cada empresa

**Estimación:** 4 puntos  
**Prioridad:** Media

---

### Gestionar Usuarios
**Como** un administrador  
**Quiero** ver y gestionar usuarios registrados  
**Para** mantener control sobre los usuarios de la plataforma

**Criterios de Aceptación:**
- Debo ver una lista de todos los usuarios registrados
- Debo poder dar de baja a cualquier usuario
- Los usuarios dados de baja no deben poder iniciar sesión
- Debo poder ver la información completa de cada usuario

**Estimación:** 4 puntos  
**Prioridad:** Media

---

### Generar Reportes
**Como** un administrador  
**Quiero** generar reportes del sistema  
**Para** obtener información estadística de la plataforma

**Criterios de Aceptación:**
- Debo poder generar al menos 2 tipos de reportes diferentes
- Los reportes deben incluir información relevante como empresas con más ofertas publicadas
- Los reportes deben incluir categorías de empleo más buscadas
- Los reportes deben ser visualizables en pantalla
- Los reportes deben mostrar datos actualizados

**Estimación:** 6 puntos  
**Prioridad:** Media

---

## Funcionalidades del Usuario

### Ver Ofertas Laborales
**Como** un usuario autenticado  
**Quiero** ver todas las ofertas de trabajo disponibles  
**Para** conocer las oportunidades laborales

**Criterios de Aceptación:**
- Debo ver todas las ofertas activas en la página principal
- Para cada oferta debo ver: nombre del puesto, empresa, ubicación, sueldo
- Las ofertas deben estar ordenadas por fecha de publicación
- Debo poder navegar entre múltiples ofertas si hay muchas
- Solo debo ver ofertas de empresas activas

**Estimación:** 4 puntos  
**Prioridad:** Alta

---

### Buscar Empleo por Área
**Como** un usuario  
**Quiero** filtrar ofertas por área de interés  
**Para** encontrar trabajos específicos a mi campo

**Criterios de Aceptación:**
- Debo poder escribir un área de interés en un campo de búsqueda
- Debo poder seleccionar un área desde un ComboBox con áreas disponibles
- Los resultados deben mostrar solo ofertas que coincidan con el área seleccionada
- Debo ver la misma información que en la página principal
- Si no hay resultados, debo ver un mensaje informativo

**Estimación:** 5 puntos  
**Prioridad:** Alta

---

### Aplicar a Empleo
**Como** un usuario  
**Quiero** aplicar a una oferta de trabajo  
**Para** ser considerado para la posición

**Criterios de Aceptación:**
- Debo poder hacer clic en "Aplicar" en cualquier oferta
- Debo ver un modal o página con detalles completos de la oferta
- Debo poder subir mi CV en formato PDF únicamente
- Debo ver todos los detalles: puesto, ubicación, empresa, sueldo, tipo de contrato, jornada, modalidad, descripción, requerimientos
- Después de aplicar, debo recibir confirmación
- No debo poder aplicar dos veces a la misma oferta

**Estimación:** 8 puntos  
**Prioridad:** Alta

---

### Ver Mis Aplicaciones
**Como** un usuario  
**Quiero** ver el estado de mis aplicaciones  
**Para** hacer seguimiento a mis postulaciones

**Criterios de Aceptación:**
- Debo ver una lista de todas mis aplicaciones
- Para cada aplicación debo ver: nombre del puesto, empresa, lugar de trabajo, fecha de aplicación, estado actual
- Los estados posibles son: Postulado, CV Visto, Finalista, Proceso Finalizado
- Debo poder ver el historial completo de mis aplicaciones
- Las aplicaciones deben estar ordenadas por fecha más reciente

**Estimación:** 5 puntos  
**Prioridad:** Alta

---

### Eliminar Postulación
**Como** un usuario  
**Quiero** cancelar una aplicación que hice  
**Para** retirar mi candidatura

**Criterios de Aceptación:**
- Desde la lista de mis aplicaciones, debo poder eliminar cualquier postulación
- Debo ver un mensaje de confirmación antes de eliminar
- Una vez confirmado, la aplicación debe desaparecer de mi lista
- La empresa no debe ver más mi aplicación
- No debo poder eliminar aplicaciones que ya están en estado "Finalista"

**Estimación:** 4 puntos  
**Prioridad:** Media

---

## Funcionalidades de la Empresa

### Ver Aplicaciones Recibidas
**Como** una empresa  
**Quiero** ver todas las aplicaciones a mis ofertas  
**Para** gestionar el proceso de reclutamiento

**Criterios de Aceptación:**
- Debo ver todas las aplicaciones recibidas ordenadas por fecha más reciente
- Para cada aplicación debo ver: fecha, nombre completo del aplicante, puesto al que aplicó
- Debo poder filtrar aplicaciones por puesto de trabajo
- Debo poder ver el estado actual de cada aplicación
- Solo debo ver aplicaciones a ofertas que yo publiqué

**Estimación:** 5 puntos  
**Prioridad:** Alta

---

### Revisar CV de Aplicante
**Como** una empresa  
**Quiero** revisar el CV de los aplicantes  
**Para** evaluar su idoneidad para el puesto

**Criterios de Aceptación:**
- Debo poder hacer clic en cualquier aplicación para ver el CV
- El CV debe abrirse en formato PDF
- Una vez que abro el CV, el estado debe cambiar automáticamente a "CV Visto"
- Debo poder descargar el CV si es necesario
- Debo poder volver a la lista de aplicaciones fácilmente

**Estimación:** 6 puntos  
**Prioridad:** Alta

---

### Clasificar Aplicantes
**Como** una empresa  
**Quiero** cambiar el estado de las aplicaciones  
**Para** gestionar el proceso de selección

**Criterios de Aceptación:**
- Después de revisar un CV, debo poder marcarlo como "Finalista" o "No apto"
- Si marco como "Finalista", el sistema debe enviar automáticamente un correo al aplicante
- Si marco como "No apto", el estado debe cambiar a "Proceso Finalizado"
- Debo poder cambiar el estado de múltiples aplicaciones
- Los cambios deben reflejarse inmediatamente en la vista del usuario

**Estimación:** 7 puntos  
**Prioridad:** Alta

---

### Publicar Oferta de Trabajo
**Como** una empresa  
**Quiero** crear nuevas ofertas de trabajo  
**Para** atraer candidatos

**Criterios de Aceptación:**
- Debo poder acceder a un formulario de nueva oferta
- Debo completar todos los campos obligatorios: nombre del puesto, ubicación, empresa, sueldo, tipo de contrato, jornada, modalidad, descripción, requerimientos educativos, experiencia, idiomas, rango de edad
- Debo poder guardar la oferta como borrador o publicarla inmediatamente
- Una vez publicada, la oferta debe aparecer en la lista de usuarios
- Debo poder previsualizar cómo se verá la oferta

**Estimación:** 8 puntos  
**Prioridad:** Alta

---

### Ver Historial de Ofertas
**Como** una empresa  
**Quiero** ver todas mis ofertas publicadas  
**Para** gestionar mi historial de reclutamiento

**Criterios de Aceptación:**
- Debo ver una lista de todas mis ofertas: activas, finalizadas, canceladas
- Para cada oferta debo ver: nombre del puesto, fecha de publicación, estado, número de aplicaciones recibidas
- Debo poder filtrar por estado de la oferta
- Debo poder acceder a los detalles de cada oferta
- Debo poder ver las aplicaciones específicas para cada oferta

**Estimación:** 5 puntos  
**Prioridad:** Media

---

## Funcionalidades del Sistema

### Notificación a Finalistas
**Como** sistema  
**Quiero** enviar correos automáticamente  
**Para** notificar a los candidatos finalistas

**Criterios de Aceptación:**
- Cuando una empresa marca un aplicante como "Finalista", debo enviar un correo automáticamente
- El correo debe incluir información sobre los próximos pasos
- El correo debe incluir datos de contacto de la empresa
- Debo registrar que el correo fue enviado exitosamente
- Si el envío falla, debo registrar el error para reintento

**Estimación:** 6 puntos  
**Prioridad:** Alta

---

### Validación de Contraseñas
**Como** sistema  
**Quiero** validar la fortaleza de las contraseñas  
**Para** mantener la seguridad de las cuentas

**Criterios de Aceptación:**
- Debo validar que las contraseñas tengan mínimo 8 caracteres
- Debo validar que incluyan al menos una letra minúscula
- Debo validar que incluyan al menos una letra mayúscula
- Debo validar que incluyan al menos un número
- Debo mostrar mensajes de error específicos para cada criterio no cumplido
- Debo encriptar todas las contraseñas antes de almacenarlas

**Estimación:** 4 puntos  
**Prioridad:** Alta

---