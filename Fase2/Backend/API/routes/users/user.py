from fastapi import APIRouter, HTTPException, Request, UploadFile, File, Body, Form
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from database import get_db_pool
import aiomysql
import os
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from io import BytesIO
from reportlab.lib.pagesizes import letter
from reportlab.lib.colors import HexColor, black, white
from reportlab.pdfgen import canvas
import re
import bcrypt
from fastapi.staticfiles import StaticFiles
import base64
import secrets


router = APIRouter()

async def get_conn(request: Request):
    pool = await get_db_pool(request.app)
    conn = await pool.acquire()
    return pool, conn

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
    Solo muestra ofertas de empresas aprobadas.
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
                  AND c.State = 'approved'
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
    Genera un PDF estilizado con encabezado y colores para la oferta de empleo.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                """
                SELECT j.JobName, j.Location, c.CompanyName, j.Salary,
                       j.TypeOfContract, j.WorkDay, j.Mode, j.Description
                FROM Job j
                JOIN Company c ON j.CompanyId = c.CompanyId
                WHERE j.JobId = %s AND j.State = 'active'
                """, (JobId,)
            )
            job = await cur.fetchone()
            if not job:
                raise HTTPException(404, "Oferta no encontrada")

            await cur.execute(
                """
                SELECT MinimumEducation, YearsOfExperience, languages,
                       MinimunAge, MaximunAge
                FROM PositionRequirement
                WHERE JobId = %s
                """, (JobId,)
            )
            req = await cur.fetchone() or {}

        # Crear PDF
        buffer = BytesIO()
        p = canvas.Canvas(buffer, pagesize=letter)
        width, height = letter

        # Encabezado
        header_height = 60
        p.setFillColor(HexColor('#004080'))
        p.rect(0, height - header_height, width, header_height, fill=1)
        # Título en encabezado
        p.setFont('Helvetica-Bold', 20)
        p.setFillColor(white)
        p.drawCentredString(width / 2, height - header_height + 20, "TechTrabajo")

        # Título de oferta
        p.setFont('Helvetica-Bold', 16)
        p.setFillColor(black)
        p.drawString(50, height - header_height - 20, f"Oferta: {job['JobName']}")

        y = height - header_height - 50
        p.setFont('Helvetica', 12)
        p.setFillColor(black)

        fields = [
            ('Empresa', job['CompanyName']),
            ('Ubicación', job['Location']),
            ('Salario', f"Q{job['Salary']:.2f}"),
            ('Contrato', job['TypeOfContract'].capitalize()),
            ('Jornada', job['WorkDay'].capitalize()),
            ('Modalidad', job['Mode'].capitalize()),
        ]
        for label, value in fields:
            p.setFont('Helvetica-Bold', 12)
            p.drawString(50, y, f"{label}:")
            p.setFont('Helvetica', 12)
            p.drawString(150, y, value)
            y -= 18

        y -= 10
        p.setFont('Helvetica-Bold', 12)
        p.drawString(50, y, "Descripción:")
        y -= 18
        p.setFont('Helvetica', 12)
        text = p.beginText(50, y)
        text.textLines(job['Description'])
        p.drawText(text)
        y = text.getY() - 20

        p.setFont('Helvetica-Bold', 12)
        p.drawString(50, y, "Requerimientos:")
        y -= 18
        p.setFont('Helvetica', 12)
        bullets = [
            f"Educación mínima: {req.get('MinimumEducation', 'N/A')}",
            f"Años de experiencia: {req.get('YearsOfExperience', 'N/A')}",
            f"Idiomas: {req.get('languages', 'N/A')}",
            f"Edad: {req.get('MinimunAge', 'N/A')} - {req.get('MaximunAge', 'N/A')} años",
        ]
        for item in bullets:
            if y < 50:
                p.showPage()
                y = height - 50
            p.drawString(70, y, f"• {item}")
            y -= 16

        p.showPage()
        p.save()
        buffer.seek(0)

        filename = f"TechTrabajo_Oferta_{JobId}_{datetime.utcnow():%Y%m%d}.pdf"
        return StreamingResponse(
            buffer,
            media_type='application/pdf',
            headers={
                'Content-Disposition': f'attachment; filename="{filename}"'
            }
        )
    finally:
        pool.release(conn)



