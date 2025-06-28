## A. Autenticación

### 1. Registrar Usuario

**POST** `/register/user`
**Request JSON**

```json
{
  "Name": "Juan",
  "LastName": "Pérez",
  "CUI": "1234567890101",
  "Gender": "Masculino",
  "Address": "Ciudad de Guatemala",
  "Phone": "40123456",
  "DateOfBirth": "1990-05-20",
  "Email": "juan@mail.com",
  "Password": "Abc12345"
}
```

Se requiere de una fotografia y un pdf con el dpi

**Response 201**

```json
{
  "status": "success",
  "message": "Usuario registrado exitosamente."
}
```

### 2. Registrar Empresa

**POST** `/register/company`
**Request JSON**

```json
{
  "CompanyName": "MiConsultora",
  "NIT": "1234567-8",
  "Address": "Zona 10, Guatemala",
  "Phone": "41123456",
  "LineOfBusiness": "Recursos Humanos",
  "Email": "contacto@mic.com",
  "Password": "Xyz98765"
}
```

Se requiere de una fotografia

**Response 201**

```json
{
  "status": "success",
  "message": "Empresa registrada. Pendiente aprobación."
}
```

### 3. Login

**POST** `/login`
**Request JSON**


```json
{
  "Email": "juan@mail.com",
  "Password": "Abc12345"
}
```
**NOTA**: Acá dependerá la respuesta, si es usuario devuelve toda la info de un usuario, si es compañía o si es administrador

**Response 200 SI ES USUARIO** 

```json
{
  "status": "success", 
  "message": "Inicio de sesión exitoso",
  "entidad": "User",
  "Id": "1",
  "Name": "xxxx",
  "LastName": "xxxx",
  "CUI": "xxxx",
  "Gender": "xxxx",
  "Address": "xxxx",
  "Phone": "xxxx",
  "DateOfBirth": "xxxx",
  "Email": "xxxx",
}
```

**Response 200 SI ES COMPAÑIA** 

```json
{
  "status": "success", 
  "message": "Inicio de sesión exitoso",
  "entidad": "Company",
  "Id": "xxxx",
  "CompanyName": "xxxx",
  "NIT": "xxxx",
  "Address": "xxxx",
  "Phone": "xxxx",
  "LineOfBusiness": "xxxx",
  "Email": "xxxx",
  "state": "xxxx",
}
```

**Response 200 SI ES ADMINISTRADOR** 

```json
{
  "status": "success", 
  "message": "Inicio de sesión exitoso",
  "entidad": "Administrator",
  "Id": "xxxx",
  "User": "xxxx",
  "Email": "xxxx",
}
```
---
## B. FUNCIONALIDADES DEL ADMINISTRADOR


### 1. Listar empresas pendientes

**GET** `/companies/pending`
**Response 200**

```json
[
  {
    "CompanyId": 17,
    "CompanyName": "MiConsultora",
    "NIT": "1234567-8",
    "Address": "Zona 10, Guatemala",
    "Phone": "41123456",
    "LineOfBusiness": "Recursos Humanos",
    "Email": "contacto@mic.com"
  },
  {
    "CompanyId": 20,
    "CompanyName": "InnovaLab",
    "NIT": "7654321-0",
    "Address": "Zona 1, Antigua",
    "Phone": "42223344",
    "LineOfBusiness": "Consultoría",
    "Email": "contacto@innovalab.com"
  }
]
```

---

### 2. Aprobar o rechazar empresa

**POST** `/companies/{CompanyId}/decision`
*Request JSON*

El request que se envía debe ser el estado true o false, esto depende si desde el fontend se envía si se quiere activar o desactivar una empresa.

```json
{
  "approved": true
}
```

**Response 200**

```json
{
  "CompanyId": 20,
  "approved": true,
  "message": "Empresa aprobada."
}
```

---

### 3. Ver empresas aprobadas

**GET** `/companies/approved`
**Response 200**

```json
[
  {
    "CompanyId": 17,
    "CompanyName": "MiConsultora",
    "NIT": "1234567-8",
    "Address": "Zona 10, Guatemala",
    "Phone": "41123456",
    "LineOfBusiness": "Recursos Humanos",
    "Email": "contacto@mic.com"
  },
  {
    "CompanyId": 25,
    "CompanyName": "DataWorks",
    "NIT": "2345678-9",
    "Address": "Zona 5, Guatemala",
    "Phone": "43001234",
    "LineOfBusiness": "Análisis de Datos",
    "Email": "info@dataworks.com"
  }
]
```

---

### 4. Dar de baja (desactivar) empresa

**DELETE** `/companies/{CompanyId}`
**Response 200**

```json
{
  "message": "Empresa desactivada."
}
```

---

