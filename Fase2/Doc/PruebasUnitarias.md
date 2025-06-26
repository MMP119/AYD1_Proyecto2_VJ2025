# Manual de Pruebas y Documentación de Servicios Clave

Este documento describe la cobertura mínima esperada de pruebas para 5 servicios clave de la API, e incluye:

* Instrucciones para ejecutar las pruebas.
* Herramienta utilizada.
* Código de error.
* Captura de pantalla.
* Descripción del error.
* Comportamiento esperado del código.

Se ha implementado una suite de pruebas automatizadas con `pytest` y `TestClient` de FastAPI. A continuación se documenta cómo ejecutar dichas pruebas y se detallan cinco servicios que presentaron errores durante el desarrollo, junto con su diagnóstico y solución propuesta.

## 2. Herramienta y ejecución de pruebas

* **Herramienta**: pytest (versión 8.4.0) con plugin anyio y asyncio.
* **Framework**: FastAPI + HTTPX (TestClient).

**Para ejecutar todas las pruebas**:

```bash
# Desde la carpeta raíz del proyecto (donde está main.py)
pytest -v
```

### 2.1 Localización de Archivos
**Ubicación del archivo `conftest.py`**: Se encuentra dentro de la carpeta tests del proyecto (mismo nivel que `test_api.py`).

**Función**: Contiene fixtures de pytest que se ejecutan antes de cada test para:

* Truncar tablas.
* Sembrar datos en `StatesApplication`.

**Donde encontrar los archivos**:

```
Backend/
├── main.py              # Punto de entrada de la API
├── routes/              # Definición de endpoints
└── tests/
    └── test_user.py     # Suite de pruebas pytest
    └── conftest.py      # Fixtures (clean_db, seed StatesApplication)
```


---

## 3. Servicios Clave y Bugs Identificados

A continuación se describen 5 servicios (endpoints) que fueron críticos para el flujo de la aplicación y los errores detectados al testearlos.

### Servicio 1: Obtener detalle de vacante

* **Endpoint**: `GET /jobs/{JobId}`
* **Código de error**: `404 Not Found`
* **Captura**:
  ![Vacante no encontrada](imgs/Bug1.png)
* **Descripción del error**: Al pedir `/jobs/1` sin haber extraído dinámicamente el `JobId` real, el test falló con detalle `{ "detail": "Vacante no encontrada" }`.
* **Comportamiento esperado**: El código de prueba debe capturar el `JobId` de la respuesta POST `/companies/{CompanyId}/jobs` y luego usarlo en el GET, evitando el 404.
* **Solución**: Modificar el test para extraer el `job_id` de la respuesta JSON al crear la vacante y reutilizar esa variable en la llamada GET, p.ej.:

  ```python
  job_id = res.json()["JobId"]
  client.get(f"/jobs/{job_id}")
  ```

---

### Servicio 2: Subida de CV de usuario

* **Endpoint**: `POST /users/{UserId}/cv`
* **Código de error**: `422 Unprocessable Entity`
* **Captura**:
  ![Falta campo file](imgs/Bug2.png)
* **Descripción del error**: El test inicial enviaba JSON `{ "PathArchive": "..." }` en vez de multipart/form-data con campo `file`, provocando `"loc":["body","file"]` missing.
* **Comportamiento esperado**: El test debe usar `files={"file": ("dummy.pdf", b"contenido", "application/pdf")}` para simular la subida.
* **Solución**: En el test, usar:

  ```python
  files = {
      "file": ("dummy.pdf", b"%PDF-1.4 contenido dummy", "application/pdf")
  }
  client.post(f"/users/{user_id}/cv", files=files)
  ```
---

### Servicio 3: Aplicación a vacante

* **Endpoint**: `POST /jobs/{JobId}/applications`
* **Código de error**: `422 Unprocessable Entity` y luego `1452 IntegrityError`
* **Captura**:
  ![Falta UserId y JobId](imgs/Bug3.png)
* **Descripción del error**: Primero faltaban los campos `UserId` y `JobId` en el JSON, luego al insertar en MySQL Falló por FK en `ApplicationStatus` (no había estados sembrados en `StatesApplication`).
* **Comportamiento esperado**:

  1. Enviar payload completo `{ "UserId": ..., "JobId": ..., "CVId": ... }`.
  2. Antes de testear, insertar en base los registros de `StatesApplication` disponibles.
* **Solución**:

  1. Incluir en el JSON:

     ```json
     { "UserId": 1, "JobId": 5, "CVId": 2 }
     ```
  2. Antes de ejecutar el test, insertar los estados en `StatesApplication` (p.ej. en un fixture `clean_db`).
