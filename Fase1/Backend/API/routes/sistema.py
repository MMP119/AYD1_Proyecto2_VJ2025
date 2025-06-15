from fastapi import APIRouter, HTTPException, Request, BackgroundTasks
from database import get_db_pool
from pydantic import BaseModel, EmailStr
import bcrypt
from typing import Optional
from mailer import send_email
import secrets
from datetime import datetime, timedelta
import aiomysql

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

class CompanyRegister(BaseModel):
    CompanyName: str
    NIT: str
    Address: str
    Phone: str
    LineOfBusiness: str
    Email: str
    Password: str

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
                INSERT INTO User (Name, LastName, CUI, Gender, Address, Phone, DateOfBirth, Email, Password)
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
async def register_company(request: Request, data: CompanyRegister):
    pool, conn = await get_db_connection(request)
    try:
        async with conn.cursor() as cursor:
            # verificar existencia de email
            await cursor.execute("SELECT 1 FROM Company WHERE CompanyName = %s", (data.CompanyName,))
            if await cursor.fetchone():
                raise HTTPException(status_code=400, detail="Nombre de compañía ya registrado")
            
            await cursor.execute("SELECT 1 FROM Company WHERE NIT = %s", (data.NIT,))
            if await cursor.fetchone():
                raise HTTPException(status_code=400, detail="NIT ya registrado")
            
            # verificar existencia de email
            await cursor.execute("SELECT 1 FROM Company WHERE Email = %s", (data.Email,))
            if await cursor.fetchone():
                raise HTTPException(status_code=400, detail="Email ya registrado")

            # hashear la contraseña
            hashed_password = bcrypt.hashpw(
                data.Password.encode('utf-8'),
                bcrypt.gensalt()
            )

            # insertar empresa
            await cursor.execute("""
                INSERT INTO Company (CompanyName, NIT, Address, Phone, LineOfBusiness, Email, Password)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """, (
                data.CompanyName,
                data.NIT,
                data.Address,
                data.Phone,
                data.LineOfBusiness,
                data.Email,
                hashed_password
            ))
            await conn.commit()
            return {"status": "success", "message": "Empresa registrada exitosamente."}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Error interno al registrar empresa")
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
            entidad = "User"

            if not result:
                #si no es usuario, verificar si es empresa
                await cursor.execute("SELECT * FROM Company WHERE Email = %s", (data.Email,))
                result = await cursor.fetchone()
                entidad = "Company"

                if not result:
                    #si no es ni empresa, puede ser administrador
                    await cursor.execute("SELECT * FROM Administrator WHERE Email = %s", (data.Email,))
                    result = await cursor.fetchone()
                    entidad = "Administrator"

                    if not result:
                        entidad = ""
                        raise HTTPException(status_code=400, detail="Usuario o contraseña incorrectos")

            if entidad == "User":
                # Verificar la contraseña del usuario
                hashed_password = result[9]
                if not bcrypt.checkpw(data.Password.encode('utf-8'), hashed_password.encode('utf-8')):
                    raise HTTPException(status_code=400, detail="Usuario o contraseña incorrectos")
                return {
                    "status": "success", 
                    "message": "Inicio de sesión exitoso",
                    "entidad": entidad,
                    "UserId": result[0],
                    "Name": result[1],
                    "LastName": result[2],
                    "CUI": result[3],
                    "Gender": result[4],
                    "Address": result[5],
                    "Phone": result[6],
                    "DateOfBirth": result[7],
                    "Email": result[8],
                    }

            elif entidad == "Company":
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
                    "CompanyId": result[0],
                    "CompanyName": result[1],
                    "NIT": result[2],
                    "Address": result[3],
                    "Phone": result[4],
                    "LineOfBusiness": result[5],
                    "Email": result[6],
                    "State": result[8],
                }
            
            elif entidad == "Administrator":
                # Verificar la contraseña del administrador
                hashed_password = result[2]
                if not bcrypt.checkpw(data.Password.encode('utf-8'), hashed_password.encode('utf-8')):
                    raise HTTPException(status_code=400, detail="Usuario o contraseña incorrectos")
                return {
                    "status": "success", 
                    "message": "Inicio de sesión exitoso",
                    "entidad": entidad,
                    "AdminId": result[0],
                    "User": result[1],
                    "Email": result[3],
                }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail="Error interno al iniciar sesión")
    finally:
        pool.release(conn)
