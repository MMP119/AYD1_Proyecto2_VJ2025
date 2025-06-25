from fastapi import APIRouter, HTTPException, Request, BackgroundTasks, UploadFile, File, Depends, Form
from database import get_db_pool
from pydantic import BaseModel, EmailStr
import bcrypt
from typing import Optional
from mailer import send_email
import secrets
from datetime import datetime, timedelta
import aiomysql
import hashlib
import re
import os

router = APIRouter()

# Función para obtener la conexión a la base de datos
async def get_db_connection(request: Request):
    pool = await get_db_pool(request.app)
    conn = await pool.acquire()
    return pool, conn


class Login(BaseModel):
    Email: str
    Password: str


@router.post("/register/user", status_code=201)
async def register_user(
    request: Request,
    Background_tasks: BackgroundTasks,
    Name: str = Form(...),
    LastName: str = Form(...),
    CUI: str = Form(...),
    Gender: str = Form(...),
    Address: str = Form(...),
    Phone: str = Form(...),
    DateOfBirth: str = Form(...),
    Email: str = Form(...),
    Password: str = Form(...),
    Photo: UploadFile = File(...),
    DpiPdf: UploadFile = File(...)
):
    
    # Validar campos obligatorios
    password = Password
    if (len(password) < 8 or
        not re.search(r'[a-z]', password) or
        not re.search(r'[A-Z]', password) or
        not re.search(r'[0-9]', password)):
        raise HTTPException(
            status_code=400,
            detail="La contraseña debe tener al menos 8 caracteres, una minúscula, una mayúscula y un número."
        )
    
    # Validar email
    if not re.match(r"[^@]+@[^@]+\.[^@]+", Email):
        raise HTTPException(status_code=400, detail="Correo electrónico no válido.")

    # Validar foto
    if Photo is None or Photo.filename == "" or not Photo.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Debe subir una fotografía válida (imagen).")

    # Validar PDF
    if DpiPdf is None or DpiPdf.filename == "" or DpiPdf.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Debe subir un archivo PDF válido.")

    # Guardar archivos
    imgs_dir = "Data/UserPhotos"
    pdfs_dir = "Data/UserDpiPdfs"
    os.makedirs(imgs_dir, exist_ok=True)
    os.makedirs(pdfs_dir, exist_ok=True)

    photo_filename = f"{CUI}_{secrets.token_hex(4)}.jpg"
    pdf_filename = f"{CUI}_{secrets.token_hex(4)}.pdf"
    photo_path = os.path.join(imgs_dir, photo_filename)
    pdf_path = os.path.join(pdfs_dir, pdf_filename)

    with open(photo_path, "wb") as f:
        content = await Photo.read()
        f.write(content)
    with open(pdf_path, "wb") as f:
        content = await DpiPdf.read()
        f.write(content)

    rel_photo_path = os.path.relpath(photo_path, os.getcwd())
    rel_pdf_path = os.path.relpath(pdf_path, os.getcwd())

    pool, conn = await get_db_connection(request)
    try:
        async with conn.cursor() as cursor:
            # Verificar existencia de email y CUI
            await cursor.execute("SELECT 1 FROM User WHERE Email = %s", (Email,))
            if await cursor.fetchone():
                raise HTTPException(status_code=400, detail="Email ya registrado")
            await cursor.execute("SELECT 1 FROM User WHERE CUI = %s", (CUI,))
            if await cursor.fetchone():
                raise HTTPException(status_code=400, detail="CUI ya registrado")

            # Hashear la contraseña
            hashed_password = bcrypt.hashpw(
                Password.encode('utf-8'), 
                bcrypt.gensalt()
            )

            # Generar código de verificación de email
            verification_code = secrets.token_hex(4).upper()

            # Insertar usuario
            await cursor.execute("""
                INSERT INTO User (Name, LastName, CUI, Gender, Address, Phone, DateOfBirth, Email, PasswordHash, PhotoPath, DpiPdfPath, EmailVerificationToken)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """, (
                Name,
                LastName,
                CUI,
                Gender,
                Address,
                Phone,
                DateOfBirth,
                Email,
                hashed_password,
                rel_photo_path,
                rel_pdf_path,
                verification_code
            ))
            await conn.commit()

             # mandar correo electrónico
            subject = "Codigo de verificación de email"
            template_name = "email_verification.html"
            context = {
                "name": Name,
                "token": verification_code,
            }

            Background_tasks.add_task(
                send_email,
                subject,
                Email,
                template_name,
                context
            )

            return {"status": "success", "message": "Usuario registrado exitosamente."}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Error interno al registrar usuario")
    finally:
        pool.release(conn)


