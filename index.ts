console.log(`
📋 Kanban CLI - For AI Agents and Humans

Run commands:
  bun run cli <command>     - Use kanban from CLI
  bun run web [port]        - Start web server
  bun run dev               - Initialize and get started

CLI commands:
  kanban init               Initialize kanban board
  kanban add <title>        Add a task
  kanban update <task-id>   Update a task
  kanban delete <task-id>   Delete a task
  kanban move <task-id> <col-id>  Move task to column
  kanban list [col-id]      List tasks
  kanban columns            List columns
  kanban help               Show help

Example:
  bun run cli add "Fix login bug"
`);