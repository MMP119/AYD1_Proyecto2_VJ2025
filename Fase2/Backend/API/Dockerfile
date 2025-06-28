# Etapa 1: Builder con dependencias
FROM python:3.13.2-slim AS builder

WORKDIR /install

# Copiar solo requirements.txt para aprovechar cache
COPY requirements.txt .

# Instalar dependencias en una ruta separada
RUN pip install --no-cache-dir --prefix=/install/deps -r requirements.txt

# Etapa 2: Imagen final
FROM python:3.13.2-slim

# configurar UID y GUI como argumentos para el build
ARG UID=1000
ARG GID=1000

# crear grupo y usuario sin contraseña
RUN addgroup --gid $GID appgroup && \
    adduser --uid $UID --gid $GID --disabled-password --gecos "" appuser

WORKDIR /app

# Copiar dependencias desde el builder
COPY --from=builder /install/deps /usr/local

# Copiar el resto de la aplicación
COPY . /app

# Instalar tzdata y configurar zona horaria
RUN apt-get update && apt-get install -y tzdata && \
    ln -fs /usr/share/zoneinfo/America/Guatemala /etc/localtime && \
    dpkg-reconfigure -f noninteractive tzdata

# Cambiar permisos 
RUN chown -R appuser:appgroup /app

# Cambiar a usuario sin privilegios
USER appuser

#  Exponer el puerto 8000
EXPOSE 8000

# Ejecutar la aplicación con Uvicorn
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