@router.post("/register/company", status_code=201)
async def register_company(
    request: Request,
    Background_tasks: BackgroundTasks,
    CompanyName: str = Form(...),
    NIT: str = Form(...),
    Address: str = Form(...),
    Phone: str = Form(...),
    LineOfBusiness: str = Form(...),
    Email: str = Form(...),
    Password: str = Form(...),
    Image: UploadFile = File(...)
):
    pool, conn = await get_db_connection(request)
    try:
        # Validar que se suba una imagen
        if Image is None or Image.filename == "":
            raise HTTPException(
                status_code=400,
                detail="Debe subir obligatoriamente una imagen de la empresa."
            )
        if not Image.content_type.startswith("image/"):
            raise HTTPException(
                status_code=400,
                detail="El archivo debe ser una imagen."
            )
        
        #  Guardar la imagen en un directorio especifico
        imgs_dir = "Data/CompanyImages"
        os.makedirs(imgs_dir, exist_ok=True)

        # Guardar la imagen con un nombre único
        image_filename = f"{CompanyName}_{secrets.token_hex(8)}.jpg"
        image_path = os.path.join(imgs_dir, image_filename)

        with open(image_path, "wb") as image_file:
            content = await Image.read()
            image_file.write(content)
        
        # path relativo para guardar en la base de datos
        rel_path = os.path.relpath(image_path, os.getcwd())

        # Validar contraseña segura
        password = Password
        if (len(password) < 8 or
            not re.search(r'[a-z]', password) or
            not re.search(r'[A-Z]', password) or
            not re.search(r'[0-9]', password)):
            raise HTTPException(
                status_code=400,
                detail="La contraseña debe tener al menos 8 caracteres, una minúscula, una mayúscula y un número."
            )

        async with conn.cursor() as cursor:
            await cursor.execute("SELECT 1 FROM Company WHERE CompanyName = %s", (CompanyName,))
            if await cursor.fetchone():
                raise HTTPException(status_code=400, detail="Nombre de compañía ya registrado")
            
            await cursor.execute("SELECT 1 FROM Company WHERE NIT = %s", (NIT,))
            if await cursor.fetchone():
                raise HTTPException(status_code=400, detail="NIT ya registrado")
            
            await cursor.execute("SELECT 1 FROM Company WHERE Email = %s", (Email,))
            if await cursor.fetchone():
                raise HTTPException(status_code=400, detail="Email ya registrado")

            hashed_password = bcrypt.hashpw(
                Password.encode('utf-8'),
                bcrypt.gensalt()
            )

            # codigo verificacion de email
            verification_code = secrets.token_hex(4).upper()

            await cursor.execute("""
                INSERT INTO Company (CompanyName, NIT, Address, Phone, LineOfBusiness, Email, PasswordHash, InstallationPhotoPath, EmailVerificationToken)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            """, (
                CompanyName,
                NIT,
                Address,
                Phone,
                LineOfBusiness,
                Email,
                hashed_password,
                rel_path,
                verification_code
            ))
            await conn.commit()

            # mandar correo electrónico
             # mandar correo electrónico
            subject = "Codigo de verificación de email"
            template_name = "email_verification.html"
            context = {
                "name": CompanyName,
                "token": verification_code,
            }

            Background_tasks.add_task(
                send_email,
                subject,
                Email,
                template_name,
                context
            )

            return {"status": "success", "message": "Empresa registrada exitosamente."}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Error interno al registrar empresa:" + str(e))
    finally:
        pool.release(conn)


