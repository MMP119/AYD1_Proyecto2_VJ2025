# API – Pruebas Unitarias

## 1. Instalar dependencias

Asegúrate de tener Python 3.8+ y un entorno virtual:

```bash
python -m venv .venv
source .venv/bin/activate
```

Instala los paquetes requeridos:

```bash
pip install fastapi uvicorn aiomysql bcrypt httpx pytest pytest-asyncio
```

## 2. Configurar variables de entorno

Si tu base de datos necesita configuración:

```bash
export DB_HOST=localhost
export DB_USER=tu_usuario
export DB_PASSWORD=tu_contraseña
export DB_NAME=tu_base_de_datos
```

## 3. Ejecutar el servidor (opcional)

Para probar manualmente:

```bash
uvicorn API.main:app --reload
```

## 4. Ejecutar las pruebas con pytest

Desde la carpeta `Backend/API`:

```bash
pytest -q
```

Opcionalmente, para más detalles:

```bash
pytest --disable-warnings --maxfail=1
```
