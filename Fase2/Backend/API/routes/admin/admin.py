from fastapi import APIRouter, HTTPException, Request, Body, Query, UploadFile, File, Form
from pydantic import BaseModel
from typing import List
from database import get_db_pool
import aiomysql
from datetime import datetime
from typing import Dict
from io import BytesIO
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from fastapi.responses import StreamingResponse
from fastapi.responses import JSONResponse
import os
import secrets

router = APIRouter()

data_dir = os.path.join(os.getcwd(), "Data")
os.makedirs(data_dir, exist_ok=True)

async def get_conn(request: Request):
    pool = await get_db_pool(request.app)
    conn = await pool.acquire()
    return pool, conn

class Decision(BaseModel):
    approved: bool


class DecisionR(BaseModel):
    valid: bool 


@router.get("/companies/pending", response_model=List[dict]) #lista las empresas con state='pending'.
async def pending_companies(request: Request):
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute("""
                SELECT CompanyId, CompanyName, NIT, Address, Phone, LineOfBusiness, Email
                FROM Company
                WHERE State = 'pending'
            """)
            return await cur.fetchall()
    finally:
        pool.release(conn)



@router.post("/companies/{CompanyId}/decision")
async def decide_company(request: Request, CompanyId: int, data: Decision):
    """
    Aprueba o rechaza una empresa pendiente, y siempre devuelve la foto de instalaciones.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # 1) Obtener la empresa y su foto
            await cur.execute(
                "SELECT State, InstallationPhotoPath FROM Company WHERE CompanyId = %s",
                (CompanyId,)
            )
            company = await cur.fetchone()
            if not company:
                raise HTTPException(404, detail="Empresa no encontrada")

            photo = company.get("InstallationPhotoPath")
            # if not photo:
            #     print("DEBUG: No se encontró la foto de la empresa.")
            #     raise HTTPException(404, detail="Fotografía de la empresa no encontrada")

            # 2) Si está pendiente, actualizamos a approved/rejected
            if company["State"] == "pending":
                new_state = "approved" if data.approved else "rejected"
                await cur.execute(
                    "UPDATE Company SET State = %s WHERE CompanyId = %s",
                    (new_state, CompanyId)
                )
                await conn.commit()
                msg = "Empresa aprobada." if data.approved else "Empresa rechazada."
            else:
                # Ya estaba procesada: no cambiamos el estado
                msg = f"Empresa ya estaba '{company['State']}', no se modificó."

        # 3) Devolvemos siempre la ruta de la foto
        return JSONResponse({
            "CompanyId": CompanyId,
            "previousState": company["State"],
            "approved": data.approved if company["State"] == "pending" else None,
            "message": msg,
            "InstallationPhotoPath": photo
        })
    finally:
        pool.release(conn)
    


@router.get("/companies/approved", response_model=List[dict]) #Lista todas las empresas con state='approved'.
async def approved_companies(request: Request):
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute("""
                SELECT *
                FROM Company
                WHERE State = 'approved'
            """)
            return await cur.fetchall()
    finally:
        pool.release(conn)



@router.delete("/companies/{CompanyId}")  #da de baja (state='disabled') a una empresa aprobada.
async def disable_company(request: Request, CompanyId: int):
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor() as cur:
            await cur.execute(
                "UPDATE Company SET State='pending' WHERE CompanyId=%s AND State='approved'",
                (CompanyId,)
            )
            if cur.rowcount == 0:
                raise HTTPException(404, "Empresa no encontrada o no está aprobada")
            await conn.commit()
        return {"message": "Empresa desactivada."}
    finally:
        pool.release(conn)



@router.get("/users", response_model=List[dict]) #Lista todos los usuarios registrados
async def list_users(request: Request):
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute("""
                SELECT UserId, Name, LastName, CUI, Gender, Address, Phone, DateOfBirth, Email, Active
                FROM User
            """)
            return await cur.fetchall()
    finally:
        pool.release(conn)



@router.delete("/users/{UserId}") #Marca un usuario como 'Disabled'.
async def disable_user(request: Request, UserId: int):
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor() as cur:
            await cur.execute(
                "UPDATE User SET Active='Disabled' WHERE UserId=%s AND Active='Active'",
                (UserId,)
            )
            if cur.rowcount == 0:
                raise HTTPException(404, "Usuario no encontrado o ya deshabilitado")
            await conn.commit()
        return {"message": "Usuario desactivado."}
    finally:
        pool.release(conn)



@router.get("/reports", response_model=dict) #REPORTESSS
async def reports(request: Request, type: str):
    """
    Genera reportes:
    - top_companies: empresas con más vacantes publicadas.
    - top_categories: áreas con más aplicaciones.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            if type == "top_companies":
                await cur.execute("""
                    SELECT c.CompanyId, c.CompanyName, COUNT(j.JobId) AS jobs_posted
                    FROM Company c
                    LEFT JOIN Job j ON c.CompanyId = j.CompanyId
                    GROUP BY c.CompanyId
                    ORDER BY jobs_posted DESC
                    LIMIT 10
                """)
                data = await cur.fetchall()

            elif type == "top_categories":
                await cur.execute("""
                    SELECT a.AreaId, a.AreaName, COUNT(ja.ApplicationJobId) AS applications_count
                    FROM Area a
                    JOIN Job j ON a.AreaId = j.AreaId
                    JOIN JobApplication ja ON j.JobId = ja.JobId
                    GROUP BY a.AreaId
                    ORDER BY applications_count DESC
                    LIMIT 10
                """)
                data = await cur.fetchall()

            else:
                raise HTTPException(400, "Tipo de reporte inválido")

            return {"type": type, "data": data}

    finally:
        pool.release(conn)



