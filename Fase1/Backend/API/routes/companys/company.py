from fastapi import APIRouter, HTTPException, Request, BackgroundTasks
from pydantic import BaseModel
from typing import List
from datetime import datetime
from database import get_db_pool
from mailer import send_email
import aiomysql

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

class StatusUpdate(BaseModel):
    ApplicationStatus: int


@router.get("/companies/{CompanyId}/applications", response_model=List[dict])
async def list_received(request: Request, CompanyId: int):
    """
    Lista todas las aplicaciones recibidas para las vacantes de la empresa,
    ordenadas por fecha descendente.
    Muestra: ApplicationDate, Name, LastName, JobName, ApplicationJobId
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                """
                SELECT ja.ApplicationJobId, ja.ApplicationDate,
                       u.Name, u.LastName, j.JobName, ja.CVId
                FROM JobApplication ja
                JOIN Job j ON ja.JobId = j.JobId
                JOIN User u ON ja.UserId = u.UserId
                WHERE j.CompanyId = %s
                ORDER BY ja.ApplicationDate DESC
                """, (CompanyId,)
            )
            return await cur.fetchall()
    finally:
        pool.release(conn)



@router.get("/companies/{CompanyId}/applications/{ApplicationJobId}", response_model=dict)
async def get_application(request: Request, CompanyId: int, ApplicationJobId: int):
    """
    Obtiene detalle de la aplicación e incluye PathArchive del CV.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                """
                SELECT ja.ApplicationJobId, ja.ApplicationDate, ja.ApplicationStatus,
                       u.Name, u.LastName, u.Email,
                       j.JobName, j.Location, j.Salary,
                       c.PathArchive
                FROM JobApplication ja
                JOIN Job j ON ja.JobId = j.JobId
                JOIN User u ON ja.UserId = u.UserId
                JOIN CV c ON ja.CVId = c.CVId
                WHERE ja.ApplicationJobId = %s
                AND j.CompanyId = %s
                """, (ApplicationJobId, CompanyId)
            )
            app = await cur.fetchone()
            if not app:
                raise HTTPException(404, "Aplicación no encontrada")
            return app
    finally:
        pool.release(conn)



@router.patch("/companies/{CompanyId}/applications/{ApplicationJobId}")
async def update_application(request: Request, CompanyId: int, ApplicationJobId: int,
                             data: StatusUpdate, background_tasks: BackgroundTasks):
    """
    Actualiza el estado de la aplicación.
    Si es finalista (3), envía correo al aplicante.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor() as cur:
            await cur.execute(
                "UPDATE JobApplication SET ApplicationStatus=%s, LastUpdateDate=NOW()"
                " WHERE ApplicationJobId=%s AND JobId IN (SELECT JobId FROM Job WHERE CompanyId=%s)",
                (data.ApplicationStatus, ApplicationJobId, CompanyId)
            )
            if cur.rowcount == 0:
                raise HTTPException(404, "Aplicación no encontrada o empresa no autorizada")
            await conn.commit()
        # Enviar correo si es finalista (asumimos Status=3)
        if data.ApplicationStatus == 3:
            # Obtener email y nombre
            pool2, conn2 = await get_conn(request)
            async with conn2.cursor() as cur2:
                await cur2.execute(
                    "SELECT u.Email, u.Name FROM JobApplication ja"
                    " JOIN User u ON ja.UserId=u.UserId"
                    " WHERE ja.ApplicationJobId=%s", (ApplicationJobId,)
                )
                user = await cur2.fetchone()
                if user:
                    email, name = user
                    subject = "¡Felicitaciones! Eres finalista"
                    body = f"Hola {name},\n\nHas sido seleccionado como finalista. Nos pondremos en contacto para los siguientes pasos."
                    background_tasks.add_task(send_email, email, subject, body)
            pool2.release(conn2)
        return {"ApplicationJobId": ApplicationJobId,
                "status": data.ApplicationStatus,
                "message": "Estado actualizado y correo enviado."}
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
                (CompanyId, data.AreaId if hasattr(data, 'AreaId') else None,
                 data.JobName, data.Location, data.Salary,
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
