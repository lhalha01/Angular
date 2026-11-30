"""Estado de las tareas (`status`, `completedDate`) y su coherencia con `completed`."""

import pytest
from fastapi.testclient import TestClient

BODY = {"userId": 1, "title": "Preparar informe"}


def create(client: TestClient, **extra) -> dict:
    r = client.post("/todos", json={**BODY, **extra})
    assert r.status_code == 201, r.text
    return r.json()


class TestDatosIniciales:
    def test_el_estado_sigue_a_completed(self, client: TestClient):
        todos = client.get("/todos").json()
        assert all(t["completed"] == (t["status"] == "completed") for t in todos)
        assert all((t["completedDate"] is not None) == t["completed"] for t in todos)

    def test_hay_tareas_en_progreso_y_pendientes(self, client: TestClient):
        statuses = {t["status"] for t in client.get("/todos").json()}
        assert {"pending", "in-progress", "completed"} <= statuses
        assert "cancelled" not in statuses


class TestFiltro:
    def test_filtra_por_estado(self, client: TestClient):
        r = client.get("/todos", params={"status": "in-progress"})
        todos = r.json()
        assert todos and all(t["status"] == "in-progress" for t in todos)
        assert r.headers["X-Total-Count"] == str(len(todos))

    def test_un_estado_desconocido_es_422(self, client: TestClient):
        assert client.get("/todos", params={"status": "hecha"}).status_code == 422

    def test_el_filtro_completed_sigue_funcionando(self, client: TestClient):
        todos = client.get("/todos", params={"completed": "true"}).json()
        assert todos and all(t["status"] == "completed" for t in todos)

    def test_se_combina_con_otros_filtros(self, client: TestClient):
        todos = client.get("/todos", params={"status": "pending", "userId": 1}).json()
        assert all(t["status"] == "pending" and t["userId"] == 1 for t in todos)


class TestCrear:
    def test_por_defecto_pendiente(self, client: TestClient):
        todo = create(client)
        assert (todo["status"], todo["completed"], todo["completedDate"]) == ("pending", False, None)

    @pytest.mark.parametrize("status", ["pending", "in-progress", "cancelled"])
    def test_acepta_los_estados_no_completados(self, client: TestClient, status: str):
        todo = create(client, status=status)
        assert (todo["status"], todo["completed"], todo["completedDate"]) == (status, False, None)

    def test_completada_recibe_la_fecha_de_hoy(self, client: TestClient):
        todo = create(client, status="completed")
        assert todo["completed"] is True
        assert len(todo["completedDate"]) == 10

    def test_respeta_la_fecha_de_finalizacion_enviada(self, client: TestClient):
        todo = create(client, status="completed", completedDate="2026-03-15")
        assert todo["completedDate"] == "2026-03-15"

    def test_la_fecha_de_finalizacion_se_ignora_si_no_esta_completada(self, client: TestClient):
        assert create(client, status="pending", completedDate="2026-03-15")["completedDate"] is None

    def test_un_cliente_anterior_solo_envia_completed(self, client: TestClient):
        assert create(client, completed=True)["status"] == "completed"
        assert create(client, completed=False)["status"] == "pending"

    def test_estado_y_completed_coherentes(self, client: TestClient):
        assert create(client, status="completed", completed=True)["status"] == "completed"
        assert create(client, status="cancelled", completed=False)["status"] == "cancelled"

    @pytest.mark.parametrize("extra", [{"status": "completed", "completed": False}, {"status": "pending", "completed": True}])
    def test_estado_y_completed_contradictorios_es_422(self, client: TestClient, extra: dict):
        assert client.post("/todos", json={**BODY, **extra}).status_code == 422

    def test_un_estado_desconocido_es_422(self, client: TestClient):
        assert client.post("/todos", json={**BODY, "status": "hecha"}).status_code == 422

    def test_una_fecha_de_finalizacion_inventada_es_422(self, client: TestClient):
        assert client.post("/todos", json={**BODY, "status": "completed", "completedDate": "2026-02-30"}).status_code == 422

    def test_admite_la_prioridad_urgent(self, client: TestClient):
        assert create(client, priority="urgent")["priority"] == "urgent"


