export type Priority = "high" | "medium" | "low";

export interface Column {
  id: string;
  name: string;
  order: number;
}

export interface Task {
  id: string;
  columnId: string;
  title: string;
  description: string;
  priority: Priority;
  dueDate: string | null;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface KanbanBoard {
  columns: Column[];
  tasks: Task[];
}