@router.post("/login")
async def login_user(request: Request, data: Login):
    pool, conn = await get_db_connection(request)
    try:
        entidad = "" #para saber si es usuario, empresa o administrador

        async with conn.cursor() as cursor:
            # Verificar si el usuario existe
            await cursor.execute("SELECT * FROM User WHERE Email = %s", (data.Email,))
            result = await cursor.fetchone()
            entidad = "user"

            if not result:
                #si no es usuario, verificar si es empresa
                await cursor.execute("SELECT * FROM Company WHERE Email = %s", (data.Email,))
                result = await cursor.fetchone()
                entidad = "company"

                if not result:
                    #si no es ni empresa, puede ser administrador
                    await cursor.execute("SELECT * FROM Administrator WHERE Email = %s", (data.Email,))
                    result = await cursor.fetchone()
                    entidad = "admin"

                    if not result:
                        entidad = ""
                        raise HTTPException(status_code=400, detail="Usuario o contraseña incorrectos")

            if entidad == "user":
                # Verificar si el usuario está activo
                if result[10] != "Active":
                    raise HTTPException(status_code=403, detail="El usuario está deshabilitado. Contacte al administrador.")
            
                # Verificar la contraseña del usuario
                hashed_password = result[9]
                if not bcrypt.checkpw(data.Password.encode('utf-8'), hashed_password.encode('utf-8')):
                    raise HTTPException(status_code=400, detail="Usuario o contraseña incorrectos")
                return {
                    "status": "success", 
                    "message": "Inicio de sesión exitoso",
                    "entidad": entidad,
                    "Id": result[0],
                    "Name": result[1],
                    "LastName": result[2],
                    "CUI": result[3],
                    "Gender": result[4],
                    "Address": result[5],
                    "Phone": result[6],
                    "DateOfBirth": result[7],
                    "Email": result[8],
                    "PhotoPath": result[12],
                    "DpiPdfPath": result[13],
                    "IsEmailVerified": result[15]
                    }

            elif entidad == "company":
                # Verificar la contraseña de la empresa
                hashed_password = result[7]
                if not bcrypt.checkpw(data.Password.encode('utf-8'), hashed_password.encode('utf-8')):
                    raise HTTPException(status_code=400, detail="Usuario o contraseña incorrectos")
                
                #Verificar si la empresa está aprobada, si no; no puede iniciar sesión
                if result[8] != "approved":
                    raise HTTPException(status_code=400, detail="Empresa no aprobada, ponerse en contacto con el administrador")
                
                # Si la empresa está aprobada, retornar los datos                
                return {
                    "status": "success", 
                    "message": "Inicio de sesión exitoso",
                    "entidad": entidad,
                    "Id": result[0],
                    "Name": result[1],
                    "NIT": result[2],
                    "Address": result[3],
                    "Phone": result[4],
                    "LineOfBusiness": result[5],
                    "Email": result[6],
                    "State": result[8],
                    "IsEmailVerified": result[12]

                }
            
            elif entidad == "admin":
                # Verificar la contraseña del administrador
                hashed_password = result[2]
                if not bcrypt.checkpw(data.Password.encode('utf-8'), hashed_password.encode('utf-8')):
                    raise HTTPException(status_code=400, detail="Usuario o contraseña incorrectos")
                return {
                    "status": "success", 
                    "message": "Inicio de sesión exitoso",
                    "entidad": entidad,
                    "Id": result[0],
                    "Name": result[1],
                    "Email": result[3],
                }

    except HTTPException:
        raise
    except Exception as e:
        print(f"Error al iniciar sesión: {e}")
        raise HTTPException(status_code=500, detail="Error interno al iniciar sesión")
    finally:
        pool.release(conn)


@router.post("/admin/validate-archive")
async def validate_admin_archive(request: Request, file: UploadFile = File(...)):
    """
    Valida el archivo de clave de administrador calculando su SHA256 y comparando con la base de datos.
    """
    content = await file.read()
    sha256sum = hashlib.sha256(content).hexdigest()

    pool, conn = await get_db_connection(request)
    try:
        async with conn.cursor() as cursor:
            await cursor.execute(
                "SELECT AdminId FROM AutenticationLogAdmin WHERE ArchivePasswordHash = %s",
                (sha256sum,)
            )
            result = await cursor.fetchone()
            if result:
                return {"valid": True, "AdminId": result[0]}
            else:
                return {"valid": False, "detail": "Archivo de clave incorrecto"}
    finally:
        pool.release(conn)


@router.post("/password-recovery")
async def password_recovery(
    request: Request,
    Background_tasks: BackgroundTasks,
    Email: EmailStr = Form(...)
):
    """
    Inicia el proceso de recuperación de contraseña enviando un correo electrónico con un enlace de restablecimiento.
    """
    pool, conn = await get_db_connection(request)
    try:
        async with conn.cursor() as cursor:
            # Verificar si el email existe en la base de datos
            await cursor.execute("SELECT UserId, Name FROM User WHERE Email = %s", (Email,))
            user = await cursor.fetchone()

            if not user:
                raise HTTPException(status_code=404, detail="Email no encontrado")

            user_id = user[0]
            name = user[1]  

            # Generar token de recuperación
            token = secrets.token_hex(5).upper()
            expiration_time = datetime.now() + timedelta(minutes=5)

            # Guardar el token en la base de datos
            await cursor.execute("""
                INSERT INTO PasswordReset (UserId, Token, ExpiresAt)
                VALUES (%s, %s, %s)
            """, (user_id, token, expiration_time ))
            await conn.commit()

            # mandar correo electrónico
            subject = "Recuperación de contraseña"
            template_name = "password_recovery.html"
            context = {
                "name": name,
                "token": token,
                "expiration": expiration_time.strftime("%d-%m-%Y %H:%M:%S")
            }

            Background_tasks.add_task(
                send_email,
                subject,
                Email,
                template_name,
                context
            )

            return {
                "status": "success", 
                "message": "Correo de recuperación enviado exitosamente.",
                "Id": user_id
            }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error al iniciar recuperación de contraseña: {e}")
        raise HTTPException(status_code=500, detail="Error interno al iniciar recuperación de contraseña")
    finally:
        pool.release(conn)

