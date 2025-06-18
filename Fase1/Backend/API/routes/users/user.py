from fastapi import APIRouter, HTTPException, Request, UploadFile, File
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from database import get_db_pool
import aiomysql
import os

router = APIRouter()

async def get_conn(request: Request):
    pool = await get_db_pool(request.app)
    conn = await pool.acquire()
    return pool, conn

class CVCreate(BaseModel):
    PathArchive: str

class ApplicationCreate(BaseModel):
    UserId: int
    CVId: int


@router.get("/jobs", response_model=List[dict])  # lista las ofertas activas con detalle extendido
async def list_jobs(request: Request):
    """
    Lista todas las ofertas activas mostrando todos los detalles de cada oferta,
    incluyendo los requerimientos.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute("""
                SELECT j.JobId, j.CompanyId, j.AreaId, a.AreaName, j.JobName,
                    j.Location, j.Salary, j.TypeOfContract, j.WorkDay,
                    j.Mode, j.Description, j.PublicationDate, j.State,
                    c.CompanyName
                FROM Job j
                JOIN Company c ON j.CompanyId = c.CompanyId
                JOIN Area a ON j.AreaId = a.AreaId
                WHERE j.State = 'active'
            """)
            jobs = await cur.fetchall()
            # Obtener requerimientos para cada job
            for job in jobs:
                await cur.execute("""
                    SELECT MinimumEducation, YearsOfExperience, languages,
                        MinimunAge, MaximunAge
                    FROM PositionRequirement
                    WHERE JobId = %s
                """, (job["JobId"],))
                reqs = await cur.fetchone()
                job["Requirements"] = reqs or {}
            return jobs
    finally:
        pool.release(conn)


@router.get("/jobs/{JobId}", response_model=dict) # detalle de una oferta
async def get_job(request: Request, JobId: int):
    """
    Devuelve detalle extendido de una oferta.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute("""
                SELECT j.JobId, j.CompanyId, j.AreaId, a.AreaName, j.JobName,
                    j.Location, j.Salary, j.TypeOfContract, j.WorkDay,
                    j.Mode, j.Description, j.PublicationDate, j.State
                FROM Job j
                JOIN Area a ON j.AreaId = a.AreaId
                WHERE j.JobId = %s
            """, (JobId,))
            job = await cur.fetchone()
            if not job:
                raise HTTPException(404, "Vacante no encontrada")
            # Traer requerimientos
            await cur.execute("""
                SELECT MinimumEducation, YearsOfExperience, languages,
                    MinimunAge, MaximunAge
                FROM PositionRequirement
                WHERE JobId = %s
            """, (JobId,))
            reqs = await cur.fetchone()
            job["Requirements"] = reqs or {}
            return job
    finally:
        pool.release(conn)



@router.post("/users/{UserId}/cv", status_code=201, response_model=dict)
async def upload_cv(request: Request, UserId: int, file: UploadFile = File(...)):
    """
    Sube un archivo PDF como CV, lo guarda en Data/ y registra la ruta en la base de datos.
    """
    if file.content_type != "application/pdf":
        raise HTTPException(400, "Solo se permiten archivos PDF.")

    # Crear carpeta Data si no existe
    data_dir = os.path.join(os.getcwd(), "Data")
    os.makedirs(data_dir, exist_ok=True)

    # Guardar archivo con nombre único
    filename = f"user_{UserId}_{int(datetime.utcnow().timestamp())}.pdf"
    file_path = os.path.join(data_dir, filename)

    with open(file_path, "wb") as f:
        content = await file.read()
        f.write(content)

    # Guardar solo el path relativo en la base de datos
    rel_path = os.path.relpath(file_path, os.getcwd())

    pool, conn = await get_conn(request)
    try:
        async with conn.cursor() as cur:
            await cur.execute(
                "INSERT INTO CV (UserId, PathArchive) VALUES (%s, %s)",
                (UserId, rel_path)
            )
            await conn.commit()
            cv_id = cur.lastrowid
            return {
                "CVId": cv_id,
                "UserId": UserId,
                "PathArchive": rel_path,
                "UploadDate": datetime.utcnow().isoformat()
            }
    finally:
        pool.release(conn)


@router.post("/jobs/{JobId}/applications", status_code=201, response_model=dict)
async def apply_job(request: Request, JobId: int, data: ApplicationCreate):
    """
    Aplica a una oferta usando un CV existente.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor() as cur:
            await cur.execute("""
                INSERT INTO JobApplication
                (UserId, JobId, CVId, ApplicationStatus)
                VALUES (%s, %s, %s, %s)
            """, (data.UserId, JobId, data.CVId, 1))
            await conn.commit()
            app_id = cur.lastrowid
            now = datetime.utcnow().isoformat()
            return {
                "ApplicationJobId": app_id,
                "UserId": data.UserId,
                "JobId": JobId,
                "CVId": data.CVId,
                "ApplicationDate": now,
                "ApplicationStatus": 1,
                "LastUpdateDate": now
            }
    finally:
        pool.release(conn)


@router.get("/users/{UserId}/applications", response_model=List[dict]) #listar postulaciones
async def list_applications(request: Request, UserId: int):
    """
    Lista todas las postulaciones del usuario.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute("""
                SELECT ja.ApplicationJobId, ja.JobId, j.JobName,
                    ja.CVId, ja.ApplicationDate, ja.ApplicationStatus,
                    ja.LastUpdateDate, c.CompanyName, j.Location
                FROM JobApplication ja
                JOIN Job j ON ja.JobId = j.JobId
                JOIN Company c ON j.CompanyId = c.CompanyId
                WHERE ja.UserId = %s
            """, (UserId,))
            return await cur.fetchall()
    finally:
        pool.release(conn)


@router.delete("/users/{UserId}/applications/{ApplicationJobId}")  # eliminar postulación y CV
async def delete_application(request: Request, UserId: int, ApplicationJobId: int):
    """
    Elimina una postulación del usuario y también elimina el archivo CV asociado si existe.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Obtener el CVId y la ruta del archivo antes de borrar la postulación
            await cur.execute("""
                SELECT ja.CVId, cv.PathArchive
                FROM JobApplication ja
                JOIN CV cv ON ja.CVId = cv.CVId
                WHERE ja.ApplicationJobId = %s AND ja.UserId = %s
            """, (ApplicationJobId, UserId))
            cv_info = await cur.fetchone()
            if not cv_info:
                raise HTTPException(404, "Postulación no encontrada")

            # Eliminar la postulación
            await cur.execute("""
                DELETE FROM JobApplication
                WHERE ApplicationJobId = %s AND UserId = %s
            """, (ApplicationJobId, UserId))
            await conn.commit()

            # Eliminar el registro del CV y el archivo físico
            await cur.execute("DELETE FROM CV WHERE CVId = %s", (cv_info["CVId"],))
            await conn.commit()

            # Eliminar el archivo físico si existe
            file_path = os.path.join(os.getcwd(), cv_info["PathArchive"])
            if os.path.exists(file_path):
                os.remove(file_path)

            return {"message": "Postulación y CV eliminados correctamente."}
    finally:
        pool.release(conn)


@router.get("/jobs/{JobId}/applications/check")
async def check_application(request: Request, JobId: int, user_id: int):
    """
    Verifica si el usuario ya aplicó a la oferta.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor() as cur:
            await cur.execute("""
                SELECT 1 FROM JobApplication
                WHERE UserId = %s AND JobId = %s
            """, (user_id, JobId))
            exists = await cur.fetchone()
            return {"exists": bool(exists)}
    finally:
        pool.release(conn)
