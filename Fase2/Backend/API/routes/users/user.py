from fastapi import APIRouter, HTTPException, Request, UploadFile, File, Body
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from database import get_db_pool
import aiomysql
import os
from fastapi.responses import FileResponse, StreamingResponse
from io import BytesIO
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
import re
import bcrypt


router = APIRouter()

async def get_conn(request: Request):
    pool = await get_db_pool(request.app)
    conn = await pool.acquire()
    return pool, conn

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
                    j.Mode, j.Description, j.PublicationDate, j.State, j.IsUrgent,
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


@router.post("/users/{UserId}/cv", status_code=201, response_model=dict)
async def upload_cv(request: Request, UserId: int, file: UploadFile = File(...)):
    """
    Sube un archivo PDF como CV, lo guarda en Data/ y registra la ruta en la base de datos.
    """
    if file.content_type != "application/pdf":
        raise HTTPException(400, "Solo se permiten archivos PDF.")

    # Crear carpeta Data si no existe
    data_dir = os.path.join(os.getcwd(), "Data/UsersCVs")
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


#---------------------- FASE 3 -----------------------------------------------------

@router.get("/jobs/{JobId}/print-pdf")
async def print_job_pdf(request: Request, JobId: int):
    """
    Genera un PDF con la oferta de empleo especificada.
    Campos incluidos:
      - Nombre del puesto
      - Ubicación física
      - Empresa
      - Sueldo mensual
      - Tipo de contrato
      - Jornada laboral
      - Modalidad de trabajo
      - Descripción extendida
      - Requerimientos: educación mínima, años de experiencia, idiomas, rango de edad
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Obtener datos principales del job
            await cur.execute("""
                SELECT j.JobName, j.Location, c.CompanyName, j.Salary,
                       j.TypeOfContract, j.WorkDay, j.Mode, j.Description
                FROM Job j
                JOIN Company c ON j.CompanyId = c.CompanyId
                WHERE j.JobId = %s AND j.State = 'active'
            """, (JobId,))
            job = await cur.fetchone()
            if not job:
                raise HTTPException(status_code=404, detail="Oferta no encontrada")

            # Obtener requerimientos
            await cur.execute("""
                SELECT MinimumEducation, YearsOfExperience, languages,
                       MinimunAge, MaximunAge
                FROM PositionRequirement
                WHERE JobId = %s
            """, (JobId,))
            req = await cur.fetchone() or {}

        # Generar PDF en memoria
        buffer = BytesIO()
        p = canvas.Canvas(buffer, pagesize=letter)
        width, height = letter
        y = height - 50  # margen superior

        # Título
        p.setFont("Helvetica-Bold", 16)
        p.drawString(50, y, f"Oferta de Empleo: {job['JobName']}")
        y -= 30

        p.setFont("Helvetica", 12)
        # Detalles
        lines = [
            f"Empresa: {job['CompanyName']}",
            f"Ubicación: {job['Location']}",
            f"Salario mensual: Q{job['Salary']:.2f}",
            f"Contrato: {job['TypeOfContract']}",
            f"Jornada: {job['WorkDay']}",
            f"Modalidad: {job['Mode']}",
            "",  # línea en blanco
            "Descripción:", job['Description'],
            "",  # línea en blanco
            "Requerimientos:",
            f"  - Educación mínima: {req.get('MinimumEducation', 'N/A')}",
            f"  - Años de experiencia: {req.get('YearsOfExperience', 'N/A')}",
            f"  - Idiomas: {req.get('languages', 'N/A')}",
            f"  - Rango de edad: {req.get('MinimunAge', 'N/A')} - {req.get('MaximunAge', 'N/A')} años",
        ]
        for line in lines:
            if y < 50:
                p.showPage()
                y = height - 50
                p.setFont("Helvetica", 12)
            p.drawString(50, y, line)
            y -= 20

        p.showPage()
        p.save()
        buffer.seek(0)

        filename = f"oferta_{JobId}_{datetime.utcnow().strftime('%Y%m%d')}.pdf"
        return StreamingResponse(buffer, media_type='application/pdf',
                            headers={"Content-Disposition": f"attachment;filename={filename}"})
    finally:
        pool.release(conn)



# Modelo para crear calificación de empresa
class CompanyRatingCreate(BaseModel):
    rating: int
    comment: Optional[str] = None

@router.post("/users/{UserId}/applications/{ApplicationJobId}/rating", status_code=201, response_model=dict)
async def rate_company(request: Request, UserId: int, ApplicationJobId: int, data: CompanyRatingCreate):
    """
    Permite al usuario calificar a la empresa de una aplicación en estado 'Finalista' o 'Proceso Finalizado'.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Verificar aplicación y estado
            await cur.execute("""
                SELECT ja.UserId, sa.StateName, j.CompanyId
                FROM JobApplication ja
                JOIN StatesApplication sa ON ja.ApplicationStatus = sa.StateID
                JOIN Job j ON ja.JobId = j.JobId
                WHERE ja.ApplicationJobId = %s
            """, (ApplicationJobId,))
            row = await cur.fetchone()
            if not row or row["UserId"] != UserId:
                raise HTTPException(status_code=404, detail="Aplicación no encontrada")
            if row["StateName"] not in ('Finalista','Proceso Finalizado'):
                raise HTTPException(status_code=400, detail="No se puede calificar en este estado de aplicación")

            # Insertar calificación
            await cur.execute("""
                INSERT INTO CompanyRating (CompanyId, UserId, Rating, Comment)
                VALUES (%s, %s, %s, %s)
            """, (row["CompanyId"], UserId, data.rating, data.comment))
            await conn.commit()
            rating_id = cur.lastrowid
            return {
                "RatingId": rating_id,
                "CompanyId": row["CompanyId"],
                "UserId": UserId,
                "Rating": data.rating,
                "Comment": data.comment,
                "RatingDate": datetime.utcnow().isoformat()
            }
    finally:
        pool.release(conn)



