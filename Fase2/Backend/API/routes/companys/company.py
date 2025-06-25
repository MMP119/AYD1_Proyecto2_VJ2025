from fastapi import APIRouter, HTTPException, Request, BackgroundTasks, Form, UploadFile, File
from pydantic import BaseModel
from typing import List
from datetime import datetime
from database import get_db_pool
from mailer import send_email
import aiomysql
import os
from fastapi.responses import FileResponse
from typing import Optional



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
    IsUrgent: str

class StatusUpdate(BaseModel):
    ApplicationStatus: int


class CompanyProfileResponse(BaseModel):
    CompanyId: int
    CompanyName: str
    NIT: str
    Address: str
    Phone: str
    LineOfBusiness: str
    Email: str
    InstallationPhotoPath: str | None


class JobUpdate(BaseModel):
    AreaId: Optional[int] = None
    JobName: Optional[str] = None
    Location: Optional[str] = None
    Salary: Optional[float] = None
    TypeOfContract: Optional[str] = None
    WorkDay: Optional[str] = None
    Mode: Optional[str] = None
    Description: Optional[str] = None
    MinimumEducation: Optional[str] = None
    YearsOfExperience: Optional[int] = None
    languages: Optional[str] = None
    MinimunAge: Optional[int] = None
    MaximunAge: Optional[int] = None
    IsUrgent: Optional[bool] = None


class UserReportCreate(BaseModel):
    category: str
    reason: str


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
                  u.UserId,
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
                " TypeOfContract, WorkDay, Mode, Description, IsUrgent)"
                " VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
                (CompanyId, data.Area, data.JobName, data.Location, data.Salary,
                 data.TypeOfContract, data.WorkDay, data.Mode, data.Description, data.IsUrgent)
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
                "SELECT JobId, JobName, State, PublicationDate, WorkDay, Mode"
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



@router.get("/companies/{CompanyId}/profile", response_model=CompanyProfileResponse)
async def get_company_profile(request: Request, CompanyId: int):
    """
    Recupera los datos del perfil de la empresa (email incluido, pero no editable).
    """
    pool, conn = await get_db_pool(request.app), None
    conn = await pool.acquire()
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                """
                SELECT CompanyId, CompanyName, NIT, Address, Phone,
                       LineOfBusiness, Email,
                       InstallationPhotoPath
                FROM Company
                WHERE CompanyId = %s
                """,
                (CompanyId,)
            )
            row = await cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Empresa no encontrada")
            return row
    finally:
        pool.release(conn)



@router.put("/companies/{CompanyId}/profile", status_code=200, response_model=dict)
async def update_company_profile(
    request: Request,
    CompanyId: int,
    CompanyName: str = Form(None),
    NIT: str = Form(None),
    Address: str = Form(None),
    Phone: str = Form(None),
    LineOfBusiness: str = Form(None),
    file: UploadFile = File(None),
):
    """
    Permite actualizar todos los campos del perfil salvo el email.
    Si se envía un archivo (file), lo guarda y actualiza InstallationPhotoPath.
    Solo los campos presentes en el form se modifican.
    """
    pool, conn = await get_db_pool(request.app), None
    conn = await pool.acquire()
    try:
        async with conn.cursor() as cur:
            # Verificar existencia
            await cur.execute("SELECT 1 FROM Company WHERE CompanyId = %s", (CompanyId,))
            if not await cur.fetchone():
                raise HTTPException(404, "Empresa no encontrada")

            updates = []
            params = []

            # Campos de texto
            for field_name, value in [
                ("CompanyName", CompanyName),
                ("NIT", NIT),
                ("Address", Address),
                ("Phone", Phone),
                ("LineOfBusiness", LineOfBusiness),
            ]:
                if value is not None:
                    updates.append(f"{field_name} = %s")
                    params.append(value)

            # Si enviaron un archivo, lo guardamos
            if file:
                # asegurarse de que la carpeta exista
                upload_dir = os.path.join(os.getcwd(), "Data", "CompanyImages")
                os.makedirs(upload_dir, exist_ok=True)
                # nombre único
                timestamp = int(datetime.utcnow().timestamp())
                ext = os.path.splitext(file.filename)[1]
                filename = f"company_{CompanyId}_{timestamp}{ext}"
                file_path = os.path.join(upload_dir, filename)
                # escribir
                with open(file_path, "wb") as f:
                    content = await file.read()
                    f.write(content)
                # path relativo a /Data
                rel_path = os.path.relpath(file_path, os.getcwd())
                updates.append("InstallationPhotoPath = %s")
                params.append(rel_path)

            if not updates:
                return {"CompanyId": CompanyId, "message": "No hay cambios que aplicar."}

            # Ejecutar UPDATE dinámico
            params.append(CompanyId)
            sql = f"UPDATE Company SET {', '.join(updates)} WHERE CompanyId = %s"
            await cur.execute(sql, tuple(params))
            await conn.commit()

        return {"CompanyId": CompanyId, "message": "Perfil actualizado."}
    finally:
        pool.release(conn)



