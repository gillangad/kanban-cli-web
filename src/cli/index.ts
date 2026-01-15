#!/usr/bin/env bun
import { initBoard, addTask, updateTask, deleteTask, moveTask, getBoard, getTasks, getColumns } from "../core/store.ts";
import type { Priority } from "../core/types.ts";

function showHelp() {
  console.log(`
Kanban CLI - Manage your kanban board from the command line

Commands:
  kanban init                 Initialize a new kanban board
  kanban add <title>          Add a new task to 'To Do' column
  kanban update <task-id>     Update a task (interactive)
  kanban delete <task-id>     Delete a task
  kanban move <task-id> <col-id>  Move task to different column
  kanban list [col-id]        List all tasks or tasks in a column
  kanban columns              List all columns
  kanban web [port]           Start web server (default port: 3000)
  kanban help                 Show this help message

Examples:
  kanban add "Fix login bug"
  kanban update task_123
  kanban move task_123 col_done
  kanban list col_todo
  kanban web
  `);
}

async function commandInit() {
  try {
    await initBoard();
    console.log("✓ Kanban board initialized at data/kanban.json");
  } catch (error) {
    console.error("✗ Failed to initialize:", (error as Error).message);
    process.exit(1);
  }
}

async function commandAdd(title: string) {
  try {
    const task = await addTask("col_todo", title);
    console.log(`✓ Task added: ${task.id}`);
    console.log(`  Title: ${task.title}`);
    console.log(`  Column: To Do`);
  } catch (error) {
    console.error("✗ Failed to add task:", (error as Error).message);
    process.exit(1);
  }
}

async function commandUpdate(taskId: string) {
  try {
    const board = await getBoard();
    const task = board.tasks.find(t => t.id === taskId);
    
    if (!task) {
      console.error(`✗ Task '${taskId}' not found`);
      process.exit(1);
    }

    console.log(`\nUpdating task: ${task.title}\n`);
    console.log("Press Enter to keep current value.\n");

    const newTitle = prompt(`Title [${task.title}]: `) || task.title;
    const newDescription = prompt(`Description [${task.description}]: `) || task.description;
    const newPriority = prompt(`Priority [${task.priority}] (high/medium/low): `) as Priority || task.priority;
    const dueDatePrompt = prompt(`Due date [${task.dueDate || "none"}] (YYYY-MM-DD): `);
    const newDueDate = dueDatePrompt || null;

    const updatedTask = await updateTask(taskId, {
      title: newTitle,
      description: newDescription,
      priority: newPriority,
      dueDate: newDueDate
    });

    console.log(`\n✓ Task updated: ${updatedTask.id}`);
  } catch (error) {
    console.error("✗ Failed to update task:", (error as Error).message);
    process.exit(1);
  }
}

async function commandDelete(taskId: string) {
  try {
    await deleteTask(taskId);
    console.log(`✓ Task deleted: ${taskId}`);
  } catch (error) {
    console.error("✗ Failed to delete task:", (error as Error).message);
    process.exit(1);
  }
}

async function commandMove(taskId: string, columnId: string) {
  try {
    const task = await moveTask(taskId, columnId);
    const board = await getBoard();
    const column = board.columns.find(c => c.id === columnId);
    console.log(`✓ Task moved: ${task.id}`);
    console.log(`  To column: ${column?.name}`);
  } catch (error) {
    console.error("✗ Failed to move task:", (error as Error).message);
    process.exit(1);
  }
}

async function commandList(columnId?: string) {
  try {
    const tasks = await getTasks(columnId);
    
    if (tasks.length === 0) {
      console.log("No tasks found.");
      return;
    }

    const board = await getBoard();
    
    if (columnId) {
      const column = board.columns.find(c => c.id === columnId);
      console.log(`\nTasks in '${column?.name || columnId}':\n`);
    } else {
      console.log("\nAll tasks:\n");
    }

    tasks.forEach(task => {
      const column = board.columns.find(c => c.id === task.columnId);
      console.log(`  ${task.id}`);
      console.log(`    Title: ${task.title}`);
      console.log(`    Column: ${column?.name}`);
      console.log(`    Priority: ${task.priority}`);
      if (task.dueDate) console.log(`    Due: ${task.dueDate}`);
      console.log("");
    });
  } catch (error) {
    console.error("✗ Failed to list tasks:", (error as Error).message);
    process.exit(1);
  }
}

async function commandColumns() {
  try {
    const columns = await getColumns();
    console.log("\nColumns:\n");
    columns.forEach(col => {
      console.log(`  ${col.id}: ${col.name}`);
    });
    console.log("");
  } catch (error) {
    console.error("✗ Failed to list columns:", (error as Error).message);
    process.exit(1);
  }
}

async function commandWeb(port: string = "3000") {
  try {
    const serverModule = await import("../web/server.ts");
    await serverModule.startServer(parseInt(port));
  } catch (error) {
    console.error("✗ Failed to start web server:", (error as Error).message);
    process.exit(1);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === "help") {
    showHelp();
    return;
  }

  switch (command) {
    case "init":
      await commandInit();
      break;
    case "add":
      if (!args[1]) {
        console.error("✗ Error: Please provide a task title");
        process.exit(1);
      }
      await commandAdd(args[1]);
      break;
    case "update":
      if (!args[1]) {
        console.error("✗ Error: Please provide a task ID");
        process.exit(1);
      }
      await commandUpdate(args[1]);
      break;
    case "delete":
      if (!args[1]) {
        console.error("✗ Error: Please provide a task ID");
        process.exit(1);
      }
      await commandDelete(args[1]);
      break;
    case "move":
      if (!args[1] || !args[2]) {
        console.error("✗ Error: Please provide task ID and column ID");
        process.exit(1);
      }
      await commandMove(args[1], args[2]);
      break;
    case "list":
      await commandList(args[1]);
      break;
    case "columns":
      await commandColumns();
      break;
    case "web":
      await commandWeb(args[1]);
      break;
    default:
      console.error(`✗ Unknown command: ${command}`);
      showHelp();
      process.exit(1);
  }
}

main();
