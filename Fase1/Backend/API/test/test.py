import pytest
import uuid
from httpx import AsyncClient
from fastapi import FastAPI

# importa tu app principal; ajusta la ruta si es diferente
from API.main import app  

@pytest.fixture
def anyio_backend():
    return 'asyncio'

@pytest.fixture
async def client():
    async with AsyncClient(app=app, base_url="http://testserver") as c:
        yield c

@pytest.mark.anyio
async def test_list_jobs(client):
    r = await client.get("/jobs")
    assert r.status_code == 200
    assert isinstance(r.json(), list)

@pytest.mark.anyio
async def test_get_job_not_found(client):
    r = await client.get("/jobs/999999")
    assert r.status_code == 404

@pytest.mark.anyio
async def test_register_and_login_user(client):
    # datos únicos para no chocar en cada corrida
    test_email = f"u{uuid.uuid4().hex}@test.com"
    payload = {
        "Name": "Test",
        "LastName": "User",
        "CUI": uuid.uuid4().hex[:13],
        "Gender": "Otro",
        "Address": "Test Addr",
        "Phone": "12345678",
        "DateOfBirth": "1990-01-01",
        "Email": test_email,
        "Password": "Pass1234"
    }
    # registrar
    r1 = await client.post("/register/user", json=payload)
    assert r1.status_code == 201
    assert r1.json()["status"] == "success"

    # login
    r2 = await client.post("/login", json={"Email": test_email, "Password": "Pass1234"})
    assert r2.status_code == 200
    j = r2.json()
    assert j["entidad"] == "User"
    assert j["Email"] == test_email

@pytest.mark.anyio
async def test_register_and_login_company(client):
    test_email = f"c{uuid.uuid4().hex}@test.com"
    payload = {
        "CompanyName": f"Co{uuid.uuid4().hex[:6]}",
        "NIT": f"{uuid.uuid4().hex[:7]}-0",
        "Address": "Addr Co",
        "Phone": "87654321",
        "LineOfBusiness": "Tech",
        "Email": test_email,
        "Password": "CoPass123"
    }
    r1 = await client.post("/register/company", json=payload)
    assert r1.status_code == 201
    assert r1.json()["status"] == "success"

    # login before approval = error
    r2 = await client.post("/login", json={"Email": test_email, "Password": "CoPass123"})
    assert r2.status_code == 400

@pytest.mark.anyio
async def test_admin_endpoints_and_reports(client):
    # listar usuarios (puede estar vacío)
    r1 = await client.get("/users")
    assert r1.status_code == 200
    assert isinstance(r1.json(), list)

    # reportes inválido
    r2 = await client.get("/reports?type=foo")
    assert r2.status_code == 400

    # top_companies
    r3 = await client.get("/reports?type=top_companies")
    assert r3.status_code == 200
    assert "data" in r3.json()
    assert r3.json()["type"] == "top_companies"

@pytest.mark.anyio
async def test_user_applications_crud(client):
    # crear un CV de prueba para userId=1 (ajustar si existe)
    r1 = await client.post("/users/1/cv", json={"PathArchive": "/tmp/x.pdf"})
    assert r1.status_code in (201, 400)

    # intentar aplicar con datos inválidos
    r2 = await client.post("/jobs/1/applications", json={"UserId": 9999, "CVId": 9999})
    assert r2.status_code == 500 or r2.status_code == 400

    # listar postulaciones
    r3 = await client.get("/users/1/applications")
    assert r3.status_code == 200

    # eliminar inexistente
    r4 = await client.delete("/users/1/applications/99999")
    assert r4.status_code in (404, 200)

@pytest.mark.anyio
async def test_company_side_endpoints(client):
    # history jobs para companyId=1
    r1 = await client.get("/companies/1/jobs/history")
    assert r1.status_code == 200
    assert isinstance(r1.json(), list)

    # lista recibidas
    r2 = await client.get("/companies/1/applications")
    assert r2.status_code == 200

    # get detalle app inexistente
    r3 = await client.get("/companies/1/applications/99999")
    assert r3.status_code in (404, 200)