#------------------ FASE 2 ------------------#


# Modelo para respuesta de reporte de empresa
class CompanyReportResponse(BaseModel):
    ReportId: int
    UserId: int
    UserName: str
    CompanyId: int
    CompanyName: str
    Category: str
    Reason: str
    ReportDate: datetime
    Status: str

# Endpoint para que administradores obtengan los reportes
@router.get("/company-reports", response_model=List[CompanyReportResponse])
async def get_company_reports(request: Request):
    """
    Lista todos los reportes de empresas, para ser revisados por administradores.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(
                """
                SELECT cr.ReportId,
                       cr.UserId,
                       CONCAT(u.Name, ' ', u.LastName) AS UserName,
                       cr.CompanyId,
                       c.CompanyName,
                       cr.Category,
                       cr.Reason,
                       cr.ReportDate,
                       cr.Status
                FROM CompanyReport cr
                JOIN User u ON cr.UserId = u.UserId
                JOIN Company c ON cr.CompanyId = c.CompanyId
                ORDER BY cr.ReportDate DESC
                """,
                )
            rows = await cur.fetchall()
            return rows
    finally:
        pool.release(conn)



@router.get("/companies/{company_id}", response_model=dict)
async def get_company_profile(company_id: int, request: Request):
    """
    Muestra el perfil de la empresa (excepto correo electrónico).
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Consulta para obtener los datos del perfil de la empresa
            await cur.execute("""
                SELECT CompanyId, CompanyName, NIT, Address, Phone, LineOfBusiness, 
                       InstallationPhotoPath, IsEmailVerified, RegistrationDate
                FROM Company
                WHERE CompanyId = %s
            """, (company_id,))
            company_data = await cur.fetchone()
            
            if not company_data:
                raise HTTPException(status_code=404, detail="Empresa no encontrada")
            
            return company_data
    finally:
        pool.release(conn)


