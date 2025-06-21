# Manual Técnico – TechTrabajo

## 1. Introducción
TechTrabajo es una plataforma de gestión de ofertas de empleo y postulaciones.  
Este manual describe la arquitectura, configuración, despliegue y pruebas del backend/API.

## 2. Arquitectura General
- **API**: FastAPI (ASGI).
- **Base de datos**: MySQL (aiomysql).
- **Autenticación**: bcrypt.
- **Tests**: pytest + pytest-asyncio + HTTPX TestClient.
- **Despliegue**: Docker 

## 3. Tecnologías y Dependencias
```bash
fastapi==0.95.2
uvicorn==0.23.2
aiomysql==0.1.1
bcrypt==4.0.1
httpx==0.24.1
pytest==8.4.0
pytest-asyncio==0.21.0
```

## 4. Estructura del Proyecto
```
Fase1/
├── Backend/
│   ├── API/
│   │   ├── main.py
│   │   ├── routes/           # Endpoints organizados por recurso
│   │   └── tests/
│   │       ├── conftest.py   # fixtures: clean_db, seed StatesApplication
│   │       └── test_*.py
│   └── DB/
│       └── DBTechTrabajo.sql # Esquema e inserts
└── Doc/
    ├── ManualUsuario.md
    ├── PruebasUnitarias.md
    ├── Endpoints.md
    └── ManualTecnico.md      # Este documento
```

## 5. Configuración de Entorno
1. Crear y activar entorno virtual:
   ```bash
   python -m venv .venv
   source .venv/bin/activate
   ```
2. Variables de entorno:
   ```bash
   export DB_HOST=localhost
   export DB_USER=usuario
   export DB_PASSWORD=clave
   export DB_NAME=TechTrabajo
   ```
3. Instalar dependencias:
   ```bash
   pip install -r requirements.txt
   ```

## 6. Base de Datos
- Ejecutar script SQL:
  ```bash
  mysql -u $DB_USER -p $DB_NAME < Backend/DB/DBTechTrabajo.sql
  ```
- Tablas clave: User, Company, Administrator, Area, Job, PositionRequirement, CV, StatesApplication, JobApplication.
- Fixture `clean_db` en tests trunca tablas y siembra `StatesApplication`.

## 7. API – FastAPI
- Levantar servidor:
  ```bash
  uvicorn API.main:app --reload
  ```
- Rutas principales (en `routes/`):
  - Autenticación: `/register/user`, `/register/company`, `/login`
  - Administrador: `/companies/pending`, `/companies/{id}/decision`, `/companies/approved`, `/users`, `/reports`
  - Usuario: `/jobs`, `/jobs/{id}/applications`, `/users/{id}/cv`, `/users/{id}/applications`
  - Empresa: `/companies/{id}/jobs`, `/companies/{id}/applications`, `/companies/{id}/applications/{app_id}`, `/companies/{id}/jobs/history`

## 8. Ejemplo de Test con HTTPX
```python
# tests/test_jobs.py
def test_create_and_get_job(client):
    # ...existing code...
    res = client.post("/companies/1/jobs", json={ ... })
    job_id = res.json()["JobId"]
    assert client.get(f"/jobs/{job_id}").status_code == 200
```

## 9. Ejecución de Pruebas
```bash
# Desde Backend/API
pytest -v
```
- Fixtures: `clean_db`, `client`.

## 10. Despliegue con Docker (Opcional)
```yaml
version: '3.8'
services:
  db:
    image: mysql:8
    environment:
      MYSQL_DATABASE: TechTrabajo
      MYSQL_ROOT_PASSWORD: root
    volumes:
      - db_data:/var/lib/mysql
  api:
    build: ./Backend/API
    command: uvicorn main:app --host 0.0.0.0 --reload
    ports:
      - "8000:8000"
    environment:
      - DB_HOST=db
      - DB_USER=root
      - DB_PASSWORD=root
      - DB_NAME=TechTrabajo
    depends_on:
      - db
volumes:
  db_data:
```

## 11. Mantenimiento y Contribuciones
- Seguir PEP8.
- Actualizar DBTechTrabajo.sql tras cambios de esquema.
- Añadir tests para nuevos endpoints.
- Documentar PRs y actualizar este manual.

## 12. Frontend

### 12.1 Tecnologías y Dependencias
- Node.js 14+  
- Gestor de paquetes: npm o yarn  
- Framework UI: React.js  
- Librerías principales:  
  - react-router-dom (ruteo)  
  - axios (llamadas HTTP)  
  - styled-components / CSS Modules (estilos)  
  - redux / context API (estado global, opcional)  

### 12.2 Estructura del Proyecto
```
frontend/
├── public/                 # index.html, favicon
├── src/
│   ├── components/         # componentes reutilizables
│   ├── pages/              # vistas principales
│   ├── services/           # wrappers de API (axios)
│   ├── hooks/              # custom hooks
│   ├── assets/             # imágenes, estilos globales
│   ├── App.jsx
│   └── index.jsx
├── .env                    # REACT_APP_API_URL=http://localhost:8000
└── package.json
```

### 12.3 Configuración y Ejecución
1. Instalar dependencias:
   ```bash
   cd frontend
   npm install
   # o yarn install
   ```
2. Variables de entorno (`.env`):
   ```ini
   REACT_APP_API_URL=http://localhost:8000
   ```
3. Arrancar en desarrollo:
   ```bash
   npm start
   ```
4. Generar build de producción:
   ```bash
   npm run build
   ```

### 12.4 Despliegue
- Servir la carpeta `build/` con un servidor estático (nginx, serve, etc.).  
- Asegurarse de reenviar rutas al `index.html` para soporte de SPA.

## 13. Seguridad
- Hashing de contraseñas: bcrypt con salt dinámico.  
- HTTPS obligatorio en producción (certificados TLS).  
- Gestión de tokens JWT con expiración corta para sesiones.  
- Protección contra CSRF en frontend (same-site cookies).  
- Validación y saneamiento de entradas (pydantic + middlewares).  
- Rate limiting: configurar FastAPI-Limiter o custom middleware.

## 14. Documentación de API
- OpenAPI generado automáticamente por FastAPI en `/docs` (Swagger UI) y `/redoc`.  
- Comandos para exportar JSON:
  ```bash
  curl http://localhost:8000/openapi.json > openapi.json
  ```
- Postman Collection (opcional): `Doc/postman_collection.json`.


## 15. Alertas y Notificaciones
- Integración con servicios (Slack, email) vía webhooks.  
