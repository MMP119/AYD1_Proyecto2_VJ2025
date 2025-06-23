import sys
import os


os.environ["DB_HOST"] = "127.0.0.1"
os.environ["DB_PORT"] = "3306"
os.environ["DB_USER"] = "root"
os.environ["DB_PASSWORD"] = "analisis1-2025"
os.environ["DB_NAME"] = "TechTrabajo"

# __file__ es .../API/tests/conftest.py
# os.path.dirname(__file__) → .../API/tests
# os.path.dirname(...)       → .../API
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

import pytest
from fastapi.testclient import TestClient
from main import app
from database import get_db_pool

@pytest.fixture(scope="module")
def client():
    """
    Crea un TestClient que dura todo el módulo de tests.
    Así no se reinicia la app en cada función.
    """
    with TestClient(app) as c:
        yield c


@pytest.fixture(autouse=True)
async def clean_db(client):  # se ejecuta antes de cada test
    pool = await get_db_pool(app)
    conn = await pool.acquire()
    try:
        async with conn.cursor() as cur:
            # Orden importa: FK first
            await cur.execute("TRUNCATE TABLE JobApplication")
            await cur.execute("TRUNCATE TABLE CV")
            await cur.execute("TRUNCATE TABLE PositionRequirement")
            await cur.execute("TRUNCATE TABLE Job")
            await cur.execute("TRUNCATE TABLE Company")
            await cur.execute("TRUNCATE TABLE User")
            await conn.commit()
    finally:
        pool.release(conn)
    # yield para que pytest espere a limpiar antes de cada test
    yield