# Modelo para respuesta de calificación con usuario y puesto
class CompanyRatingResponse(BaseModel):
    RatingId: int
    UserId: int
    UserName: str
    JobId: int
    JobName: str
    Rating: int
    Comment: Optional[str]
    RatingDate: datetime

# Endpoint para ver calificaciones de una empresa (lista completa)
@router.get("/companies/{CompanyId}/ratings", response_model=List[CompanyRatingResponse])
async def get_company_ratings(request: Request, CompanyId: int):
    """
    Obtiene todas las calificaciones dejadas por los usuarios sobre una empresa,
    mostrando nombre del usuario y puesto asociado. Lista completa sin paginación.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Verificar existencia de empresa
            await cur.execute(
                "SELECT 1 FROM Company WHERE CompanyId = %s", 
                (CompanyId,)
            )
            if not await cur.fetchone():
                raise HTTPException(status_code=404, detail="Empresa no encontrada")

            # Obtener todas las calificaciones
            await cur.execute(
                """
                SELECT cr.RatingId,
                       cr.UserId,
                       CONCAT(u.Name, ' ', u.LastName) AS UserName,
                       ja.JobId,
                       j.JobName,
                       cr.Rating,
                       cr.Comment,
                       cr.RatingDate
                FROM CompanyRating cr
                JOIN JobApplication ja ON cr.UserId = ja.UserId
                JOIN Job j ON ja.JobId = j.JobId
                JOIN User u ON cr.UserId = u.UserId
                WHERE cr.CompanyId = %s
                ORDER BY cr.RatingDate DESC
                """,
                (CompanyId,)
            )
            rows = await cur.fetchall()
            return rows
    finally:
        pool.release(conn)



# Modelo para reporte de empresa
class CompanyReportCreate(BaseModel):
    category: str
    reason: str


# Endpoint para reportar empresa
@router.post(
    "/users/{UserId}/applications/{ApplicationJobId}/report",
    status_code=201,
    response_model=dict
)
async def report_company(request: Request, UserId: int, ApplicationJobId: int, data: CompanyReportCreate):
    """
    Permite al usuario reportar a la empresa de una aplicación en estado 'Proceso Finalizado'.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                """
                SELECT ja.UserId, sa.StateName, j.CompanyId
                FROM JobApplication ja
                JOIN StatesApplication sa ON ja.ApplicationStatus = sa.StateID
                JOIN Job j ON ja.JobId = j.JobId
                WHERE ja.ApplicationJobId = %s
                """,
                (ApplicationJobId,)
            )
            row = await cur.fetchone()
            if not row or row["UserId"] != UserId:
                raise HTTPException(status_code=404, detail="Aplicación no encontrada")
            if row["StateName"] != 'Proceso Finalizado':
                raise HTTPException(status_code=400, detail="Solo se puede reportar al finalizar el proceso")

            await cur.execute(
                "INSERT INTO CompanyReport (UserId, CompanyId, Category, Reason) VALUES (%s, %s, %s, %s)",
                (UserId, row["CompanyId"], data.category, data.reason)
            )
            await conn.commit()
            report_id = cur.lastrowid
            return {
                "ReportId": report_id,
                "UserId": UserId,
                "CompanyId": row["CompanyId"],
                "Category": data.category,
                "Reason": data.reason,
                "ReportDate": datetime.utcnow().isoformat(),
                "Status": "pending"
            }
    finally:
        pool.release(conn)


