# Requerimientos Funcionales

## Registro de Usuarios

El sistema debe permitir el registro de usuarios regulares con la información personal requerida.

## Registro de Empresas

El sistema debe permitir el registro de empresas con la información empresarial requerida.

## Autenticación de Usuarios

El sistema debe permitir que los usuarios inicien sesión sin necesidad de aprobación previa.

## Autenticación de Empresas

El sistema debe permitir que las empresas inicien sesión solo después de ser aprobadas por el administrador.

## Autenticación de Administrador

El sistema debe implementar un sistema de doble autenticación para el administrador mediante credenciales predeterminadas y archivo auth.ayd1.

## Gestión de Solicitudes de Empresas

El administrador debe poder visualizar, aceptar o rechazar solicitudes de registro de empresas.

## Gestión de Empresas Activas

El administrador debe poder visualizar todas las empresas activas y dar de baja cualquier empresa.

## Gestión de Usuarios

El administrador debe poder visualizar todos los usuarios registrados y dar de baja cualquier usuario.

## Generación de Reportes

El sistema debe generar al menos dos reportes informativos sobre el uso de la aplicación.

## Visualización de Ofertas Laborales

Los usuarios deben poder visualizar todas las ofertas de trabajo activas en la página principal.

## Búsqueda de Empleo por Área

Los usuarios deben poder buscar empleos filtrando por área de interés.

## Aplicación a Ofertas Laborales

Los usuarios deben poder aplicar a ofertas laborales cargando su CV en formato PDF.

## Seguimiento de Aplicaciones

Los usuarios deben poder visualizar el estado de sus aplicaciones laborales.

## Eliminación de Postulaciones

Los usuarios deben poder eliminar sus candidaturas con confirmación previa.

## Gestión de Aplicaciones Recibidas

Las empresas deben poder visualizar todas las aplicaciones recibidas ordenadas por fecha.

## Procesamiento de Aplicaciones

Las empresas deben poder revisar CVs y cambiar el estado de las aplicaciones.

## Publicación de Ofertas Laborales

Las empresas deben poder publicar nuevas ofertas de trabajo con toda la información requerida.

## Notificación a Finalistas

El sistema debe enviar correos electrónicos automáticamente cuando un aplicante es clasificado como finalista.

## Historial de Publicaciones

Las empresas deben poder visualizar el historial de todos sus puestos publicados.

## Validación de Contraseñas

El sistema debe validar que las contraseñas cumplan con los criterios de seguridad establecidos.

## Encriptación de Contraseñas

El sistema debe almacenar todas las contraseñas de forma encriptada en la base de datos.

## Funcionalidades de Filtrado y Búsqueda
### Filtros avanzados para usuarios

El sistema debe permitir filtrar ofertas por fecha de publicación
El sistema debe permitir filtrar ofertas por lugar de trabajo
El sistema debe permitir filtrar ofertas por jornada laboral
El sistema debe permitir filtrar ofertas por modalidad de trabajo

### Filtros para empresas

El sistema debe permitir a las empresas filtrar sus ofertas por fecha de publicación
El sistema debe permitir filtrar por jornada laboral
El sistema debe permitir filtrar por modalidad de trabajo

## Sistema de Calificaciones
### Calificación de empresas

El sistema debe permitir calificar empresas de 0 a 5 estrellas
El sistema debe permitir agregar descripción a la calificación
El sistema debe permitir calificar solo procesos como finalista o finalizados

## Visualización de calificaciones

El sistema debe mostrar calificaciones de empresas a usuarios
El sistema debe mostrar nombre del usuario calificador y puesto referenciado
El administrador debe poder ver reporte de calificaciones por empresa

### Reportes adicionales del administrador

El sistema debe generar reporte de empresas con más solicitudes publicadas
El sistema debe generar reporte de categorías de empleo más buscadas
El sistema debe generar al menos 3 reportes adicionales diferentes a Fase 1
El sistema debe permitir exportar reportes en formato PDF

# Requerimientos No Funcionales

## Seguridad de Autenticación

El sistema debe implementar medidas de seguridad robustas para la autenticación de usuarios.

## Formatos de Archivo

El sistema debe aceptar únicamente archivos CV en formato PDF.

## Usabilidad de Interfaz

La interfaz debe ser intuitiva y fácil de usar para todos los tipos de usuarios.

## Gestión de Estados

El sistema debe mantener un control preciso de los estados de las aplicaciones laborales.

## Notificaciones por Correo

El sistema debe ser capaz de enviar correos electrónicos de forma automática y confiable.

## Almacenamiento de Datos

Toda la información debe almacenarse en una base de datos relacional.


## Disponibilidad

El sistema debe estar disponible 99% del tiempo
El envío de correos debe tener mecanismo de reintento en caso de fallo
Los reportes deben poder generarse en cualquier momento

## Escalabilidad

El sistema debe soportar múltiples filtros simultáneos sin degradación
La generación de reportes debe ser eficiente con grandes volúmenes de datos
El sistema de calificaciones debe escalar con el crecimiento de usuarios

## Compatibilidad

Soporte para archivos PDF únicamente para CVs
Compatibilidad con principales navegadores web
Soporte para visualización en dispositivos móviles