# Modelo para crear calificación de empresa
class RatingCreate(BaseModel):
    rating: int
    comment: str

@router.post("/users/{UserId}/companies/{CompanyId}/rating", status_code=201)
async def create_company_rating(
    request: Request,
    UserId: int,
    CompanyId: int,
    data: RatingCreate
):
    """
    Permite al usuario calificar a la empresa solo si ya fue finalista
    o si el proceso finalizó.
    """
    pool, conn = await get_db_pool(request.app), None
    conn = await pool.acquire()
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # 1) Verificar existencia de empresa
            await cur.execute("SELECT 1 FROM Company WHERE CompanyId = %s", (CompanyId,))
            if not await cur.fetchone():
                raise HTTPException(404, "Empresa no encontrada")

            # 2) Verificar existencia de usuario
            await cur.execute("SELECT 1 FROM `User` WHERE UserId = %s", (UserId,))
            if not await cur.fetchone():
                raise HTTPException(404, "Usuario no encontrado")

            # 3) Comprobar que tenga una aplicación en estado Finalista o Proceso Finalizado
            await cur.execute(
                """
                SELECT 1
                  FROM JobApplication ja
                  JOIN Job j ON ja.JobId = j.JobId
                 WHERE ja.UserId = %s
                   AND j.CompanyId = %s
                   AND ja.ApplicationStatus IN (3,4)
                LIMIT 1
                """,
                (UserId, CompanyId)
            )
            if not await cur.fetchone():
                raise HTTPException(
                    400,
                    "No puedes calificar: no tienes ninguna aplicación en estado Finalista o Proceso Finalizado."
                )

            # 4) Insertar la calificación
            await cur.execute(
                """
                INSERT INTO CompanyRating
                  (CompanyId, UserId, Rating, Comment, RatingDate)
                VALUES (%s, %s, %s, %s, NOW())
                """,
                (CompanyId, UserId, data.rating, data.comment)
            )
            await conn.commit()
            rating_id = cur.lastrowid

            # 5) Recuperar el registro recién creado
            await cur.execute(
                """
                SELECT RatingId, CompanyId, UserId, Rating, Comment, RatingDate
                  FROM CompanyRating
                 WHERE RatingId = %s
                """,
                (rating_id,)
            )
            new_rating = await cur.fetchone()

            # 6) Convertir el datetime a cadena ISO
            if new_rating and isinstance(new_rating.get("RatingDate"), datetime):
                new_rating["RatingDate"] = new_rating["RatingDate"].isoformat()

        return JSONResponse(content=new_rating)
    finally:
        pool.release(conn)


#verifica si el usuario ya calificó a la empresa
@router.get("/users/{UserId}/companies/{CompanyId}/rating/check")
async def check_user_company_rating(request: Request, UserId: int, CompanyId: int):
    """
    Verifica si el usuario ya ha calificado a la empresa.
    Retorna {'exists': True} si existe una fila en CompanyRating, False en caso contrario.
    """
    pool, conn = await get_db_pool(request.app), None
    conn = await pool.acquire()
    try:
        async with conn.cursor() as cur:
            await cur.execute(
                """
                SELECT 1
                  FROM CompanyRating
                 WHERE UserId = %s
                   AND CompanyId = %s
                LIMIT 1
                """,
                (UserId, CompanyId)
            )
            row = await cur.fetchone()
        return JSONResponse({"exists": bool(row)})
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



class ReportCreate(BaseModel):
    category: str
    reason: str

