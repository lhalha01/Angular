"""Migración del esquema 5 al 6: `todos.status`, `todos.completed_date` y la prioridad 'urgent'."""

import sqlite3
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.db import PROJECTS_SCHEMA, SCHEMA_VERSION, USERS_SCHEMA, init_db
from app.main import create_app
from tests.test_migration_v5 import TODOS_V4 as TODOS_V5

SEED_USER_ID = 1


def make_v5_db(db_path: Path) -> None:
    """Una base de datos del esquema 5: tareas sin `status` y con solo tres prioridades."""
    conn = sqlite3.connect(db_path)
    conn.executescript(PROJECTS_SCHEMA + USERS_SCHEMA + TODOS_V5)
    conn.execute("INSERT INTO users (id, name, email) VALUES (1, 'Uno', 'uno@x.com')")
    conn.executemany(
        "INSERT INTO todos (id, user_id, title, completed, created_at, priority, description, start_date, end_date, tags) "
        "VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
            (1, "Pendiente", 0, "2026-01-01T00:00:01.000Z", "high", "Con detalle", "2026-02-01", "2026-03-01", '["a","b"]'),
            (2, "Hecha", 1, "2026-01-02T08:30:00.000Z", "low", None, None, None, "[]"),
        ],
    )
    conn.execute("DELETE FROM sqlite_sequence WHERE name = 'todos'")
    conn.execute("INSERT INTO sqlite_sequence (name, seq) VALUES ('todos', 9)")
    conn.execute("PRAGMA user_version = 5")
    conn.commit()
    conn.close()


def version(db_path: Path) -> int:
    conn = sqlite3.connect(db_path)
    try:
        return conn.execute("PRAGMA user_version").fetchone()[0]
    finally:
        conn.close()


class TestMigracion:
    def test_deduce_el_estado_de_completed(self, db_path: Path):
        make_v5_db(db_path)
        todos = {t["id"]: t for t in TestClient(create_app(db_path)).get("/todos").json()}
        assert (todos[1]["status"], todos[1]["completed"], todos[1]["completedDate"]) == ("pending", False, None)
        assert (todos[2]["status"], todos[2]["completed"], todos[2]["completedDate"]) == ("completed", True, "2026-01-02")

    def test_conserva_los_datos_que_habia(self, db_path: Path):
        make_v5_db(db_path)
        todo = TestClient(create_app(db_path)).get("/todos/1").json()
        assert todo["title"] == "Pendiente"
        assert todo["priority"] == "high"
        assert todo["description"] == "Con detalle"
        assert (todo["startDate"], todo["endDate"], todo["tags"]) == ("2026-02-01", "2026-03-01", ["a", "b"])
        assert todo["createdAt"] == "2026-01-01T00:00:01.000Z"

    def test_conserva_el_contador_de_ids(self, db_path: Path):
        make_v5_db(db_path)
        client = TestClient(create_app(db_path))
        created = client.post("/todos", json={"userId": 1, "title": "Nueva tarea"}).json()
        assert created["id"] == 10  # el contador seguía en 9: no se reutilizan ids

    def test_ahora_admite_la_prioridad_urgent(self, db_path: Path):
        make_v5_db(db_path)
        client = TestClient(create_app(db_path))
        assert client.patch("/todos/1", json={"priority": "urgent"}).json()["priority"] == "urgent"

    def test_marca_la_version_y_no_se_repite(self, db_path: Path):
        make_v5_db(db_path)
        init_db(db_path)
        assert version(db_path) == SCHEMA_VERSION == 6
        client = TestClient(create_app(db_path))
        client.patch("/todos/1", json={"status": "in-progress"})
        assert TestClient(create_app(db_path)).get("/todos/1").json()["status"] == "in-progress"

    def test_se_mantiene_el_borrado_en_cascada(self, db_path: Path):
        make_v5_db(db_path)
        client = TestClient(create_app(db_path))
        client.delete(f"/users/{SEED_USER_ID}")
        assert client.get("/todos").json() == []

    def test_desde_el_esquema_cero_llega_a_la_version_actual(self, db_path: Path):
        from tests.test_db import make_legacy_db

        make_legacy_db(db_path)
        client = TestClient(create_app(db_path))
        assert version(db_path) == SCHEMA_VERSION
        todos = client.get("/todos").json()
        assert todos
        assert all(t["completed"] == (t["status"] == "completed") for t in todos)


class TestRestriccionesDeLaBaseDeDatos:
    @pytest.mark.parametrize(
        "sql",
        [
            "UPDATE todos SET status = 'hecha' WHERE id = 1",  # estado fuera del dominio
            "UPDATE todos SET priority = 'critica' WHERE id = 1",  # prioridad fuera del dominio
            "UPDATE todos SET completed = 1 WHERE id = 1",  # completed sin status 'completed'
            "UPDATE todos SET status = 'completed' WHERE id = 1",  # status 'completed' sin completed
            "UPDATE todos SET completed_date = '2026-01-01' WHERE id = 1",  # fecha sin estar completada
        ],
    )
    def test_rechaza_lo_incoherente(self, db_path: Path, sql: str):
        TestClient(create_app(db_path))
        conn = sqlite3.connect(db_path)
        try:
            # la primera tarea sembrada no está completada
            assert conn.execute("SELECT completed FROM todos WHERE id = 1").fetchone()[0] == 0
            with pytest.raises(sqlite3.IntegrityError):
                conn.execute(sql)
        finally:
            conn.close()
