from fastapi import APIRouter, HTTPException, Request, BackgroundTasks
from pydantic import BaseModel
from typing import List
from datetime import datetime
from database import get_db_pool
from mailer import send_email
import aiomysql
import os
from fastapi.responses import FileResponse



router = APIRouter()

async def get_conn(request: Request):
    pool = await get_db_pool(request.app)
    conn = await pool.acquire()
    return pool, conn

class JobCreate(BaseModel):
    JobName: str
    Location: str
    Salary: float
    TypeOfContract: str
    WorkDay: str
    Mode: str
    Description: str
    MinimumEducation: str
    YearsOfExperience: int
    languages: str
    MinimunAge: int
    MaximunAge: int
    Area: int

class StatusUpdate(BaseModel):
    ApplicationStatus: int


@router.get("/companies/{CompanyId}/applications", response_model=List[dict])
async def list_received(request: Request, CompanyId: int):
    """
    Lista todas las aplicaciones recibidas para las vacantes de la empresa,
    ordenadas por fecha descendente.
    Muestra: ApplicationDate, Name, LastName, JobName, ApplicationJobId,
    ApplicationStatus, ApplicationState (nombre legible).
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                """
                SELECT
                  ja.ApplicationJobId,
                  ja.ApplicationDate,
                  ja.ApplicationStatus,
                  s.StateName   AS ApplicationState,
                  u.Name,
                  u.LastName,
                  j.JobName,
                  ja.CVId
                FROM JobApplication ja
                JOIN Job j
                  ON ja.JobId = j.JobId
                JOIN `User` u
                  ON ja.UserId = u.UserId
                JOIN StatesApplication s
                  ON ja.ApplicationStatus = s.StateID
                WHERE j.CompanyId = %s
                ORDER BY ja.ApplicationDate DESC
                """,
                (CompanyId,)
            )
            return await cur.fetchall()
    finally:
        pool.release(conn)




@router.get("/companies/{CompanyId}/applications/{ApplicationJobId}", response_model=dict)
async def get_application(request: Request, CompanyId: int, ApplicationJobId: int):
    """
    Obtiene detalle de la aplicación, incluye PathArchive del CV
    y devuelve tanto el código de estado como su nombre.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                """
                SELECT
                  ja.ApplicationJobId,
                  ja.ApplicationDate,
                  ja.ApplicationStatus,
                  s.StateName AS ApplicationState,
                  u.Name,
                  u.LastName,
                  u.Email,
                  j.JobName,
                  j.Location,
                  j.Salary,
                  c.PathArchive
                FROM JobApplication ja
                JOIN Job j
                  ON ja.JobId = j.JobId
                JOIN `User` u
                  ON ja.UserId = u.UserId
                JOIN CV c
                  ON ja.CVId = c.CVId
                JOIN StatesApplication s
                  ON ja.ApplicationStatus = s.StateID
                WHERE ja.ApplicationJobId = %s
                  AND j.CompanyId = %s
                """,
                (ApplicationJobId, CompanyId)
            )
            app = await cur.fetchone()
            if not app:
                raise HTTPException(404, "Aplicación no encontrada")
            return app
    finally:
        pool.release(conn)



