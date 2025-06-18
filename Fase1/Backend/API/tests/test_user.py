def test_all_endpoints(client):
    # 1) Registro de usuario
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

    # 2) Registro de compañía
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

    # 3) Login de usuario
    login_payload = {
        "Email": new_user["Email"],
        "Password": new_user["Password"]
    }
    res = client.post("/login", json=login_payload)
    if res.status_code != 200:
        print(">>> ERROR BODY:", res.text)
    assert res.status_code == 200

    # 4) Compañías pendientes → aprobar → comprobación aprobado
    res = client.get("/companies/pending")
    assert res.status_code == 200

    res = client.post("/companies/1/decision", json={"approved": True})
    assert res.status_code == 200

    res = client.get("/companies/approved")
    assert res.status_code == 200

    # 5) Crear oferta de trabajo
    job_post = {
        "JobName": "AutoJob",
        "Location": "Nowhere",
        "Salary": 100,
        "TypeOfContract": "temporary",     # coincide con tu ENUM
        "WorkDay": "full time",
        "Mode": "remote",
        "Description": "desc",
        "MinimumEducation": "none",
        "YearsOfExperience": 0,
        "languages": "none",
        "MinimunAge": 18,
        "MaximunAge": 65
    }
    res = client.post("/companies/1/jobs", json=job_post)
    if res.status_code != 201:
        print(">>> ERROR BODY:", res.text)
    assert res.status_code == 201

    # Capturamos el ID del trabajo recién creado
    job_json = res.json()
    job_id = job_json.get("JobId") or job_json.get("id") or job_json.get("jobId")
    assert job_id is not None, "No se devolvió JobId al crear el trabajo"

    # 6) Consultar lista y detalle de trabajos
    res = client.get("/jobs")
    assert res.status_code == 200

    res = client.get(f"/jobs/{job_id}")
    if res.status_code != 200:
        print(">>> ERROR BODY:", res.text)
    assert res.status_code == 200

    # 7) Subir CV
    res = client.post("/users/1/cv", json={"PathArchive": "/dummy/cv.pdf"})
    if res.status_code != 201:
        print(">>> ERROR BODY:", res.text)
    assert res.status_code == 201

    cv_id = res.json().get("CVId")
    assert cv_id is not None, "No se devolvió CVId al subir el CV"

    # 8) Aplicar al trabajo
    res = client.post(f"/jobs/{job_id}/applications", json={"CVId": cv_id})
    if res.status_code != 201:
        print(">>> ERROR BODY:", res.text)
    assert res.status_code == 201

    app_id = res.json().get("ApplicationJobId")
    assert app_id is not None, "No se devolvió ApplicationJobId al aplicar"

    # 9) Listar y detallar aplicaciones
    res = client.get("/users/1/applications")
    assert res.status_code == 200

    res = client.get("/companies/1/applications")
    assert res.status_code == 200

    res = client.get(f"/companies/1/applications/{app_id}")
    if res.status_code != 200:
        print(">>> ERROR BODY:", res.text)
    assert res.status_code == 200

    # 10) Cambiar estado de la aplicación
    res = client.patch(
        f"/companies/1/applications/{app_id}",
        json={"ApplicationStatus": 3}
    )
    assert res.status_code == 200

    # 11) Eliminar aplicación de usuario
    res = client.delete(f"/users/1/applications/{app_id}")
    assert res.status_code == 200

    # 12) Reportes
    for rpt in ("top_companies", "top_categories"):
        res = client.get(f"/reports?type={rpt}")
        assert res.status_code == 200

    # 13) Histórico de trabajos
    res = client.get("/companies/1/jobs/history")
    assert res.status_code == 200

    # 14) Listar usuarios y eliminación final
    res = client.get("/users")
    assert res.status_code == 200

    res = client.delete("/companies/1")
    assert res.status_code == 200

    res = client.delete("/users/1")
    assert res.status_code == 200
