from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import get_db_pool
import logging
from routes.sistema import router as system_router
from routes.admin.admin import router as admin_router
from routes.users.user import router as user_router
from routes.companys.company import router as company_router
from contextlib import asynccontextmanager
from fastapi.staticfiles import StaticFiles
import os

data_dir = os.path.join(os.getcwd(), "Data")
os.makedirs(data_dir, exist_ok=True)


# Configurar logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Código de startup: establecer conexión al pool
    try:
        await get_db_pool(app)
        logger.info("Conexión a la base de datos establecida")
    except Exception as e:
        logger.error(f"Error al establecer conexión: {e}")
    yield
    # Código de shutdown: cerrar el pool si existe
    if hasattr(app.state, "db_pool"):
        app.state.db_pool.close()
        await app.state.db_pool.wait_closed()
        logger.info("Conexión a la base de datos cerrada")

app = FastAPI(lifespan=lifespan)
app.mount("/Data", StaticFiles(directory=data_dir), name="Data")

# Configuración de CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(system_router)
app.include_router(admin_router)
app.include_router(user_router)
app.include_router(company_router)

# Ruta de ejemplo
@app.get("/")
async def root():
    return {"message": "Hola mundo desde la API"}
