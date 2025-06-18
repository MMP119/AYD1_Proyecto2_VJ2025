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
  "UserId": "1",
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
  "CompanyId": "xxxx",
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
  "AdminId": "xxxx",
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

### 2. GET `/jobs/{JobId}`
**Descripción**: Obtiene el detalle completo de una oferta específica, incluyendo área, tipo de contrato, modo de trabajo, descripción y requisitos.
**Response 200**

```json
{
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
```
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
**Descripción**: Actualiza el estado de la aplicación. Si es finalista (asumiento un status 3), envía correo al aplicante.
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
  "TypeOfContract": "indefinite",
  "WorkDay": "full time",
  "Mode": "remote",
  "Description": "Diseño de interfaces y experiencia de usuario.",
  "MinimumEducation": "Licenciatura",
  "YearsOfExperience": 3,
  "languages": "Inglés",
  "MinimunAge": 24,
  "MaximunAge": 40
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

---
