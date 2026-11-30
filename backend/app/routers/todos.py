"""Recurso /todos (tareas). Compatible con el de JSONPlaceholder, pero con los cambios guardados."""

import json
import sqlite3
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from ..db import get_db, now_iso
from ..schemas import (
    END_BEFORE_START,
    Priority,
    Status,
    TodoCreate,
    TodoIn,
    TodoOut,
    TodoPatch,
    end_before_start,
)

router = APIRouter(prefix="/todos", tags=["todos"])

# scope="function": la conexión se cierra (y se hace el commit) ANTES de enviar la respuesta.
# Sin esto, FastAPI confirma los cambios después de responder y un cliente rápido que lee
# justo tras escribir vería datos antiguos.
Db = Annotated[sqlite3.Connection, Depends(get_db, scope="function")]


def _to_todo(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "userId": row["user_id"],
        "title": row["title"],
        "completed": bool(row["completed"]),
        "createdAt": row["created_at"],
        "priority": row["priority"],
        "description": row["description"],
        "startDate": row["start_date"],
        "endDate": row["end_date"],
        "tags": json.loads(row["tags"]),
        "status": row["status"],
        "completedDate": row["completed_date"],
    }


def _resolve_state(sent: dict[str, Any], current: dict[str, Any] | None) -> tuple[str, str | None]:
    """Devuelve `(status, completed_date)` que se guardan, a partir de lo que trae la petición (`sent`: solo los
    campos realmente enviados) y de la tarea guardada (`current`, o `None` al crear).

    `completed` y `status` expresan lo mismo (`completed == (status == 'completed')`):
    - Solo `status`: manda. Solo `completed`: `true` → 'completed'; `false` → se conserva el estado actual salvo que
      fuera 'completed' (entonces 'pending'). Ninguno: se conserva el estado (en una tarea nueva, 'pending').
    - Ambos y coherentes: se usa `status`. Ambos y contradictorios: en POST es un 422; en PUT/PATCH gana el que
      difiere de lo guardado (un cliente anterior que reenvía la tarea con `completed` invertido y un `status`
      antiguo); si difieren los dos, 422.
    `completed_date` solo existe con 'completed': se usa la enviada, o la que ya tenía, o la de hoy (UTC).
    """
    status_sent: str | None = sent.get("status")
    completed_sent: bool | None = sent.get("completed")
    current_status = current["status"] if current else None

    if status_sent is not None and completed_sent is not None and (status_sent == "completed") != completed_sent:
        contradiction = "'status' y 'completed' se contradicen"
        if current is None:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, contradiction)
        status_changed = status_sent != current_status
        completed_changed = completed_sent != current["completed"]
        if status_changed and completed_changed:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, contradiction)
        if completed_changed:
            status_sent = None  # gana `completed`
        else:
            completed_sent = None  # gana `status`

    if status_sent is not None:
        new_status = status_sent
    elif completed_sent is None:
        new_status = current_status or "pending"
    elif completed_sent:
        new_status = "completed"
    elif current_status is not None and current_status != "completed":
        new_status = current_status
    else:
        new_status = "pending"

    if new_status != "completed":
        return new_status, None
    kept = current["completedDate"] if current and current_status == "completed" else None
    return new_status, sent.get("completedDate") or kept or now_iso()[:10]


def _fetch(db: sqlite3.Connection, todo_id: int) -> dict[str, Any]:
    row = db.execute("SELECT * FROM todos WHERE id = ?", (todo_id,)).fetchone()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Tarea {todo_id} no encontrada")
    return _to_todo(row)


def _ensure_user_exists(db: sqlite3.Connection, user_id: int) -> None:
    """Una tarea no puede asignarse a un usuario que no existe. La base de datos ya lo impide con
    una clave foránea; esta comprobación previa da un 422 con un mensaje claro en lugar de un 500."""
    if db.execute("SELECT 1 FROM users WHERE id = ?", (user_id,)).fetchone() is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, f"El usuario {user_id} no existe"
        )


def _ensure_dates_in_order(start: str | None, end: str | None) -> None:
    """Comprueba el orden de las fechas cuando una viene del cuerpo y la otra de la tarea guardada."""
    if end_before_start(start, end):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, END_BEFORE_START)


@router.get("", response_model=list[TodoOut])
def list_todos(
    response: Response,
    db: Db,
    user_id: Annotated[int | None, Query(alias="userId", ge=1)] = None,
    completed: bool | None = None,
    priority: Priority | None = None,
    status_filter: Annotated[Status | None, Query(alias="status")] = None,
    q: Annotated[str | None, Query(description="Busca en el título")] = None,
    page: Annotated[int | None, Query(alias="_page", ge=1)] = None,
    limit: Annotated[int | None, Query(alias="_limit", ge=1, le=200)] = None,
) -> list[dict[str, Any]]:
    """Lista tareas, filtrando opcionalmente por `userId`, `completed`, `priority`, `status` y `q`. Con `_page` y
    `_limit` pagina; `X-Total-Count` indica el total (ya filtrado, antes de paginar). Sin
    `_limit` devuelve todas."""
    conditions: list[str] = []
    params: list[Any] = []
    if user_id is not None:
        conditions.append("user_id = ?")
        params.append(user_id)
    if completed is not None:
        conditions.append("completed = ?")
        params.append(int(completed))
    if priority is not None:
        conditions.append("priority = ?")
        params.append(priority)
    if status_filter is not None:
        conditions.append("status = ?")
        params.append(status_filter)
    if q and q.strip():
        conditions.append("title LIKE ?")
        params.append(f"%{q.strip()}%")
    where = f"WHERE {' AND '.join(conditions)}" if conditions else ""

    total = db.execute(f"SELECT COUNT(*) FROM todos {where}", params).fetchone()[0]
    response.headers["X-Total-Count"] = str(total)

    sql = f"SELECT * FROM todos {where} ORDER BY id"
    if limit is not None:
        sql += " LIMIT ? OFFSET ?"
        params = [*params, limit, ((page or 1) - 1) * limit]
    return [_to_todo(row) for row in db.execute(sql, params).fetchall()]


