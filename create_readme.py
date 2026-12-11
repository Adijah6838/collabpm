readme_content = """# CollabPM: Real-Time Collaborative Project Management

A Kanban-style project management platform that allows multiple users to collaborate and move tasks simultaneously in real-time.

## Architecture
- **Frontend**: React + TypeScript (Vite) + Socket.IO Client
- **Backend**: Node.js + Express + Socket.IO Server
- **Database**: PostgreSQL
- **Dockerized**: Full stack runs via Docker Compose.

## Core Features
1. **Real-Time Kanban Board**: Drag-and-drop tasks (Backlog -> Todo -> In Progress -> Review -> Completed). Changes are instantly broadcast to all connected users via WebSockets.
2. **Optimistic UI Updates**: The frontend updates the UI immediately for a snappy feel, then sends the request to the backend.
3. **Conflict Detection (Optimistic Concurrency)**: Each task has a version number. If User A and User B edit the same task simultaneously, the first request succeeds and increments the version. The second request fails with a 409 Conflict, and the UI gracefully reverts the change and alerts the user.

## How to Run

1. Start the entire stack:
   docker compose up -d --build

2. Seed the database with initial tasks:
   docker compose exec db psql -U collabuser -d collabdb -c "INSERT INTO tasks (title, status, version) VALUES ('Design UI', 'BACKLOG', 1), ('Setup API', 'TODO', 1), ('Write Tests', 'IN_PROGRESS', 1), ('Code Review', 'REVIEW', 1);"

3. Open the app: http://localhost:5182

## How to Test

### Test Real-Time Sync
1. Open the app in two different browser windows.
2. Drag a task in Window A.
3. Watch it instantly move in Window B.

### Test Conflict Detection
1. In Window A, drag "Setup API" to "IN PROGRESS".
2. Immediately in Window B (which hasn't updated yet), drag "Setup API" to "REVIEW".
3. Window B will alert you of a conflict, revert the card, and ensure the database state remains consistent.
"""
with open("README.md", "w", encoding="utf-8") as f:
    f.write(readme_content)
print("README.md created successfully!")