@router.put("/companies/{CompanyId}/jobs/{JobId}", status_code=200, response_model=dict)
async def update_job(request: Request, CompanyId: int, JobId: int, data: JobUpdate):
    """
    Permite que la empresa modifique una vez su oferta de empleo sin afectar postulaciones.
    """
    pool, conn = await get_db_pool(request.app), None
    conn = await pool.acquire()
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Verificar existencia, propiedad y conteo de ediciones
            await cur.execute(
                "SELECT CompanyId, IsModified FROM Job WHERE JobId = %s",
                (JobId,)
            )
            job = await cur.fetchone()
            if not job or job["CompanyId"] != CompanyId:
                raise HTTPException(404, "Oferta no encontrada o no autorizada")
            if job["IsModified"] != "No":
                raise HTTPException(400, "Esta oferta ya fue modificada una vez")

            # Construir UPDATE dinámico para Job
            job_fields = []
            job_params = []
            mapping = {
                "AreaId": "AreaId", "JobName": "JobName", "Location": "Location",
                "Salary": "Salary", "TypeOfContract": "TypeOfContract",
                "WorkDay": "WorkDay", "Mode": "Mode", "Description": "Description",
                "IsUrgent": "IsUrgent"
            }
            for attr, col in mapping.items():
                val = getattr(data, attr)
                if val is not None:
                    if attr == "IsUrgent":
                        val = 'Yes' if val else 'No'
                    job_fields.append(f"{col} = %s")
                    job_params.append(val)

            # Ejecutar UPDATE de Job si hay cambios
            if job_fields:
                job_params.append(JobId)
                sql = f"UPDATE Job SET {', '.join(job_fields)} WHERE JobId = %s"
                await cur.execute(sql, tuple(job_params))

            # Actualizar PositionRequirement si viene algo
            req_fields = []
            req_params = []
            mapping_req = {
                "MinimumEducation": "MinimumEducation",
                "YearsOfExperience": "YearsOfExperience",
                "languages": "languages",
                "MinimunAge": "MinimunAge",
                "MaximunAge": "MaximunAge"
            }
            for attr, col in mapping_req.items():
                val = getattr(data, attr)
                if val is not None:
                    req_fields.append(f"{col} = %s")
                    req_params.append(val)
            if req_fields:
                req_params.append(JobId)
                sql_req = f"UPDATE PositionRequirement SET {', '.join(req_fields)} WHERE JobId = %s"
                await cur.execute(sql_req, tuple(req_params))

            # cambiar el estado de IsModified a 'Yes'
            await cur.execute(
                "UPDATE Job SET IsModified = 'Yes' WHERE JobId = %s",
                (JobId,)
            )

            await conn.commit()

        return {"JobId": JobId, "message": "Oferta actualizada correctamente."}
    finally:
        await pool.release(conn)




@router.post("/companies/{CompanyId}/jobs/{JobId}/finalize",status_code=200,response_model=dict)
async def finalize_process(request: Request, CompanyId: int, JobId: int, background_tasks: BackgroundTasks):
    """
    Finaliza el proceso de selección para un puesto:
     1) Marca todas las aplicaciones pendientes como 'Proceso Finalizado'.
     2) Cambia Job.State a 'finalized'.
     3) Añade al BackgroundTasks el envío de emails a cada candidato.
    """
    pool, conn = await get_db_pool(request.app), None
    conn = await pool.acquire()
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # 1) Validar Job y obtener datos
            await cur.execute("""
                SELECT j.CompanyId, j.JobName, c.CompanyName, j.State
                  FROM Job j
                  JOIN Company c ON j.CompanyId = c.CompanyId
                 WHERE j.JobId = %s
            """, (JobId,))
            job = await cur.fetchone()
            if not job or job["CompanyId"] != CompanyId:
                raise HTTPException(404, "Oferta no encontrada o no autorizada")
            if job["State"] != "active":
                raise HTTPException(400, "El proceso ya estaba finalizado o cancelado")

            # 2) Obtener el StateID de 'Proceso Finalizado'
            await cur.execute(
                "SELECT StateID FROM StatesApplication WHERE StateName = %s",
                ("Proceso Finalizado",)
            )
            row = await cur.fetchone()
            if not row:
                raise HTTPException(500, "Estado 'Proceso Finalizado' no definido")
            finalized_status = row["StateID"]

            # 3) Seleccionar candidatos que aún no tengan ese estado
            await cur.execute("""
                SELECT ja.UserId, u.Email, u.Name, u.LastName
                  FROM JobApplication ja
                  JOIN `User` u ON ja.UserId = u.UserId
                 WHERE ja.JobId = %s
                   AND ja.ApplicationStatus != %s
            """, (JobId, finalized_status))
            candidates = await cur.fetchall()

            # 4) Actualizar todas las aplicaciones y el Job
            await cur.execute("""
                UPDATE JobApplication
                   SET ApplicationStatus = %s, LastUpdateDate = NOW()
                 WHERE JobId = %s
                   AND ApplicationStatus != %s
            """, (finalized_status, JobId, finalized_status))
            await cur.execute(
                "UPDATE Job SET State = 'finalized' WHERE JobId = %s",
                (JobId,)
            )
            await conn.commit()

        # 5) Programar envíos de email en background
        subject = f"Proceso '{job['JobName']}' finalizado"
        template = "finalizacion_proceso.html"
        for c in candidates:
            context = {
                "name": f"{c['Name']} {c['LastName']}",
                "jobName": job["JobName"],
                "companyName": job["CompanyName"]
            }
            background_tasks.add_task(
                send_email,
                subject,
                c["Email"],
                template,
                context
            )

        return {
            "JobId": JobId,
            "message": "Proceso finalizado y notificaciones encoladas."
        }
    finally:
        await pool.release(conn)