@router.patch("/companies/{CompanyId}/applications/{ApplicationJobId}")
async def update_application(
    request: Request,
    CompanyId: int,
    ApplicationJobId: int,
    data: StatusUpdate,
    background_tasks: BackgroundTasks
):
    """
    Actualiza el estado de la aplicación (1(Postulado), 2(CV Visto),
    3(Finalista), 4(Proceso Finalizado)). Si es finalista, envía correo.
    """
    pool, conn = await get_conn(request)
    try:
        # 1) Actualizar estado y fecha
        async with conn.cursor() as cur:
            await cur.execute(
                """
                UPDATE JobApplication
                   SET ApplicationStatus=%s,
                       LastUpdateDate=NOW()
                 WHERE ApplicationJobId=%s
                   AND JobId IN (
                       SELECT JobId FROM Job WHERE CompanyId=%s
                   )
                """,
                (data.ApplicationStatus, ApplicationJobId, CompanyId)
            )
            if cur.rowcount == 0:
                raise HTTPException(404, "Aplicación no encontrada o empresa no autorizada")
            await conn.commit()

        # 2) Si es finalista (codigo 3), obtener datos y enviar correo
        if data.ApplicationStatus == 3:
            async with conn.cursor() as cur2:
                await cur2.execute(
                    """
                    SELECT u.Email, u.Name
                      FROM JobApplication ja
                      JOIN `User` u ON ja.UserId = u.UserId
                     WHERE ja.ApplicationJobId = %s
                    """,
                    (ApplicationJobId,)
                )
                row = await cur2.fetchone()

            if row:
                email, name = row
                subject = "¡Felicitaciones! Eres finalista"
                # Elegimos plantilla Jinja en 'templates/finalista.html'
                template_name = "finalista.html"
                context = {"name": name}

                # Llamada correcta: subject, to, template_name, context
                background_tasks.add_task(
                    send_email,
                    subject,
                    email,
                    template_name,
                    context
                )

        return {
            "ApplicationJobId": ApplicationJobId,
            "status": data.ApplicationStatus,
            "message": "Estado actualizado y correo enviado."
        }
    finally:
        pool.release(conn)



@router.post("/companies/{CompanyId}/jobs", status_code=201, response_model=dict)
async def create_job(request: Request, CompanyId: int, data: JobCreate):
    """
    Publica una nueva vacante con sus requerimientos.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor() as cur:
            # Insertar Job
            await cur.execute(
                "INSERT INTO Job"
                " (CompanyId, AreaId, JobName, Location, Salary,"
                " TypeOfContract, WorkDay, Mode, Description)"
                " VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)",
                (CompanyId, data.Area, data.JobName, data.Location, data.Salary,
                 data.TypeOfContract, data.WorkDay, data.Mode, data.Description)
            )
            job_id = cur.lastrowid
            # Insertar PositionRequirement
            await cur.execute(
                "INSERT INTO PositionRequirement"
                " (JobId, MinimumEducation, YearsOfExperience, languages,"  
                " MinimunAge, MaximunAge)"
                " VALUES (%s, %s, %s, %s, %s, %s)",
                (job_id, data.MinimumEducation, data.YearsOfExperience,
                 data.languages, data.MinimunAge, data.MaximunAge)
            )
            await conn.commit()
        return {"JobId": job_id, "message": "Vacante publicada."}
    finally:
        pool.release(conn)

        

@router.get("/companies/{CompanyId}/jobs/history", response_model=List[dict])
async def history_jobs(request: Request, CompanyId: int):
    """
    Lista todas las vacantes (active, finalized, canceled).
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                "SELECT JobId, JobName, State, PublicationDate"
                " FROM Job WHERE CompanyId=%s", (CompanyId,)
            )
            return await cur.fetchall()
    finally:
        pool.release(conn)


@router.get("/applications/{ApplicationJobId}/cv/download")
async def download_cv_by_application(request: Request, ApplicationJobId: int):
    """
    Descarga el CV asociado a una postulación específica.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute("""
                SELECT cv.PathArchive
                FROM JobApplication ja
                JOIN CV cv ON ja.CVId = cv.CVId
                WHERE ja.ApplicationJobId = %s
            """, (ApplicationJobId,))
            row = await cur.fetchone()
            if not row:
                raise HTTPException(404, "CV no encontrado para esta postulación")
            file_path = os.path.join(os.getcwd(), row["PathArchive"])
            if not os.path.exists(file_path):
                raise HTTPException(404, "Archivo físico no encontrado")
            return FileResponse(file_path, filename=os.path.basename(file_path), media_type="application/pdf")
    finally:
        pool.release(conn)



@router.get("/areas", response_model=List[dict])
async def list_areas(request: Request):
    """
    Lista todas las áreas disponibles para las vacantes.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute("SELECT AreaId, AreaName FROM Area")
            return await cur.fetchall()
    finally:
        pool.release(conn)