@router.get("/users/{UserId}/companies/{CompanyId}/report/check")
async def check_user_company_report(request: Request, UserId: int, CompanyId: int):
    """
    Verifica si el usuario ya ha reportado a la empresa.
    Retorna {"exists": True} si ya hay un reporte, False en caso contrario.
    """
    pool, conn = await get_db_pool(request.app), None
    conn = await pool.acquire()
    try:
        async with conn.cursor() as cur:
            await cur.execute(
                """
                SELECT 1
                  FROM CompanyReport
                 WHERE UserId = %s
                   AND CompanyId = %s
                LIMIT 1
                """,
                (UserId, CompanyId)
            )
            exists = await cur.fetchone() is not None
        return JSONResponse({"exists": exists})
    finally:
        pool.release(conn)

@router.post("/users/{UserId}/companies/{CompanyId}/report", status_code=201)
async def create_company_report(
    request: Request,
    UserId: int,
    CompanyId: int,
    data: ReportCreate
):
    """
    Permite al usuario reportar a la empresa solo si tiene
    una aplicación en estado Finalista (3) o Proceso Finalizado (4).
    """
    pool, conn = await get_db_pool(request.app), None
    conn = await pool.acquire()
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # 1) Verificar existencia de empresa
            await cur.execute("SELECT 1 FROM Company WHERE CompanyId = %s", (CompanyId,))
            if not await cur.fetchone():
                raise HTTPException(404, "Empresa no encontrada")

            # 2) Verificar existencia de usuario
            await cur.execute("SELECT 1 FROM `User` WHERE UserId = %s", (UserId,))
            if not await cur.fetchone():
                raise HTTPException(404, "Usuario no encontrado")

            # 3) Comprobar que tenga aplicación finalista o proceso finalizado
            await cur.execute(
                """
                SELECT 1
                  FROM JobApplication ja
                  JOIN Job j ON ja.JobId = j.JobId
                 WHERE ja.UserId = %s
                   AND j.CompanyId = %s
                   AND ja.ApplicationStatus IN (3,4)
                LIMIT 1
                """,
                (UserId, CompanyId)
            )
            if not await cur.fetchone():
                raise HTTPException(
                    400,
                    "No puedes reportar: no tienes ninguna aplicación en estado Finalista o Proceso Finalizado."
                )

            # 4) Insertar reporte
            await cur.execute(
                """
                INSERT INTO CompanyReport
                  (UserId, CompanyId, Category, Reason, ReportDate, Status)
                VALUES (%s, %s, %s, %s, NOW(), 'pending')
                """,
                (UserId, CompanyId, data.category, data.reason)
            )
            await conn.commit()
            report_id = cur.lastrowid

            # 5) Recuperar y formatear el reporte
            await cur.execute(
                """
                SELECT ReportId, UserId, CompanyId, Category, Reason, ReportDate, Status
                  FROM CompanyReport
                 WHERE ReportId = %s
                """,
                (report_id,)
            )
            new_report = await cur.fetchone()
            # convertimos datetime a ISO
            if new_report and isinstance(new_report.get("ReportDate"), datetime):
                new_report["ReportDate"] = new_report["ReportDate"].isoformat()

        return JSONResponse(new_report)
    finally:
        pool.release(conn)