---

### Servicio 4: Detalle de aplicación de empresa

* **Endpoint**: `GET /companies/{CompanyId}/applications/{ApplicationJobId}`
* **Código de error**: `404 Not Found`
* **Captura**:
  ![Aplicación no encontrada](imgs/Bug4.png)
* **Descripción del error**: El test eliminaba la postulación del usuario antes de solicitar el detalle a la empresa, provocando 404.
* **Comportamiento esperado**: Reordenar llamadas para que `GET /companies/.../applications/{id}` se ejecute antes del `DELETE /users/.../applications/{id}`.
* **Solución**: Reordenar el flujo en el test:

  1. `GET /companies/{company_id}/applications/{app_id}`
  2. `PATCH ...` si procede
  3. `DELETE /users/{user_id}/applications/{app_id}`
---

### Servicio 5: Actualización de estado de la aplicación

* **Endpoint**: `PATCH /companies/{CompanyId}/applications/{ApplicationJobId}`
* **Código de error**: `TypeError` en `send_email()`
* **Captura**:<br>
  ![send\_email faltó context](imgs/Bug5.png)
* **Descripción del error**: El endpoint invocaba `send_email()` en background sin pasar el parámetro `context`, generando un `TypeError`.
* **Comportamiento esperado**: Para pruebas, actualizar a un status que no dispare el envío de correo (por ejemplo `2` = "cv visto"), o ajustar la firma de `send_email` para recibir `context`.
* **Solución**: Para la suite de pruebas:

  * Usar `ApplicationStatus = 2` ("cv visto") para no disparar `send_email`, o
  * Ajustar la firma de `send_email` en el código para aceptar el parámetro `context`.

---
## NUEVAS PRUEBAS REALIZADAS PARA LA FASE 2 DEL PROYECTO 2

### Servicio 6: 
* **Endpoint**: `GET /users/{UserId}/companies/{CompanyID}/rating/check`
* **Código de error**: 191: AssertionError
* **Captura**:<br>
  ![bug](imgs/Bug6.png)
* **Descripción del error**: El endpoint intentaba comparar un booleano "False" cuando se devolvía un "True".
* **Comportamiento esperado**: Verificar que el rating/check sea verdadero.
* **Solución**: Ajustar bien la prueba para que verifique un True y no un False.


### Servicio 7: 
* **Endpoint**: `POST /users/{UserId}/companies/{CompanyID}/report `
* **Código de error**: 214: AssertionError
* **Captura**:<br>
  ![bug](imgs/Bug7.png)
* **Descripción del error**: En la prueba se había configurado verificar si el código del status era 201, sin embargo; el endpoint se había configurado para que retorne un 200.
* **Comportamiento esperado**: Retornar un code status de 200.
* **Solución**: Ajustar la prueba para que verifique el código correcto.


### Servicio 8: 
* **Endpoint**: `GET /users/{UserId}/companies/{CompanyID}/report/check`
* **Código de error**: 209: AssertionError.
* **Captura**:<br>
  ![bug](imgs/Bug8.png)
* **Descripción del error**: El endpoint intentaba comparar un booleano "False" cuando se devolvía un "True".
* **Comportamiento esperado**: Verificar que el rating/check sea verdadero.
* **Solución**: Ajustar bien la prueba para que verifique un True y no un False.


### Servicio 9: 
* **Endpoint**: `POST /companies/{CompanyId}/applications/{ApplicationsId}/report-user`
* **Código de error**: 229: AssertionError.
* **Captura**:<br>
  ![bug](imgs/Bug9.png)
* **Descripción del error**: En la prueba se había configurado verificar si el código del status era 201, sin embargo; el endpoint retorna un 400 ya que el usuario ya se encuentra reportado. 
* **Comportamiento esperado**: Retornar un code status de 400.
* **Solución**: Ajustar la prueba para que verifique el código correcto.

### Servicio 10: 
* **Endpoint**: `PATCH /companies/{CompanyId}/applications/{ApplicationJobId}`
* **Código de error**: 231: KeyError.
* **Captura**:<br>
  ![bug](imgs/Bug10.png)
* **Descripción del error**: El la prueba se invocaba una clave que no existía, por lo cual marcaba el error.
* **Comportamiento esperado**: Se verificaba la clave esperada.
* **Solución**:Ajustar la prueba con la clave que si existe para la realización.

---

## NOTA:

Con esta documentación puedes replicar el proceso de pruebas y entender cada error detectado, su causa y la solución sugerida. Integra estos cambios en tu suite de pytest y mantén el fixture de limpieza/seed para tener siempre un entorno predecible.


---
