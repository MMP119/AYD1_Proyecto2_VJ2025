import sys
import os

os.environ["DB_HOST"] = "db-test"  
os.environ["DB_PORT"] = "3306"
os.environ["DB_USER"] = "root"
os.environ["DB_PASSWORD"] = "analisis1-2025"
os.environ["DB_NAME"] = "TechTrabajo"

# Ajustar ruta para importar la aplicación
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

# parchear envío de emails para tests
def _noop_send_email(*args, **kwargs):
    # no-op
    return None

# intentamos sobreescribir antes de que se use
try:
    import mailer
    mailer.send_email = _noop_send_email
except ImportError:
    pass

import pytest

# Evitar envíos reales de email durante tests
def pytest_runtest_setup(item):
    # parchea la función send_email para que sea no-op
    try:
        import mailer
        async def _noop_send(subject, to, template_name, context):
            return None
        mailer.send_email = _noop_send
    except ImportError:
        pass

from fastapi.testclient import TestClient
from main import app

@pytest.fixture(scope="module")
def client():
    """
    Crea un TestClient que dura todo el módulo de tests.
    Así no se reinicia la app en cada función.
    """
    with TestClient(app) as c:
        yield c