@router.put("/companies/{company_id}", response_model=dict)
async def update_company_profile(
    company_id: int,
    request: Request,
    CompanyName: str = Form(None),
    NIT: str = Form(None),
    Address: str = Form(None),
    Phone: str = Form(None),
    LineOfBusiness: str = Form(None),
    InstallationPhoto: UploadFile = File(None)
):
    """
    Permite a la empresa actualizar su perfil (excepto el correo electrónico) y subir una foto de las instalaciones.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Validar si la empresa existe
            await cur.execute("SELECT * FROM Company WHERE CompanyId = %s", (company_id,))
            existing_company = await cur.fetchone()

            if not existing_company:
                raise HTTPException(status_code=404, detail="Empresa no encontrada")
            
            fields = []
            values = []

            # Campos de texto
            if CompanyName:
                fields.append("CompanyName = %s")
                values.append(CompanyName)
            if NIT:
                fields.append("NIT = %s")
                values.append(NIT)
            if Address:
                fields.append("Address = %s")
                values.append(Address)
            if Phone:
                fields.append("Phone = %s")
                values.append(Phone)
            if LineOfBusiness:
                fields.append("LineOfBusiness = %s")
                values.append(LineOfBusiness)

            # Foto de Instalación
            photo_path = None
            if InstallationPhoto:
                imgs_dir = os.path.join(data_dir, "CompanyPhotos")
                os.makedirs(imgs_dir, exist_ok=True)
                photo_filename = f"{company_id}_{secrets.token_hex(4)}.jpg"
                photo_path = os.path.join(imgs_dir, photo_filename)
                with open(photo_path, "wb") as f:
                    content = await InstallationPhoto.read()
                    f.write(content)
                rel_photo_path = os.path.relpath(photo_path, os.getcwd())
                fields.append("InstallationPhotoPath = %s")
                values.append(rel_photo_path)

            if not fields:
                raise HTTPException(status_code=400, detail="No se enviaron datos para actualizar.")

            values.append(company_id)
            update_query = f"UPDATE Company SET {', '.join(fields)} WHERE CompanyId = %s"
            await cur.execute(update_query, values)
            await conn.commit()

            # Retornar los datos actualizados
            await cur.execute("""
                SELECT CompanyId, CompanyName, NIT, Address, Phone, LineOfBusiness, 
                       InstallationPhotoPath, State, RegistrationDate
                FROM Company WHERE CompanyId = %s
            """, (company_id,))
            updated_company = await cur.fetchone()
            return updated_company
    finally:
        pool.release(conn)


@router.get("/reports/companies", response_model=List[Dict])
async def list_company_reports(request: Request):
    """
    Lista todos los reportes de usuarios contra empresas,
    incluyendo categoría, motivo, nombre de empresa y nombre de usuario.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute("""
                SELECT 
                    cr.ReportId,
                    u.UserId,
                    CONCAT(u.Name, ' ', u.LastName) AS UserName,
                    c.CompanyId,
                    c.CompanyName,
                    cr.Category,
                    cr.Reason,
                    cr.Status,
                    cr.ReportDate
                FROM CompanyReport cr
                JOIN `User` u    ON cr.UserId    = u.UserId
                JOIN Company c   ON cr.CompanyId = c.CompanyId
                ORDER BY cr.ReportDate DESC
            """)
            return await cur.fetchall()
    finally:
        pool.release(conn)


@router.put("/reports/companies/{report_id}", response_model=Dict)
async def process_company_report(report_id: int, request: Request, action: Dict):
    """
    Permite al administrador procesar un reporte de empresa.
    Body esperado: { "action": "resolve" } o { "action": "reject" }

    - "resolve": marca el reporte como 'resolved' y desactiva la empresa.
    - "reject" : marca el reporte como 'rejected'.
    """
    valid_actions = {"resolve": "resolved", "reject": "rejected"}
    act = action.get("action")
    if act not in valid_actions:
        raise HTTPException(status_code=400, detail="Acción inválida")

    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # 1) Verificar que el reporte exista
            await cur.execute("SELECT * FROM CompanyReport WHERE ReportId = %s", (report_id,))
            report = await cur.fetchone()
            if not report:
                raise HTTPException(status_code=404, detail="Reporte no encontrado")

            new_status = valid_actions[act]

            # 2) Si resolve, desactivar la empresa
            if act == "resolve":
                await cur.execute(
                    "UPDATE Company SET State = 'rejected' WHERE CompanyId = %s",
                    (report["CompanyId"],)
                )

            # 3) Actualizar el estado del reporte
            await cur.execute(
                "UPDATE CompanyReport SET Status = %s WHERE ReportId = %s",
                (new_status, report_id)
            )
            await conn.commit()

            # 4) Retornar el reporte actualizado
            await cur.execute("SELECT * FROM CompanyReport WHERE ReportId = %s", (report_id,))
            updated = await cur.fetchone()
            return updated
    finally:
        pool.release(conn)