@router.put("/users/{user_id}/profile", response_model=dict)
async def update_user_profile(
    request: Request,
    user_id: int,
    user_data: dict = Body(...)
):
    """
    Modifica la información del usuario, incluida la contraseña si se envía.
    No permite modificar el correo ni archivos.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Verificar si el usuario existe
            await cur.execute("SELECT * FROM User WHERE UserId = %s", (user_id,))
            existing = await cur.fetchone()
            if not existing:
                raise HTTPException(
                    status_code=404,
                    detail="Usuario no encontrado"
                )

            # Construir la consulta de actualización
            fields = [
                ("Name", user_data.get("Name", existing["Name"])),
                ("LastName", user_data.get("LastName", existing["LastName"])),
                ("CUI", user_data.get("CUI", existing["CUI"])),
                ("Gender", user_data.get("Gender", existing["Gender"])),
                ("Address", user_data.get("Address", existing["Address"])),
                ("Phone", user_data.get("Phone", existing["Phone"])),
                ("DateOfBirth", user_data.get("DateOfBirth", existing["DateOfBirth"]))
            ]

            # Si se envía password, la validamos y la hasheamos
            if "Password" in user_data and user_data["Password"]:
                password = user_data["Password"]
                if (len(password) < 8 or
                    not re.search(r'[a-z]', password) or
                    not re.search(r'[A-Z]', password) or
                    not re.search(r'[0-9]', password)):
                    raise HTTPException(
                        status_code=400,
                        detail="La contraseña debe tener al menos 8 caracteres, una minúscula, una mayúscula y un número."
                    )
                password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
                fields.append(("PasswordHash", password_hash))

            set_clause = ", ".join([f"{f[0]} = %s" for f in fields])
            values = [f[1] for f in fields] + [user_id]

            update_query = f"UPDATE User SET {set_clause} WHERE UserId = %s"
            await cur.execute(update_query, values)
            await conn.commit()

            # Retornar datos actualizados (sin la contraseña)
            await cur.execute("SELECT UserId, Name, LastName, CUI, Gender, Address, Phone, DateOfBirth, Email, Active, RegistrationDate FROM User WHERE UserId = %s", (user_id,))
            updated = await cur.fetchone()
            return updated
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
    finally:
        pool.release(conn)