@router.get("/{todo_id}", response_model=TodoOut)
def get_todo(todo_id: int, db: Db) -> dict[str, Any]:
    return _fetch(db, todo_id)


@router.post("", response_model=TodoOut, status_code=status.HTTP_201_CREATED)
def create_todo(body: TodoCreate, db: Db) -> dict[str, Any]:
    """Crea una tarea. El id y la fecha de creación los asigna el servidor, salvo que se envíen:
    entonces se respetan (el id solo si está libre; si no, 409). Es lo que permite **restaurar**
    una tarea borrada exactamente como era."""
    _ensure_user_exists(db, body.userId)
    if body.id is not None and db.execute("SELECT 1 FROM todos WHERE id = ?", (body.id,)).fetchone():
        raise HTTPException(status.HTTP_409_CONFLICT, f"El id {body.id} ya está en uso")
    new_status, completed_date = _resolve_state(body.model_dump(exclude_unset=True), None)
    cursor = db.execute(
        "INSERT INTO todos (id, user_id, title, completed, created_at, priority, description, start_date, end_date, tags, "
        "status, completed_date) "
        "VALUES (:id, :user_id, :title, :completed, :created_at, :priority, :description, :start_date, :end_date, :tags, "
        ":status, :completed_date)",
        {
            "id": body.id,
            "user_id": body.userId,
            "title": body.title,
            "completed": int(new_status == "completed"),
            "created_at": body.createdAt or now_iso(),
            "priority": body.priority,
            "description": body.description,
            "start_date": body.startDate,
            "end_date": body.endDate,
            "tags": json.dumps(body.tags, ensure_ascii=False),
            "status": new_status,
            "completed_date": completed_date,
        },
    )
    return _fetch(db, cursor.lastrowid)


@router.put("/{todo_id}", response_model=TodoOut)
def replace_todo(todo_id: int, body: TodoIn, db: Db) -> dict[str, Any]:
    """Sustituye la tarea. La fecha de creación no cambia nunca (la gestiona el servidor), así que
    si el cuerpo incluye `createdAt` se ignora. Los campos opcionales que el cuerpo no incluya
    (`priority`, `description`, `startDate`, `endDate`, `tags`) se conservan (así un cliente anterior a esos
    campos no los reinicia al guardar); para borrarlos hay que enviarlos vacíos (`null` o `[]`)."""
    current = _fetch(db, todo_id)
    _ensure_user_exists(db, body.userId)
    kept = {
        field: getattr(body, field) if field in body.model_fields_set else current[field]
        for field in ("priority", "description", "startDate", "endDate", "tags")
    }
    sent = body.model_dump(exclude_unset=True)
    if sent.get("status") is None:
        sent.setdefault("completed", False)  # PUT sustituye la tarea: sin estado ni `completed`, no está completada
    _ensure_dates_in_order(kept["startDate"], kept["endDate"])  # una fecha enviada contra otra conservada
    new_status, completed_date = _resolve_state(sent, current)
    db.execute(
        "UPDATE todos SET user_id = ?, title = ?, completed = ?, priority = ?, description = ?, "
        "start_date = ?, end_date = ?, tags = ?, status = ?, completed_date = ? WHERE id = ?",
        (
            body.userId,
            body.title,
            int(new_status == "completed"),
            kept["priority"],
            kept["description"],
            kept["startDate"],
            kept["endDate"],
            json.dumps(kept["tags"], ensure_ascii=False),
            new_status,
            completed_date,
            todo_id,
        ),
    )
    return _fetch(db, todo_id)


@router.patch("/{todo_id}", response_model=TodoOut)
def update_todo(todo_id: int, body: TodoPatch, db: Db) -> dict[str, Any]:
    """Cambia solo los campos enviados."""
    current = _fetch(db, todo_id)
    changes = body.model_dump(exclude_unset=True)
    if "userId" in changes:
        if changes["userId"] is None:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT, "El campo 'userId' no puede ser nulo"
            )
        _ensure_user_exists(db, changes["userId"])
    for field in ("title", "completed", "priority", "tags", "status"):
        if field in changes and changes[field] is None:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT, f"El campo '{field}' no puede ser nulo"
            )
    merged = {**current, **changes}
    _ensure_dates_in_order(merged["startDate"], merged["endDate"])
    new_status, completed_date = _resolve_state(changes, current)
    db.execute(
        "UPDATE todos SET user_id = ?, title = ?, completed = ?, priority = ?, description = ?, "
        "start_date = ?, end_date = ?, tags = ?, status = ?, completed_date = ? WHERE id = ?",
        (
            merged["userId"],
            merged["title"],
            int(new_status == "completed"),
            merged["priority"],
            merged["description"],
            merged["startDate"],
            merged["endDate"],
            json.dumps(merged["tags"], ensure_ascii=False),
            new_status,
            completed_date,
            todo_id,
        ),
    )
    return _fetch(db, todo_id)


@router.delete("/{todo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_todo(todo_id: int, db: Db) -> Response:
    _fetch(db, todo_id)
    db.execute("DELETE FROM todos WHERE id = ?", (todo_id,))
    return Response(status_code=status.HTTP_204_NO_CONTENT)