@router.put("/users/{user_id}", response_model=dict)
async def update_user_profile(user_id: int, request: Request, user_data: dict = Body(...)):
    """
    Permite editar los datos del usuario, excepto correo y archivos.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Verificar si el usuario existe
            await cur.execute("SELECT * FROM User WHERE UserId = %s", (user_id,))
            existing = await cur.fetchone()
            if not existing:
                raise HTTPException(status_code=404, detail="Usuario no encontrado")

            # Actualizar los campos permitidos
            update_query = """
                UPDATE User SET
                    Name = %s,
                    LastName = %s,
                    CUI = %s,
                    Gender = %s,
                    Address = %s,
                    Phone = %s,
                    DateOfBirth = %s
                WHERE UserId = %s
            """
            await cur.execute(update_query, (
                user_data.get("Name", existing["Name"]),
                user_data.get("LastName", existing["LastName"]),
                user_data.get("CUI", existing["CUI"]),
                user_data.get("Gender", existing["Gender"]),
                user_data.get("Address", existing["Address"]),
                user_data.get("Phone", existing["Phone"]),
                user_data.get("DateOfBirth", existing["DateOfBirth"]),
                user_id
            ))
            await conn.commit()

            # Retornar datos actualizados
            await cur.execute("SELECT * FROM User WHERE UserId = %s", (user_id,))
            updated = await cur.fetchone()
            return updated
    finally:
        pool.release(conn)


class CompanyRatingSummary(BaseModel):
    CompanyId: int
    CompanyName: str
    AverageRating: float
    RatingsCount: int
    Comments: List[str]

@router.get("/companies/{company_id}/ratings", response_model=CompanyRatingSummary)
async def get_company_ratings(company_id: int, request: Request):
    """
    Devuelve el promedio de calificación, cantidad de valoraciones y lista de comentarios para una empresa.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Obtener promedio y cantidad
            await cur.execute("""
                SELECT 
                    c.CompanyId,
                    c.CompanyName,
                    AVG(r.Rating) AS AverageRating,
                    COUNT(r.RatingId) AS RatingsCount
                FROM Company c
                LEFT JOIN CompanyRating r ON c.CompanyId = r.CompanyId
                WHERE c.CompanyId = %s
                GROUP BY c.CompanyId
            """, (company_id,))
            summary = await cur.fetchone()
            if not summary:
                raise HTTPException(status_code=404, detail="Empresa no encontrada")

            # Obtener comentarios
            await cur.execute("""
                SELECT Comment FROM CompanyRating
                WHERE CompanyId = %s AND Comment IS NOT NULL AND Comment != ''
            """, (company_id,))
            comments = [row["Comment"] for row in await cur.fetchall()]

            summary["AverageRating"] = float(summary["AverageRating"]) if summary["AverageRating"] is not None else 0.0
            summary["Comments"] = comments
            return summary
    finally:
        pool.release(conn)


