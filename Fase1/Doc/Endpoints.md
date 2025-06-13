## A. Autenticación

### 1. Registrar Usuario

**POST** `/auth/register/user`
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

**POST** `/auth/register/company`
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

## B. Módulo Usuario

### 8. Listar Ofertas

**GET** `/jobs`
**Response 200**

```json
[
  {
    "JobId": 101,
    "JobName": "Analista IT",
    "Location": "Guatemala",
    "Salary": 5000.00,
    "TypeOfContract": "indefinite",
    "WorkDay": "full time",
    "Mode": "remote",
    "PublicationDate": "2025-06-13T12:00:00Z",
    "State": "active"
  }
]
```

### 9. Ver Detalle de Oferta

**GET** `/jobs/{JobId}`
**Response 200**

```json
{
  "JobId": 101,
  "CompanyId": 17,
  "AreaId": 3,
  "JobName": "Analista IT",
  "Location": "Guatemala",
  "Salary": 5000.00,
  "TypeOfContract": "indefinite",
  "WorkDay": "full time",
  "Mode": "remote",
  "Description": "…",
  "PublicationDate": "2025-06-13T12:00:00Z",
  "State": "active"
}
```

### 10. Subir CV (solo ruta)

**POST** `/users/{UserId}/cv`
**Request JSON**

```json
{
  "PathArchive": "/uploads/cv_99.pdf"
}
```

**Response 201**

```json
{
  "CVId": 99,
  "UserId": 42,
  "PathArchive": "/uploads/cv_99.pdf",
  "UploadDate": "2025-06-13T12:34:56Z"
}
```

### 11. Listar CVs de Usuario

**GET** `/users/{UserId}/cv`
**Response 200**

```json
[
  {
    "CVId": 99,
    "PathArchive": "/uploads/cv_99.pdf",
    "UploadDate": "2025-06-13T12:34:56Z"
  }
]
```

### 12. Aplicar a Vacante

**POST** `/jobs/{JobId}/applications`
**Request JSON**

```json
{
  "UserId": 42,
  "CVId": 99
}
```

**Response 201**

```json
{
  "ApplicationJobId": 550,
  "UserId": 42,
  "JobId": 101,
  "CVId": 99,
  "ApplicationDate": "2025-06-13T12:34:56Z",
  "ApplicationStatus": 1,
  "LastUpdateDate": "2025-06-13T12:34:56Z"
}
```

### 13. Listar Mis Postulaciones

**GET** `/users/{UserId}/applications`
**Response 200**

```json
[
  {
    "ApplicationJobId": 550,
    "JobId": 101,
    "CVId": 99,
    "ApplicationDate": "2025-06-13T12:34:56Z",
    "ApplicationStatus": 1,
    "LastUpdateDate": "2025-06-13T12:34:56Z"
  }
]
```

### 14. Eliminar Postulación

**DELETE** `/users/{UserId}/applications/{ApplicationJobId}`
**Response 200**

```json
{
  "message": "Postulación eliminada."
}
```

---

## D. Módulo Empresa

### 15. Listar Mis Vacantes

**GET** `/companies/{CompanyId}/jobs`
**Response 200**

```json
[
  {
    "JobId": 101,
    "JobName": "Analista IT",
    "State": "active"
  }
]
```

### 16. Historial de Vacantes

**GET** `/companies/{CompanyId}/jobs/history`
**Response 200**

```json
[
  {
    "JobId": 90,
    "JobName": "QA Tester",
    "State": "finalized"
  }
]
```

### 17. Crear Vacante

**POST** `/companies/{CompanyId}/jobs`
**Request JSON**

```json
{
  "AreaId": 3,
  "JobName": "Desarrollador Backend",
  "Location": "Guatemala",
  "Salary": 6000.00,
  "TypeOfContract": "indefinite",
  "WorkDay": "full time",
  "Mode": "remote",
  "Description": "Desarrollo de microservicios en Python"
}
```

**Response 201**

```json
{
  "JobId": 102,
  "message": "Vacante publicada."
}
```

### 18. Actualizar Vacante

**PUT** `/companies/{CompanyId}/jobs/{JobId}`
**Request JSON** (mismos campos que en creación)

```json
{
  "AreaId": 3,
  "JobName": "Desarrollador Backend Senior"
}
```

**Response 200**

```json
{
  "message": "Vacante actualizada."
}
```

### 19. Eliminar Vacante

**DELETE** `/companies/{CompanyId}/jobs/{JobId}`
**Response 200**

```json
{
  "message": "Vacante eliminada."
}
```

### 20. Listar Aplicaciones Recibidas

**GET** `/companies/{CompanyId}/applications`
**Response 200**

```json
[
  {
    "ApplicationJobId": 550,
    "UserId": 42,
    "ApplicationStatus": 1
  }
]
```

### 21. Ver Detalle de Aplicación

**GET** `/companies/{CompanyId}/applications/{ApplicationJobId}`
**Response 200**

```json
{
  "ApplicationJobId": 550,
  "CVId": 99,
  "ApplicationStatus": 1,
  "applicant_info": {
    "UserId": 42,
    "Name": "Juan"
  }
}
```

### 22. Actualizar Estado de Aplicación

**PATCH** `/companies/{CompanyId}/applications/{ApplicationJobId}`
**Request JSON**

```json
{
  "ApplicationStatus": 2
}
```

**Response 200**

```json
{
  "ApplicationJobId": 550,
  "status": 2,
  "message": "Estado actualizado y correo enviado."
}
```

---

## E. Módulo Administrador

### 23. Listar Empresas Pendientes

**GET** `/admin/companies/pending`
**Response 200**

```json
[
  {
    "CompanyId": 17,
    "CompanyName": "MiConsultora"
  }
]
```

### 24. Aprobar/Rechazar Empresa

**POST** `/admin/companies/{CompanyId}/decision`
**Request JSON**

```json
{
  "approved": true
}
```

**Response 200**

```json
{
  "CompanyId": 17,
  "approved": true,
  "message": "Empresa aprobada."
}
```

### 25. Listar Todas las Empresas

**GET** `/admin/companies`
**Response 200**

```json
[
  { "CompanyId": 17, "CompanyName": "MiConsultora" }
]
```

### 26. Desactivar Empresa

**DELETE** `/admin/companies/{CompanyId}`
**Response 200**

```json
{
  "message": "Empresa desactivada."
}
```

### 27. Listar Usuarios Registrados

**GET** `/admin/users`
**Response 200**

```json
[
  { "UserId": 42, "Name": "Juan" }
]
```

### 28. Desactivar Usuario

**DELETE** `/admin/users/{UserId}`
**Response 200**

```json
{
  "message": "Usuario desactivado."
}
```

### 29. Generar Reportes

**GET** `/admin/reports?type=top_companies`
**Response 200**

```json
{
  "type": "top_companies",
  "data": [
    { "CompanyId": 5, "CompanyName": "TechCorp", "jobs_posted": 12 }
  ]
}
```

---
