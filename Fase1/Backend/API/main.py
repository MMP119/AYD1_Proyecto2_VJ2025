from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from database import get_db_pool
import logging
from routes.sistema import router as system_router
from routes.admin.admin import router as admin_router
from routes.users.user import router as user_router
from routes.companys.company import router as company_router

# Configurar logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()

# Configuración de CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Reemplazar por dominios específicos en producción
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(system_router)
app.include_router(admin_router)
app.include_router(user_router)
app.include_router(company_router)

# Evento de inicio de la aplicación para establecer el pool de conexiones
@app.on_event("startup")
async def startup_event():
    try:
        await get_db_pool(app)
        logger.info("Conexión a la base de datos establecida")
    except Exception as e:
        logger.error(f"Error al: {e}")

# Evento de cierre de la aplicación para cerrar el pool de conexiones
@app.on_event("shutdown")
async def shutdown_event():
    if hasattr(app.state, "db_pool"):
        app.state.db_pool.close()
        await app.state.db_pool.wait_closed()
        logger.info("Conexión a la base de datos cerrada")

# Ruta de ejemplo
@app.get("/")
async def root():
    return {"message": "Hola mundo desde la API"}