### 5. Listar todos los usuarios

**GET** `/users`
**Response 200**

```json
[
  {
    "UserId": 42,
    "Name": "Juan",
    "LastName": "Pérez",
    "CUI": "1234567890101",
    "Gender": "Masculino",
    "Address": "Ciudad de Guatemala",
    "Phone": "40123456",
    "DateOfBirth": "1990-05-20",
    "Email": "juan@mail.com",
    "Active": "Active"
  },
  {
    "UserId": 55,
    "Name": "María",
    "LastName": "López",
    "CUI": "1098765432101",
    "Gender": "Femenino",
    "Address": "Quetzaltenango",
    "Phone": "42345678",
    "DateOfBirth": "1992-08-15",
    "Email": "maria@mail.com",
    "Active": "Active"
  }
]
```

---

### 6. Dar de baja (desactivar) usuario

**DELETE** `/users/{UserId}`
**Response 200**

```json
{
  "message": "Usuario desactivado."
}
```

---

### 7. Generar reportes

**GET** `/reports?type=top_companies`
**Response 200**

```json
{
  "type": "top_companies",
  "data": [
    { "CompanyId": 17, "CompanyName": "MiConsultora", "jobs_posted": 12 },
    { "CompanyId": 20, "CompanyName": "InnovaLab",   "jobs_posted":  8 }
  ]
}
```

**GET** `/reports?type=top_categories`
**Response 200**

```json
{
  "type": "top_categories",
  "data": [
    { "AreaId": 3, "AreaName": "Desarrollo Web",    "applications_count": 120 },
    { "AreaId": 1, "AreaName": "Analista de Datos", "applications_count":  95 }
  ]
}
```
---
## C. FUNCIONALIDADES DE USUARIO


### 1. GET `/jobs`
**Descripción**: Obtiene todas las ofertas de trabajo activas mostrando nombre del puesto, empresa, ubicación y salario.
**Response 200**

```json
[
  {
  "AreaId":1,
  "AreaName":"desarrollo",
  "JobId": 101,
  "JobName": "Analista IT",
  "CompanyName": "MiConsultora",
  "Location": "Ciudad de Guatemala",
  "Salary": 5000.00,
  "TypeOfContract": "indefinite",
  "WorkDay": "full time",
  "Mode": "remote",
  "Description": "Responsable de análisis de requisitos y pruebas.",
  "Requirements": {
    "MinimumEducation": "Licenciatura",
    "YearsOfExperience": 2,
    "languages": "Inglés, Español",
    "MinimunAge": 25,
    "MaximunAge": 40
  },
  "PublicationDate": "2025-06-13T12:00:00Z"
  }
]
```

---  

### 2. GET `/jobs/{JobId}/applications/check?user_id={UserId}`
**Descripción**: Verifica si un usuario ya ha aplicado a una oferta específica.
**Response 200**

```json
{
  "exists": true
}
```
- `exists: true` si el usuario ya aplicó a la vacante.
- `exists: false` si el usuario NO ha aplicado a la vacante.

---  

### 3. POST `/users/{UserId}/cv`
**Descripción**: Registra la ruta del CV que el usuario sube al sistema y retorna datos de la carga.
**Response 201**

```json
{
  "CVId": 120,
  "UserId": 42,
  "PathArchive": "/uploads/cv_120.pdf",
  "UploadDate": "2025-06-15T10:20:30Z"
}
```
---  

### 4. POST `/jobs/{JobId}/applications`
**Descripción**: Permite que un usuario aplique a una vacante usando un CV previamente registrado.
**Response 201**

```json
{
  "ApplicationJobId": 780,
  "UserId": 42,
  "JobId": 101,
  "CVId": 120,
  "ApplicationDate": "2025-06-15T11:00:00Z",
  "ApplicationStatus": 1,
  "LastUpdateDate": "2025-06-15T11:00:00Z"
}
```
---  

### 5. GET `/users/{UserId}/applications`
**Descripción**: Lista todas las postulaciones realizadas por el usuario, con estado y detalles de cada vacante.
**Response 200**

```json
[
  {
    "ApplicationJobId": 550,
    "JobId": 101,
    "JobName": "Analista IT",
    "CompanyName": "MiConsultora",
    "Location": "Ciudad de Guatemala",
    "ApplicationDate": "2025-06-13T12:34:56Z",
    "ApplicationStatus": 1,
    "LastUpdateDate": "2025-06-13T12:34:56Z"
  },
  {
    "ApplicationJobId": 780,
    "JobId": 102,
    "JobName": "Desarrollador Backend",
    "CompanyName": "DataWorks",
    "Location": "Zona 5, Guatemala",
    "ApplicationDate": "2025-06-15T11:00:00Z",
    "ApplicationStatus": 1,
    "LastUpdateDate": "2025-06-15T11:00:00Z"
  }
]
```
---  

