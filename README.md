# Team Task Tracker

Simple full-stack demo app for managing team tasks in a Kanban-style board.

## Backend (Spring Boot, Java)

- **Tech**: Spring Boot (in-memory storage, no database), Java 17.
- **Port**: `8080`.
- **Endpoints**:
  - `GET /tasks` — list all tasks.
  - `GET /tasks?status={status}` — list tasks filtered by status (`to do`, `in progress`, `done`).
  - `POST /tasks` — create a task.
    - Body: `{ "description": string, "status": "to do" | "in progress" | "done", "assignee": string }`
  - `PUT /tasks/{id}` — update status of a task.
    - Body: `{ "status": "to do" | "in progress" | "done" }`

### Run backend

From the `backend` folder:

```bash
# install dependencies and run
mvn spring-boot:run
```

The API will be available at `http://localhost:8080`.

## Frontend (React + Vite)

- **Tech**: React 18, Vite, `react-beautiful-dnd`.
- **Port**: `3000`.
- **Features**:
  - Kanban board with columns: **To Do**, **In Progress**, **Done**.
  - Add new task (description, assignee, initial status).
  - Drag-and-drop tasks between columns (updates backend via API).
  - Buttons on each card to manually change status.
  - Filter by status (All / per-status); filter preference is saved to `localStorage`.

### Run frontend

From the `frontend` folder:

```bash
npm install
npm run dev
```

The app will be available at `http://localhost:3000` and will talk to the backend running on `http://localhost:8080`.

## Notes on AI Usage

This project was built with the help of Cursor AI:

- **Structure**: Generated the initial Spring Boot and React/Vite structure, including API design and component layout.
- **Code**: Let AI draft boilerplate for the in-memory service, REST controller, and drag-and-drop board with `react-beautiful-dnd`.
- **Corrections**: Manually adjusted configuration (ports, proxy/CORS) and simplified code where generated output was more complex than needed.
- **Learning**: Demonstrates how to iterate quickly with AI, then refine and keep only what is necessary for a clean, minimal implementation.

