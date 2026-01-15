# Kanban CLI + Web App

A kanban board application designed for both AI agents (CLI) and humans (Web UI). Built with TypeScript and Bun.

## Features

- ✅ CLI interface for AI agents
- 🌐 Web UI for humans
- 📝 Create, update, delete tasks
- 🔀 Move tasks between columns
- 🎯 Set task priority (high, medium, low)
- 📅 Set due dates
- 💾 JSON file storage
- 🎨 Drag & drop in web UI

## Quick Start

```bash
# Install dependencies
bun install

# Initialize kanban board
bun run init

# Add a task
bun run add "Fix login bug"

# Start web server
bun run web [port]  # Default port: 3000
```

## CLI Commands

```bash
# Initialize kanban board
bun run init

# Add a task
bun run add "Fix login bug"

# Update a task (interactive)
bun run update task_123

# Delete a task
bun run delete task_123

# Move task to a different column
bun run move task_123 col_done

# List all tasks
bun run list

# List tasks in a specific column
bun run list col_todo

# List all columns
bun run columns

# Show help (for all CLI options)
bun run cli help
```

## Web Usage

Start the web server:

```bash
bun run web
```

Then open http://localhost:3000 in your browser.

## Project Structure

```
src/
├── cli/              # CLI commands
├── core/             # Core logic (types, store)
├── web/              # Web server & UI
│   ├── server.ts     # HTTP server
│   └── public/       # Static files (HTML, CSS, JS)
└── index.ts          # Entry point

data/
└── kanban.json       # Data storage
```

## API Endpoints

- `GET /api/kanban` - Get full kanban board
- `POST /api/tasks` - Create a task
- `PUT /api/tasks/:id` - Update a task
- `PUT /api/tasks/:id/move` - Move task to column
- `DELETE /api/tasks/:id` - Delete a task

## Data Model

```json
{
  "columns": [
    {
      "id": "col_todo",
      "name": "To Do",
      "order": 0
    }
  ],
  "tasks": [
    {
      "id": "task_123",
      "columnId": "col_todo",
      "title": "Task title",
      "description": "Task description",
      "priority": "high",
      "dueDate": "2026-01-20",
      "order": 0,
      "createdAt": "2026-01-15T10:00:00Z",
      "updatedAt": "2026-01-15T10:00:00Z"
    }
  ]
}
```

## Testing

```bash
# Run all tests
bun test

# Run tests in watch mode
bun test --watch
```