### 6. DELETE `/users/{UserId}/applications/{ApplicationJobId}`
**Descripción**: Elimina una postulación específica del usuario, devolviendo un mensaje de confirmación.
**Response 200**

```json
{
  "message": "Postulación eliminada."
}
```

## -------------FASE 2 USUARIOS--------------

### 7. GET `/jobs/{JobId}/print-pdf`

**Descripción**: Genera y descarga en PDF la oferta de empleo indicada.

*Parámetros de ruta*

```
JobId: int
```

**Response 200**

* Archivo PDF con la información de la oferta.

---

### 8. POST `/users/{UserId}/applications/{ApplicationJobId}/rating`

**Descripción**: Permite al usuario calificar a la empresa tras quedar finalista o completar el proceso.

*Request JSON*

```json
{
  "rating": 4,
  "comment": "Buen proceso, comunicación clara."
}
```

**Response 201**

```json
{
  "RatingId": 27,
  "CompanyId": 5,
  "UserId": 12,
  "Rating": 4,
  "Comment": "Buen proceso, comunicación clara.",
  "RatingDate": "2025-06-23T14:35:22.123456"
}
```

---

### 9. GET `/companies/{CompanyId}/ratings`

**Descripción**: Devuelve todas las calificaciones que han dejado los usuarios a una empresa, indicando quién calificó y el puesto.

*Parámetros de ruta*

```
CompanyId: int
```

**Response 200**

```json
[
  {
    "RatingId": 42,
    "UserId": 12,
    "UserName": "jorgue",
    "JobId": 34,
    "JobName": "Desarrollador Go",
    "Rating": 5,
    "Comment": "Proceso muy ágil y cordial",
    "RatingDate": "2025-06-23T14:35:22.123456"
  },
  {
    "RatingId": 43,
    "UserId": 15,
    "UserName": "Juan Pérez",
    "JobId": 37,
    "JobName": "Analista QA",
    "Rating": 3,
    "Comment": "Cumplieron pero tardaron en responder.",
    "RatingDate": "2025-06-22T10:12:05.000000"
  }
]
```

---

### 10. POST `/users/{UserId}/applications/{ApplicationJobId}/report`

**Descripción**: Envía un reporte contra la empresa después de finalizar el proceso de selección.

*Request JSON*

```json
{
  "category": "ética",
  "reason": "No respondieron en tiempo y faltó profesionalismo."
}
```

**Response 201**

```json
{
  "ReportId": 17,
  "UserId": 12,
  "CompanyId": 5,
  "Category": "ética",
  "Reason": "No respondieron en tiempo y faltó profesionalismo.",
  "ReportDate": "2025-06-23T15:10:05.123456",
  "Status": "pending"
}
```


---

## D. FUNCIONALIDADES DE EMPRESAS

### 1. GET `/companies/{CompanyId}/applications`
**Descripción**: Lista todas las aplicaciones recibidas para las vacantes de la empresa, ordenadas por fecha descendente.
**Response 200**

```json
[
  {
    "ApplicationJobId": 550,
    "ApplicationDate": "2025-06-15T14:22:10Z",
    "Name": "Juan",
    "LastName": "Pérez",
    "JobName": "Analista IT",
    "CVId": 99
  },
  {
    "ApplicationJobId": 551,
    "ApplicationDate": "2025-06-14T10:05:00Z",
    "Name": "María",
    "LastName": "López",
    "JobName": "Desarrollador Backend",
    "CVId": 120
  }
]
```

---

### 2. GET `/companies/{CompanyId}/applications/{ApplicationJobId}`
**Descripción**: Obtiene detalle de la aplicación e incluye PathArchive del CV.
**Response 200**

```json
{
  "ApplicationJobId": 550,
  "ApplicationDate": "2025-06-15T14:22:10Z",
  "ApplicationStatus": 1,
  "Name": "Juan",
  "LastName": "Pérez",
  "Email": "juan@mail.com",
  "JobName": "Analista IT",
  "Location": "Ciudad de Guatemala",
  "Salary": 5000.00,
  "PathArchive": "/uploads/cv_99.pdf"
}
```

---

### 3. PATCH `/companies/{CompanyId}/applications/{ApplicationJobId}`
**Descripción**: Actualiza el estado de la aplicación. Si es Finalista, envía correo al aplicante.
*Request JSON*

```json
{ "ApplicationStatus": 3 }
```

**Response 200**

```json
{
  "ApplicationJobId": 550,
  "status": 3,
  "message": "Estado actualizado y correo enviado."
}
```

---

### 4. POST `/companies/{CompanyId}/jobs`
**Descripción**: Publica una nueva vacante con sus requerimientos.
*Request JSON*