class TestReemplazar:
    def test_cambia_el_estado(self, client: TestClient):
        todo = create(client)
        r = client.put(f"/todos/{todo['id']}", json={**BODY, "status": "in-progress"})
        assert (r.json()["status"], r.json()["completed"]) == ("in-progress", False)

    def test_completar_y_reabrir(self, client: TestClient):
        todo = create(client, status="in-progress")
        done = client.put(f"/todos/{todo['id']}", json={**BODY, "status": "completed", "completedDate": "2026-04-01"}).json()
        assert (done["completed"], done["completedDate"]) == (True, "2026-04-01")
        reopened = client.put(f"/todos/{todo['id']}", json={**BODY, "status": "pending"}).json()
        assert (reopened["completed"], reopened["completedDate"]) == (False, None)

    def test_sin_estado_ni_completed_no_queda_completada(self, client: TestClient):
        todo = create(client, status="completed")
        assert client.put(f"/todos/{todo['id']}", json=BODY).json()["status"] == "pending"

    def test_cliente_anterior_con_completed_conserva_el_estado_no_completado(self, client: TestClient):
        todo = create(client, status="in-progress")
        r = client.put(f"/todos/{todo['id']}", json={**BODY, "completed": False})
        assert r.json()["status"] == "in-progress"

    def test_cliente_anterior_que_invierte_completed_con_el_estado_antiguo(self, client: TestClient):
        # `{...task, completed: !task.completed}`: lleva el `status` que ya tenía y el `completed` nuevo.
        todo = create(client, status="in-progress")
        r = client.put(f"/todos/{todo['id']}", json={**BODY, "status": todo["status"], "completed": True})
        assert (r.json()["status"], r.json()["completed"]) == ("completed", True)
        back = client.put(f"/todos/{todo['id']}", json={**BODY, "status": "completed", "completed": False})
        assert (back.json()["status"], back.json()["completed"]) == ("pending", False)

    def test_si_cambian_los_dos_y_se_contradicen_es_422(self, client: TestClient):
        todo = create(client)
        assert client.put(f"/todos/{todo['id']}", json={**BODY, "status": "completed", "completed": False}).status_code == 200
        todo = create(client)
        r = client.put(f"/todos/{todo['id']}", json={**BODY, "status": "cancelled", "completed": True})
        assert r.status_code == 422

    def test_una_tarea_completada_conserva_su_fecha_de_finalizacion(self, client: TestClient):
        todo = create(client, status="completed", completedDate="2026-01-10")
        r = client.put(f"/todos/{todo['id']}", json={**BODY, "title": "Nuevo título", "status": "completed"})
        assert r.json()["completedDate"] == "2026-01-10"


class TestModificar:
    def test_cambia_solo_el_estado(self, client: TestClient):
        todo = create(client, priority="high")
        r = client.patch(f"/todos/{todo['id']}", json={"status": "cancelled"}).json()
        assert (r["status"], r["priority"], r["title"]) == ("cancelled", "high", todo["title"])

    def test_completed_true_completa_y_false_reabre(self, client: TestClient):
        todo = create(client, status="in-progress")
        assert client.patch(f"/todos/{todo['id']}", json={"completed": True}).json()["status"] == "completed"
        assert client.patch(f"/todos/{todo['id']}", json={"completed": False}).json()["status"] == "pending"

    def test_completed_false_no_pisa_otro_estado_no_completado(self, client: TestClient):
        todo = create(client, status="cancelled")
        assert client.patch(f"/todos/{todo['id']}", json={"completed": False}).json()["status"] == "cancelled"

    def test_cambiar_otros_campos_conserva_el_estado(self, client: TestClient):
        todo = create(client, status="completed", completedDate="2026-01-10")
        r = client.patch(f"/todos/{todo['id']}", json={"title": "Otro título"}).json()
        assert (r["status"], r["completed"], r["completedDate"]) == ("completed", True, "2026-01-10")

    def test_cambia_la_fecha_de_finalizacion(self, client: TestClient):
        todo = create(client, status="completed", completedDate="2026-01-10")
        r = client.patch(f"/todos/{todo['id']}", json={"completedDate": "2026-02-01"}).json()
        assert r["completedDate"] == "2026-02-01"

    def test_el_estado_no_puede_ser_nulo(self, client: TestClient):
        todo = create(client)
        assert client.patch(f"/todos/{todo['id']}", json={"status": None}).status_code == 422

    def test_estado_y_completed_contradictorios_es_422(self, client: TestClient):
        todo = create(client)
        assert client.patch(f"/todos/{todo['id']}", json={"status": "cancelled", "completed": True}).status_code == 422

    def test_urgent(self, client: TestClient):
        todo = create(client)
        assert client.patch(f"/todos/{todo['id']}", json={"priority": "urgent"}).json()["priority"] == "urgent"
        assert client.get("/todos", params={"priority": "urgent"}).json()[0]["id"] == todo["id"]