@router.get("/report/companies-with-most-jobs")
async def generate_report_companies_with_most_jobs(request: Request):
    """
    Genera un reporte en PDF con las empresas que tienen más solicitudes de empleo publicadas.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Consulta para obtener las empresas con más trabajos publicados
            await cur.execute("""
                SELECT c.CompanyName, COUNT(j.JobId) AS JobCount
                FROM Company c
                JOIN Job j ON c.CompanyId = j.CompanyId
                GROUP BY c.CompanyId
                ORDER BY JobCount DESC
                LIMIT 10
            """)
            result = await cur.fetchall()

            # Crear PDF
            buffer = BytesIO()
            c = canvas.Canvas(buffer, pagesize=letter)
            c.drawString(100, 750, "Empresas con más solicitudes de empleo publicadas:")
            y_position = 730
            for row in result:
                c.drawString(100, y_position, f"{row['CompanyName']} - {row['JobCount']} solicitudes")
                y_position -= 20

            c.save()

            buffer.seek(0)
            pdf_data = buffer.getvalue()

            return StreamingResponse(BytesIO(pdf_data), media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=companies_with_most_jobs.pdf"})
    finally:
        pool.release(conn)


@router.get("/report/most-searched-job-category")
async def generate_report_most_searched_job_category(request: Request):
    """
    Genera un reporte en PDF con la categoría de empleo más buscada por los usuarios.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Consulta para obtener la categoría de empleo más buscada
            await cur.execute("""
                SELECT j.AreaId, a.AreaName, COUNT(ja.ApplicationJobId) AS ApplicationCount
                FROM Job j
                JOIN JobApplication ja ON j.JobId = ja.JobId
                JOIN Area a ON j.AreaId = a.AreaId
                GROUP BY j.AreaId
                ORDER BY ApplicationCount DESC
                LIMIT 1
            """)
            result = await cur.fetchone()

            if not result:
                raise HTTPException(status_code=404, detail="No se encontró información para generar el reporte.")

            # Crear PDF
            buffer = BytesIO()
            c = canvas.Canvas(buffer, pagesize=letter)
            c.drawString(100, 750, f"Categoría de empleo más buscada: {result['AreaName']}")
            c.drawString(100, 730, f"Total de solicitudes: {result['ApplicationCount']}")
            c.save()

            buffer.seek(0)
            pdf_data = buffer.getvalue()

            return StreamingResponse(BytesIO(pdf_data), media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=most_searched_job_category.pdf"})
    finally:
        pool.release(conn)


@router.get("/report/custom-report")
async def generate_custom_report(request: Request):
    """
    Genera un reporte en PDF con información personalizada (se puede personalizar según los requisitos).
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Puedes personalizar esta consulta según lo que necesites
            await cur.execute("SELECT COUNT(*) AS TotalUsers FROM User")
            result = await cur.fetchone()

            # Crear PDF
            buffer = BytesIO()
            c = canvas.Canvas(buffer, pagesize=letter)
            c.drawString(100, 750, "Reporte Personalizado:")
            c.drawString(100, 730, f"Total de usuarios registrados: {result['TotalUsers']}")
            c.save()

            buffer.seek(0)
            pdf_data = buffer.getvalue()

            return StreamingResponse(BytesIO(pdf_data), media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=custom_report.pdf"})
    finally:
        pool.release(conn)

@router.get("/reports/users", response_model=List[dict])
async def list_user_reports(request: Request):
    """
    Muestra todos los reportes realizados por las empresas contra los usuarios.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Consulta con JOIN para obtener el nombre de la empresa
            await cur.execute("""
                SELECT ur.ReportId, ur.UserId, ur.Category, ur.Reason, ur.Status, ur.ReportDate, 
                       c.CompanyName
                FROM UserReport ur
                JOIN Company c ON ur.CompanyId = c.CompanyId
                ORDER BY ur.ReportDate DESC
            """)
            return await cur.fetchall()
    finally:
        pool.release(conn)


@router.post("/reports/users/{report_id}/decision", response_model=dict)
async def process_user_report(report_id: int, request: Request, decision: DecisionR):
    """
    Permite al administrador procesar un reporte de usuario.
    - Si la denuncia es válida, el administrador puede dar de baja al usuario.
    - Si la denuncia no es válida, el administrador puede rechazar el reporte.
    """
    pool, conn = await get_conn(request)
    try:
        async with conn.cursor(aiomysql.DictCursor) as cur:
            # Obtener el reporte con el nombre de la empresa
            await cur.execute("""
                SELECT ur.ReportId, ur.UserId, ur.Category, ur.Reason, ur.Status, ur.ReportDate, 
                       c.CompanyName
                FROM UserReport ur
                JOIN Company c ON ur.CompanyId = c.CompanyId
                WHERE ur.ReportId = %s
            """, (report_id,))
            report = await cur.fetchone()

            if not report:
                raise HTTPException(status_code=404, detail="Reporte no encontrado")

            # Procesar la denuncia
            if decision.valid:
                # Si la denuncia es válida, desactivar al usuario
                await cur.execute("UPDATE `User` SET Active = 'Disabled' WHERE UserId = %s", (report["UserId"],))
                await conn.commit()

                # Cambiar el estado del reporte a "resuelto"
                await cur.execute("UPDATE UserReport SET Status = 'resolved' WHERE ReportId = %s", (report_id,))
            else:
                # Si la denuncia no es válida, marcarla como "rechazada"
                await cur.execute("UPDATE UserReport SET Status = 'rejected' WHERE ReportId = %s", (report_id,))
                await conn.commit()

            # Retornar el resultado del procesamiento
            return {
                "ReportId": report_id,
                "UserId": report["UserId"],
                "CompanyName": report["CompanyName"],
                "Status": "resolved" if decision.valid else "rejected",
                "message": "Usuario dado de baja" if decision.valid else "Reporte rechazado"
            }
    finally:
        pool.release(conn)


        