@router.post(
    "/companies/{CompanyId}/applications/{ApplicationJobId}/report-user",
    status_code=201,
    response_model=dict
)
async def report_user(
    request: Request,
    CompanyId: int,
    ApplicationJobId: int,
    data: UserReportCreate
):
    """
    Permite que una empresa reporte a un usuario tras finalizarse el proceso.
    """
    pool, conn = await get_db_pool(request.app), None
    conn = await pool.acquire()
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # 1) Verificar la aplicación y que pertenezca a la empresa
            await cur.execute("""
                SELECT ja.UserId, sa.StateName
                  FROM JobApplication ja
                  JOIN StatesApplication sa 
                    ON ja.ApplicationStatus = sa.StateID
                 WHERE ja.ApplicationJobId = %s
            """, (ApplicationJobId,))
            row = await cur.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Aplicación no encontrada")
            if row["StateName"] != "Proceso Finalizado":
                raise HTTPException(
                    status_code=400,
                    detail="Sólo se puede reportar tras finalizar el proceso"
                )
            # Verificar que la empresa sea propietaria de la oferta
            await cur.execute("""
                SELECT 1
                  FROM Job j
                 WHERE j.JobId = (
                         SELECT ja.JobId 
                           FROM JobApplication ja 
                          WHERE ja.ApplicationJobId = %s
                       )
                   AND j.CompanyId = %s
            """, (ApplicationJobId, CompanyId))
            if not await cur.fetchone():
                raise HTTPException(status_code=403, detail="No autorizado")

            user_id = row["UserId"]

            # 2) Insertar en UserReport
            await cur.execute("""
                INSERT INTO UserReport
                  (CompanyId, UserId, Category, Reason)
                VALUES (%s, %s, %s, %s)
            """, (CompanyId, user_id, data.category, data.reason))
            await conn.commit()
            report_id = cur.lastrowid

        return {
            "ReportId": report_id,
            "CompanyId": CompanyId,
            "UserId": user_id,
            "Category": data.category,
            "Reason": data.reason,
            "ReportDate": datetime.utcnow().isoformat(),
            "Status": "pending"
        }
    finally:
        await pool.release(conn)


@router.get("/companies/{CompanyId}/jobs", response_model=List[dict])
async def list_company_jobs(request: Request, CompanyId: int):
    """
    Lista todas las ofertas activas de una empresa, con detalle completo:
      - JobId, CompanyId, AreaId, AreaName
      - JobName, Location, Salary, TypeOfContract, WorkDay, Mode, Description
      - IsUrgent, IsModified ('Yes'/'No'), PublicationDate, State
      - Requirements: MinimumEducation, YearsOfExperience, languages, MinimunAge, MaximunAge
    """
    pool, conn = await get_db_pool(request.app), None
    conn = await pool.acquire()
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute("""
                SELECT
                  j.JobId,
                  j.CompanyId,
                  j.AreaId,
                  a.AreaName,
                  j.JobName,
                  j.Location,
                  j.Salary,
                  j.TypeOfContract,
                  j.WorkDay,
                  j.Mode,
                  j.Description,
                  j.IsUrgent,
                  j.IsModified,
                  j.PublicationDate,
                  j.State,
                  pr.MinimumEducation,
                  pr.YearsOfExperience,
                  pr.languages,
                  pr.MinimunAge,
                  pr.MaximunAge
                FROM Job j
                JOIN Area a ON j.AreaId = a.AreaId
                JOIN PositionRequirement pr ON j.JobId = pr.JobId
                WHERE j.CompanyId = %s
                  AND j.State = 'active'
                ORDER BY j.PublicationDate DESC
            """, (CompanyId,))
            jobs = await cur.fetchall()
            return jobs
    finally:
        await pool.release(conn)



#endpoint para verificar si un usuario ya ha sido reportado por la empresa
@router.get("/companies/{CompanyId}/users/{UserId}/report-exists", response_model=bool)
async def check_user_reported(request: Request, CompanyId: int, UserId: int):
    """
    Verifica si un usuario ya ha sido reportado por la empresa.
    Retorna True si existe un reporte, False en caso contrario.
    """
    pool, conn = await get_db_pool(request.app), None
    conn = await pool.acquire()
    try:
        async with conn.cursor() as cur:
            await cur.execute("""
                SELECT 1
                  FROM UserReport
                 WHERE CompanyId = %s
                   AND UserId = %s
            """, (CompanyId, UserId))
            return await cur.fetchone() is not None
    finally:
        await pool.release(conn)