@router.post("/reset-password")
async def reset_password(
    request: Request,
    Email: str = Form(...),
    Token: str = Form(...),
    NewPassword: str = Form(...)
):
    """
    Restablece la contraseña del usuario utilizando el token de recuperación.
    """

    # Validar nueva contraseña
    if (len(NewPassword) < 8 or
        not re.search(r'[a-z]', NewPassword) or
        not re.search(r'[A-Z]', NewPassword) or
        not re.search(r'[0-9]', NewPassword)):
        raise HTTPException(
            status_code=400,
            detail="La contraseña debe tener al menos 8 caracteres, una minúscula, una mayúscula y un número."
        )
    
    pool, conn = await get_db_connection(request)
    try:
        async with conn.cursor() as cursor:
            # 1. Obtener el id del usuario por el correo y validar que existe
            await cursor.execute("SELECT UserId FROM User WHERE Email = %s", (Email,))
            user = await cursor.fetchone()
            if not user:
                raise HTTPException(status_code=404, detail="Correo electrónico no encontrado.")
            user_id = user[0]

            # 2. Obtener el último registro de PasswordReset para ese usuario
            await cursor.execute("""
                SELECT Token, ExpiresAt, Used 
                FROM PasswordReset 
                WHERE UserId = %s 
                ORDER BY ResetId DESC 
                LIMIT 1
            """, (user_id,))
            reset_row = await cursor.fetchone()
            if not reset_row:
                raise HTTPException(status_code=400, detail="No hay solicitud de recuperación para este usuario.")

            db_token, expires_at, used = reset_row

            # print(f"Token de la base de datos: {db_token}, Token proporcionado: {Token}")
            # print(f"Fecha de expiración: {expires_at}, Usado: {used}")
            # print(f"Fecha y hora actual: {datetime.now()}")

            # 3. Validar el token
            if db_token != Token:
                raise HTTPException(status_code=400, detail="Token inválido.")

            # 4. Validar si el token ya fue usado
            if used == "Yes":
                raise HTTPException(status_code=400, detail="El token ya fue utilizado.")

            # 5. Validar si el token ha expirado
            if expires_at < datetime.now():
                raise HTTPException(status_code=400, detail="El token ha expirado.")

            # 6. Hashear la nueva contraseña
            hashed_password = bcrypt.hashpw(
                NewPassword.encode('utf-8'), 
                bcrypt.gensalt()
            )

            # 7. Actualizar la contraseña del usuario
            await cursor.execute("""
                UPDATE User SET PasswordHash = %s WHERE UserId = %s
            """, (hashed_password, user_id))

            # 8. Marcar el token como usado
            await cursor.execute("""
                UPDATE PasswordReset SET Used = 'Yes' WHERE UserId = %s AND Token = %s
            """, (user_id, Token))

            await conn.commit()

            return {"status": "success", "message": "Contraseña restablecida exitosamente."}
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error al restablecer la contraseña: {e}")
        raise HTTPException(status_code=500, detail="Error interno al restablecer la contraseña")
    finally:
        pool.release(conn)


@router.post("/validate-email")
async def validate_email(
    request: Request,
    Token: str = Form(...),
    UserId:  str = Form(...)
):
    """
    Endpoint para validar el email del usuario o empresa.
    """

    pool, conn = await get_db_connection(request)
    try:
        async with conn.cursor() as cursor:
            # Verificar si el token es válido
            await cursor.execute("""
                SELECT UserId, EmailVerificationToken FROM User WHERE UserId = %s AND EmailVerificationToken = %s
            """, (UserId, Token))
            user = await cursor.fetchone()

            if not user:
                await cursor.execute("""
                    SELECT CompanyId, EmailVerificationToken FROM Company WHERE CompanyId = %s AND EmailVerificationToken = %s
                """, (UserId, Token))
                company = await cursor.fetchone()

                if not company:
                    raise HTTPException(status_code=400, detail="Token de verificación inválido o no encontrado.")

                # Validar empresa
                company_id = company[0]
                await cursor.execute("UPDATE Company SET IsEmailVerified = 'Yes' WHERE CompanyId = %s", (company_id,))
                await conn.commit()
                return {"status": "success", "message": "Email de empresa validado exitosamente."}

            # Validar usuario
            user_id = user[0]
            await cursor.execute("UPDATE User SET IsEmailVerified = 'Yes' WHERE UserId = %s", (user_id,))
            await conn.commit()
            return {"status": "success", "message": "Email de usuario validado exitosamente."}
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Error interno al validar el email: " + str(e))
    finally:
        pool.release(conn)
