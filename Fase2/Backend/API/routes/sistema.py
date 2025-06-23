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


class UserRegister(BaseModel):
    Name: str
    LastName: str
    CUI: str
    Gender: str
    Address: str
    Phone: str
    DateOfBirth: str
    Email: str
    Password: str

# class CompanyRegister(BaseModel):
#     CompanyName: str
#     NIT: str
#     Address: str
#     Phone: str
#     LineOfBusiness: str
#     Email: str
#     Password: str
#     Image: UploadFile

class Login(BaseModel):
    Email: str
    Password: str


@router.post("/register/user", status_code=201)
async def register_user(request: Request, data: UserRegister):
    pool, conn = await get_db_connection(request)
    try: 
        async with conn.cursor() as cursor:
            #verificar existencia de email
            await cursor.execute("SELECT 1 FROM User WHERE Email = %s", (data.Email,))
            if await cursor.fetchone():
                raise HTTPException(status_code=400, detail="Email ya registrado")
            
            await cursor.execute("SELECT 1 FROM User WHERE CUI = %s", (data.CUI,))
            if await cursor.fetchone():
                raise HTTPException(status_code=400, detail="CUI ya registrado")
            
            #hashear la contraseña
            hashed_password = bcrypt.hashpw(
                data.Password.encode('utf-8'), 
                bcrypt.gensalt()
            )

            #insertar usuario
            await cursor.execute("""
                INSERT INTO User (Name, LastName, CUI, Gender, Address, Phone, DateOfBirth, Email, PasswordHash)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,(
                data.Name,
                data.LastName,
                data.CUI,
                data.Gender,
                data.Address,
                data.Phone,
                data.DateOfBirth,
                data.Email,
                hashed_password
            ))
            await conn.commit()
            return{"status": "success", "message": "Usuario registrado exitosamente."}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Error interno al registrar usuario")
    finally:
        pool.release(conn)


@router.post("/register/company", status_code=201)
async def register_company(
    request: Request,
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
            code_verification = secrets.token_hex(4).upper()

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
                code_verification
            ))
            await conn.commit()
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
