def test_all_endpoints(client):

    # 1) Registrar usuario
    new_user = {
        "Name": "Test",
        "LastName": "User",
        "CUI": "9999999990000",
        "Gender": "Masculino",
        "Address": "Test City",
        "Phone": "50000000",
        "DateOfBirth": "1990-01-01",
        "Email": "test@example.com",
        "Password": "Pass1234"
    }
    res = client.post("/register/user", json=new_user)
    if res.status_code != 201:
        print(">>> ERROR BODY:", res.text)
    assert res.status_code == 201

    # 2) Registrar empresa
    new_company = {
        "CompanyName": "AutoCorp",
        "NIT": "0000000-0",
        "Address": "Nowhere",
        "Phone": "00000000",
        "LineOfBusiness": "Test",
        "Email": "corp@test.com",
        "Password": "Bb123456"
    }
    res = client.post("/register/company", json=new_company)
    if res.status_code != 201:
        print(">>> ERROR BODY:", res.text)
    assert res.status_code == 201

    # 3) Login de usuario y extracción de user_id
    login_payload = {
        "Email": new_user["Email"],
        "Password": new_user["Password"]
    }
    res = client.post("/login", json=login_payload)
    if res.status_code != 200:
        print(">>> ERROR BODY:", res.text)
    assert res.status_code == 200
    login_json = res.json()
    assert login_json["entidad"] == "user"
    user_id = int(login_json["Id"])

    # 4) Listar empresas pendientes y extraer company_id
    res = client.get("/companies/pending")
    assert res.status_code == 200
    pending = res.json()
    company_id = pending[0]["CompanyId"]

    # 5) Aprobar empresa
    res = client.post(f"/companies/{company_id}/decision", json={"approved": True})
    assert res.status_code == 200

    # 6) Ver empresas aprobadas
    res = client.get("/companies/approved")
    assert res.status_code == 200
    approved = res.json()
    assert any(c["CompanyId"] == company_id for c in approved)

    # 7) Publicar un trabajo y extraer job_id
    job_post = {
        "JobName": "AutoJob",
        "Location": "Nowhere",
        "Salary": 100.00,
        "TypeOfContract": "temporary",
        "WorkDay": "full time",
        "Mode": "remote",
        "Description": "desc",
        "MinimumEducation": "none",
        "YearsOfExperience": 0,
        "languages": "none",
        "MinimunAge": 18,
        "MaximunAge": 65,
        "Area": 1,
    }
    res = client.post(f"/companies/{company_id}/jobs", json=job_post)
    if res.status_code != 201:
        print(">>> ERROR BODY:", res.text)
    assert res.status_code == 201
    job_id = res.json()["JobId"]

    # 8) Listar trabajos activos
    res = client.get("/jobs")
    assert res.status_code == 200

    # 9) Verificar que el usuario aún no aplica (exists=false)
    res = client.get(f"/jobs/{job_id}/applications/check", params={"user_id": user_id})
    assert res.status_code == 200
    assert res.json()["exists"] is False

    # 10) Subir CV (multipart/form-data)
    files = {
        "file": ("dummy.pdf", b"%PDF-1.4 dummy content", "application/pdf")
    }
    res = client.post(f"/users/{user_id}/cv", files=files)
    if res.status_code != 201:
        print(">>> ERROR BODY:", res.text)
    assert res.status_code == 201
    cv_json = res.json()
    cv_id = cv_json["CVId"]
    assert cv_id is not None

    # 11) Aplicar al trabajo — aquí va el cambio
    res = client.post(
        f"/jobs/{job_id}/applications",
        json={"UserId": user_id, "JobId": job_id, "CVId": cv_id}
    )
    if res.status_code != 201:
        print(">>> ERROR BODY:", res.text)
    assert res.status_code == 201
    app_id = res.json()["ApplicationJobId"]

    # 12) Verificar que ahora sí existe aplicación (exists=true)
    res = client.get(f"/jobs/{job_id}/applications/check", params={"user_id": user_id})
    assert res.status_code == 200
    assert res.json()["exists"] is True

    # 13) Listar postulaciones de usuario
    res = client.get(f"/users/{user_id}/applications")
    assert res.status_code == 200

    # 14) Listar postulaciones recibidas por la empresa
    res = client.get(f"/companies/{company_id}/applications")
    assert res.status_code == 200

    # 15) Obtener detalle de la aplicación (antes de borrar)
    res = client.get(f"/companies/{company_id}/applications/{app_id}")
    if res.status_code != 200:
        print(">>> ERROR BODY:", res.text)
    assert res.status_code == 200

    # 16) Actualizar estado de la aplicación
    res = client.patch(
        f"/companies/{company_id}/applications/{app_id}",
        json={"ApplicationStatus": 2}
    )
    assert res.status_code == 200

    # 17) Ahora sí, eliminar la postulación del usuario
    res = client.delete(f"/users/{user_id}/applications/{app_id}")
    assert res.status_code == 200



    # 18) Generar reportes
    for rpt in ("top_companies", "top_categories"):
        res = client.get(f"/reports?type={rpt}")
        assert res.status_code == 200
        assert res.json()["type"] == rpt

    # 19) Histórico de vacantes de la empresa
    res = client.get(f"/companies/{company_id}/jobs/history")
    assert res.status_code == 200

    # 20) Listar todos los usuarios
    res = client.get("/users")
    assert res.status_code == 200

    # 21) Desactivar empresa y usuario
    res = client.delete(f"/companies/{company_id}")
    assert res.status_code == 200
    res = client.delete(f"/users/{user_id}")
    assert res.status_code == 200