```json
{
  "JobName": "Diseñador UX/UI",
  "Location": "Guatemala",
  "Salary": 5500.00,
  "Area":3,
  "TypeOfContract": "indefinite",
  "WorkDay": "full time",
  "Mode": "remote",
  "Description": "Diseño de interfaces y experiencia de usuario.",
  "MinimumEducation": "Licenciatura",
  "YearsOfExperience": 3,
  "languages": "Inglés",
  "MinimunAge": 24,
  "MaximunAge": 40
  "IsUrgent":"Yes"/"No",
}
```

**Response 201**

```json
{
  "JobId": 115,
  "message": "Vacante publicada."
}
```

---

### 5. GET `/companies/{CompanyId}/jobs/history`
**Descripción**: Lista todas las vacantes (active, finalized, canceled).
**Response 200**

```json
[
  {
    "JobId": 90,
    "JobName": "Auditor Financiero",
    "State": "finalized",
    "PublicationDate": "2025-05-01T09:00:00Z"
  },
  {
    "JobId": 101,
    "JobName": "Analista IT",
    "State": "active",
    "PublicationDate": "2025-06-13T12:00:00Z"
  },
  {
    "JobId": 102,
    "JobName": "Desarrollador Backend",
    "State": "canceled",
    "PublicationDate": "2025-04-20T15:30:00Z"
  }
]
```

## --------------FASE 2---------------------

### 6. GET `/companies/{CompanyId}/profile`

**Descripción**: Obtener el perfil de una empresa
*Request JSON*

```json
{
  "CompanyId": 5 
}
```

**Response 200**
```json
{
  "CompanyId": 1,
  "CompanyName": "TechSolutions",
  "NIT": "1234567-8",
  "Address": "Zona 10, Guatemala",
  "Phone": "41234567",
  "LineOfBusiness": "Software",
  "Email": "contacto@techsol.com",
  "IsEmailVerified": "Yes",
  "InstallationPhotoPath": null
}
```

### 7. PUT `/companies/{CompanyId}/profile`
**Descripción**:ACTUALIZA el perfil de una empresa
*Request JSON*

```json
{
  "Address": "Zona 9, Guatemala",
  "Phone": "41230000"
}
```

**Response 200**
```json
{
  "CompanyId": 5,
  "message": "Perfil actualizado."
}
```


### 8. PUT `/companies/{CompanyId}/jobs/{JobId}`
**Descripción**:MODIFICA una vez una oferta de trabajo
*Request JSON*

```json
{
  "Salary": 7500.00,
  "IsUrgent": "No"
}
```

**Response 200**
```json
{
  "JobId": 1,
  "message": "Oferta actualizada correctamente."
}

```


### 9. POST `/companies/{CompanyId}/jobs/{JobId}/finalize`
**Descripción**:Finaliza el proceso de selección para un puesto


**Response 200**
```json
{
  "JobId": 1,
  "message": "Proceso finalizado y notificaciones encoladas."
}
```


### 10. POST `/companies/{CompanyId}/applications/{ApplicationJobId}/report-user`
**Descripción**:Permite que una empresa reporte a un usuario tras finalizarse el proceso.
*Request JSON*

```json
{
  "category": "conducta inapropiada",
  "reason": "Se portó mal en entrevista."
}
```

**Response 200**
```json
{
  "ReportId": 1,
  "CompanyId": 1,
  "UserId": 1,
  "Category": "conducta inapropiada",
  "Reason": "Se portó mal en entrevista.",
  "ReportDate": "2025-06-23T<timestamp>",
  "Status": "pending"
}
```

### 11. GET `/companies/{CompanyId}/jobs`
**Descripción**: Obtiene todas las ofertas de trabajo que ha hecho la empresa.

**Response 200**
```json
[
  {
    "JobId": 5,
    "CompanyId": 3,
    "AreaId": 2,
    "AreaName": "ConsultorÃ\u00ada IT",
    "JobName": "Prueba2",
    "Location": "guate",
    "Salary": "1.00",
    "TypeOfContract": "indefinite",
    "WorkDay": "half-time",
    "Mode": "in person",
    "Description": "1",
    "IsUrgent": "No",
    "IsModified": "Yes",
    "PublicationDate": "2025-06-24T10:36:33",
    "State": "active",
    "MinimumEducation": "Universidad",
    "YearsOfExperience": 0,
    "languages": "Inglés",
    "MinimunAge": 1,
    "MaximunAge": 20
  },
  ...
]
```

### 12. GET `/companies/{CompanyId}/users/{UserId}/report-exists`
**Descripción**: Verifica si un usuario ya ha sido reportado.

**Response 200**
```json

{
  true/false
}
```


---