@router.put("/users/{user_id}/profile", response_model=dict)
async def update_user_profile(
    request: Request,
    user_id: int,
    Name: str = Form(None),
    LastName: str = Form(None),
    CUI: str = Form(None),
    Gender: str = Form(None),
    Address: str = Form(None),
    Phone: str = Form(None),
    DateOfBirth: str = Form(None),
    Password: str = Form(None),
    Photo: UploadFile = File(None),
    DpiPdf: UploadFile = File(None)
):
    """
    Modifica la información del usuario, incluyendo archivos (foto y PDF).
    No permite modificar el correo.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Obtener datos actuales
            await cur.execute("SELECT * FROM User WHERE UserId = %s", (user_id,))
            existing = await cur.fetchone()
            if not existing:
                raise HTTPException(status_code=404, detail="Usuario no encontrado")

            fields = []
            values = []

            # Campos de texto
            if Name is not None:
                fields.append("Name = %s")
                values.append(Name)
            if LastName is not None:
                fields.append("LastName = %s")
                values.append(LastName)
            if CUI is not None:
                fields.append("CUI = %s")
                values.append(CUI)
            if Gender is not None:
                fields.append("Gender = %s")
                values.append(Gender)
            if Address is not None:
                fields.append("Address = %s")
                values.append(Address)
            if Phone is not None:
                fields.append("Phone = %s")
                values.append(Phone)
            if DateOfBirth is not None:
                fields.append("DateOfBirth = %s")
                values.append(DateOfBirth)

            # Contraseña
            if Password:
                if (len(Password) < 8 or
                    not re.search(r'[a-z]', Password) or
                    not re.search(r'[A-Z]', Password) or
                    not re.search(r'[0-9]', Password)):
                    raise HTTPException(
                        status_code=400,
                        detail="La contraseña debe tener al menos 8 caracteres, una minúscula, una mayúscula y un número."
                    )
                password_hash = bcrypt.hashpw(Password.encode('utf-8'), bcrypt.gensalt())
                fields.append("PasswordHash = %s")
                values.append(password_hash)

            # Foto
            if Photo is not None and Photo.filename:
                imgs_dir = "Data/UserPhotos"
                os.makedirs(imgs_dir, exist_ok=True)
                photo_filename = f"{existing['CUI']}_{secrets.token_hex(4)}.jpg"
                photo_path = os.path.join(imgs_dir, photo_filename)
                with open(photo_path, "wb") as f:
                    content = await Photo.read()
                    f.write(content)
                rel_photo_path = os.path.relpath(photo_path, os.getcwd())
                fields.append("PhotoPath = %s")
                values.append(rel_photo_path)

            # PDF DPI
            if DpiPdf is not None and DpiPdf.filename:
                pdfs_dir = "Data/UserDpiPdfs"
                os.makedirs(pdfs_dir, exist_ok=True)
                pdf_filename = f"{existing['CUI']}_{secrets.token_hex(4)}.pdf"
                pdf_path = os.path.join(pdfs_dir, pdf_filename)
                with open(pdf_path, "wb") as f:
                    content = await DpiPdf.read()
                    f.write(content)
                rel_pdf_path = os.path.relpath(pdf_path, os.getcwd())
                fields.append("DpiPdfPath = %s")
                values.append(rel_pdf_path)

            if not fields:
                raise HTTPException(status_code=400, detail="No se enviaron datos para actualizar.")

            values.append(user_id)
            update_query = f"UPDATE User SET {', '.join(fields)} WHERE UserId = %s"
            await cur.execute(update_query, values)
            await conn.commit()

            # Retornar datos actualizados (sin la contraseña)
            await cur.execute("""
                SELECT UserId, Name, LastName, CUI, Gender, Address, Phone, DateOfBirth, Email, Active, RegistrationDate, PhotoPath, DpiPdfPath
                FROM User WHERE UserId = %s
            """, (user_id,))
            updated = await cur.fetchone()
            return updated
    finally:
        pool.release(conn)


@router.get("/user/companies/with-jobs", response_model=List[dict])
async def list_active_companies_with_jobs(request: Request):
    """
    Devuelve todas las empresas activas (aprobadas) con toda su información
    y un listado de sus ofertas de trabajo activas, incluyendo requisitos.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Obtener todas las empresas activas
            await cur.execute("""
                SELECT *
                FROM Company
                WHERE State = 'approved'
            """)
            companies = await cur.fetchall()

            # Para cada empresa, obtener sus trabajos activos y requisitos
            for company in companies:
                await cur.execute("""
                    SELECT *
                    FROM Job
                    WHERE CompanyId = %s AND State = 'active'
                """, (company["CompanyId"],))
                jobs = await cur.fetchall()
                # Para cada job, obtener requisitos
                for job in jobs:
                    await cur.execute("""
                        SELECT MinimumEducation, YearsOfExperience, languages,
                            MinimunAge, MaximunAge
                        FROM PositionRequirement
                        WHERE JobId = %s
                    """, (job["JobId"],))
                    reqs = await cur.fetchone()
                    job["Requirements"] = reqs or {}
                company["Jobs"] = jobs

            return companies
    finally:
        pool.release(conn)
