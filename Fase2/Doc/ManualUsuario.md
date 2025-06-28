# Manual de Usuario – TechTrabajo

## Índice
1. Acceso a la plataforma  
2. Estructura de la interfaz  
3. Funcionalidades por rol  
   3.1 Usuario  
   3.2 Empresa  
   3.3 Administrador  
4. Cierre de sesión  
5. Soporte  

---

## 1. Acceso a la plataforma

### 1.1 Pantalla de Login
Al abrir la aplicación se muestra el formulario de inicio de sesión con:
- Campo **Correo Electrónico**  
- Campo **Contraseña**  
- Botón **Iniciar Sesión**  
- Enlace a registro  
  
![imagen](imgs/manualUsuario/login.png)

### 1.2 Registro
Desde Login, pulsar “Regístrate” para elegir perfil:
- **Usuario**: Nombre, Apellido, CUI, Género, Dirección, Teléfono, Fecha de nacimiento, Correo, Contraseña  
- **Empresa**: Nombre de la empresa, NIT, Dirección, Teléfono, Giro, Correo, Contraseña  

![imagen](imgs/manualUsuario/registroU.png)

---

## 2. Estructura de la interfaz

### 2.1 Barra Lateral (Sidebar)
- Menú dinámico según rol (Dashboard, gestión, ofertas, reportes…)  
- Cada enlace lleva a una ruta protegida  

![imagen](imgs/manualUsuario/sidebar.png)

### 2.2 Barra Superior (Navbar)
- Muestra saludo con el nombre de usuario  
- Botón **Cerrar sesión**  

![imagen](imgs/manualUsuario/navbar.png)

---

## 3. Funcionalidades por rol

### 3.1 Usuario
1. **Ofertas de Trabajo**  
   - Lista con tarjetas de cada oferta  
   - Filtros por nombre y área  
   - Botón **Aplicar** abre un modal con detalle de la vacante  
   - Subida de CV en PDF y envío de postulación  

![imagen](imgs/manualUsuario/ofertaTrabajo.png)

![imagen](imgs/manualUsuario/ofertaTrabajo2.png)

2. **Empresas**  
   - Se listan todas la empresas registradas.
   - Puede ver ofertas activas de dichas empresas.  
   - Si se encuentra con un proceso de Finalista o bien en proceso finalizado, podrá calificar o bien, reportar a la empresa.  

![imagen](imgs/manualUsuario/Empresas.png)

3. **Mis Postulaciones**  
   - Tabla con trabajos aplicados  
   - Columnas: Trabajo, Empresa, Ubicación, Fecha aplicación, Última actualización, Estado, Acción  
   - Botón **Eliminar** para cancelar postulación  

![imagen](imgs/manualUsuario/misPostulaciones.png)

4. **Perfil**  
   - Se visualizan todos los datos del usuario.  
   - Podrá actualizar los datos del usuario.    

![imagen](imgs/manualUsuario/perfilUsuario.png)

---

### 3.2 Empresa
1. **Gestión de Aplicaciones**  
   - Tabla de postulaciones recibidas  

![imagen](imgs/manualUsuario/gestionAplicaciones.png)

2. **Atender Aplicación**  
   - Tabla de postulaciones recibidas  
   - Ver detalle de cada aplicación (datos del candidato y enlace al CV)  
   - Botones para cambiar estado: CV visto, Finalista, No apto  
   - Si se encuentra en estado de "Proceso Finalizado" podrá reportar al usuario.

![imagen](imgs/manualUsuario/atenderAplicacion.png)

3. **Crear Ofertas de Trabajo**  
   - Formulario con campos: Nombre del puesto, Ubicación, Salario, Tipo de contrato, Jornada, Modalidad, Descripción, Educación mínima, Años de experiencia, Idiomas, Rango de edad  
   - Botón **Publicar Vacante**  

![imagen](imgs/manualUsuario/ofertasTrabajoEmpresa.png)

4. **Historial Ofertas de Trabajo**  
   - Tabla con vacantes pasadas  
   - Columnas: Nombre del puesto, Estado, Fecha de publicación  
   - Así mismo, la empresa cuenta con un botón para finalizar el proceso totalmente y enviar un email a todas las personas que han participado, este email indica que el proceso se ha cerrado y no se han seleccionado.

![imagen](imgs/manualUsuario/historialEmpresa.png)

6. **Perfil**  
   - Se visualizan todos los datos de la empresa.  
   - Podrá actualizar los datos de la empresa. 

![imagen](imgs/manualUsuario/perfilEmpresa.png)


7. **Modificar/Gestionar Ofertas de Empleo**  
   - La empresa podrá filtrar sus ofertas de empleo de distintas maneras.
   - Se visualizan todas las ofetas de empleo que ha creado la empresa.
   - La empresa puede modificar sus ofertas de empleo, ESTO SOLO PUEDE REALIZARSE UNA VEZ.

![imagen](imgs/manualUsuario/gestionarEmpresa.png)
---

### 3.3 Administrador
1. **Inicio de Sesión**
    - Inicio de doble autenticación para el usuario.
    - Debe de cargar el archivo con la clave correspondiente para ingresar.

    ![imagen](imgs/manualUsuario/2fa.png)

2. **Empresas Pendientes**  
   - Tabla de empresas pendientes  
   - Botones **Aceptar** / **Rechazar** para cada fila  
   
   ![imagen](imgs/manualUsuario/empresasPendientes.png)

3. **Empresas Aprobadas**  
   - Tabla con empresas activas  
   - Botón **Dar de baja**  
   
   ![imagen](imgs/manualUsuario/empresasAprobadas.png)

4. **Gestión de Usuarios**  
   - Tabla con usuarios registrados  
   - Botón **Dar de baja** para desactivar cuentas  
   
   ![imagen](imgs/manualUsuario/gestionUsuarioAdmin.png)

5. **Reportes**  
   - Gráfico de Barras: empresas con más publicaciones  
   - Gráfico de Pastel: categorías más solicitadas  
   - El administrador cuenta con un panel adicional donde podrá descargar 3 reportes adicionales a los que se muestran en el portal.
   
   ![imagen](imgs/manualUsuario/reportes.png)

6. **Reporte Usuario Empresa**  
   - Se muestra una tabla con las distintas empresas reportadas, así como su motivo y fecha del reporte.
   - El administrador cuenta con una serie de botones para rechazar el reporte o bien dar de baja a la empresa.
   
   ![imagen](imgs/manualUsuario/reporteUsuarioEmpresa.png)


7. **Reporte Empresa Usuario**  
   - Se muestra una tabla con los distintos usuarios reportados, así como su motivo y fecha del reporte.
   - El administrador cuenta con una serie de botones para rechazar el reporte o bien dar de baja al usuario.
   
   ![imagen](imgs/manualUsuario/reporteEmpresaUsuario.png)

---

## 4. Cierre de sesión
- Pulsar **Cerrar sesión** en la barra superior  
- Redirección automática a la pantalla de Login  

---

## 5. Soporte
Para consultas o incidencias, contacta a Grupo4 
