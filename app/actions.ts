'use server';

import { db } from '@/lib/db';
// Use our local wrapper instead of direct Clerk import
import { auth } from '@/lib/auth';

export interface Task {
  id: number;
  subject: string;
  project: string;
  assignee: string | null;
  priority: string;
  status: string;
  desc: string | null;
  createdAt: number;
  closedAt: number | null;
}

export interface Project {
  name: string;
  archived: boolean;
}

export interface Person {
  name: string;
  archived: boolean;
}

export async function fetchInitialData() {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const tasksRes = await db.execute({
    sql: "SELECT * FROM tasks WHERE user_id = ?",
    args: [userId]
  });

  const projectsRes = await db.execute({
    sql: "SELECT name, archived FROM projects WHERE user_id = ?",
    args: [userId]
  });

  const peopleRes = await db.execute({
    sql: "SELECT name, archived FROM people WHERE user_id = ?",
    args: [userId]
  });

  // Default projects if empty
  let projects = projectsRes.rows.map(r => ({ name: r.name as string, archived: Boolean(r.archived) }));
  if (projects.length === 0) {
    projects = [
      { name: 'General', archived: false },
      { name: 'Frontend', archived: false },
      { name: 'Backend', archived: false }
    ];
    // Seed them
    for (const p of projects) {
      await db.execute({
        sql: "INSERT OR IGNORE INTO projects (user_id, name, archived) VALUES (?, ?, 0)",
        args: [userId, p.name]
      });
    }
  }

  // Default people if empty
  let people = peopleRes.rows.map(r => ({ name: r.name as string, archived: Boolean(r.archived) }));
  if (people.length === 0) {
    people = [
      { name: 'Me', archived: false },
      { name: 'Design Team', archived: false }
    ];
    for (const p of people) {
      await db.execute({
        sql: "INSERT OR IGNORE INTO people (user_id, name, archived) VALUES (?, ?, 0)",
        args: [userId, p.name]
      });
    }
  }

  const tasks: Task[] = tasksRes.rows.map(row => ({
    id: Number(row.id),
    subject: String(row.subject),
    project: String(row.project),
    assignee: row.assignee ? String(row.assignee) : null,
    priority: String(row.priority),
    status: String(row.status),
    desc: row.description ? String(row.description) : null,
    createdAt: Number(row.created_at),
    closedAt: row.closed_at ? Number(row.closed_at) : null
  }));

  return { tasks, projects, people };
}

export async function saveTaskAction(task: Task) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  await db.execute({
    sql: `
      INSERT INTO tasks (id, user_id, subject, project, assignee, priority, status, description, created_at, closed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        subject=excluded.subject,
        project=excluded.project,
        assignee=excluded.assignee,
        priority=excluded.priority,
        status=excluded.status,
        description=excluded.description,
        closed_at=excluded.closed_at
    `,
    args: [
      task.id, userId, task.subject, task.project, task.assignee, 
      task.priority, task.status, task.desc, task.createdAt, task.closedAt
    ]
  });
}

export async function saveProjectAction(name: string, archived: boolean, oldName?: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  if (oldName && oldName !== name) {
    // Rename
    await db.execute({
      sql: "UPDATE projects SET name = ? WHERE user_id = ? AND name = ?",
      args: [name, userId, oldName]
    });
    // Update linked tasks
    await db.execute({
      sql: "UPDATE tasks SET project = ? WHERE user_id = ? AND project = ?",
      args: [name, userId, oldName]
    });
  } else {
    // Insert or Update Archive status
    const exists = await db.execute({
      sql: "SELECT 1 FROM projects WHERE user_id = ? AND name = ?",
      args: [userId, name]
    });

    if (exists.rows.length > 0) {
      await db.execute({
        sql: "UPDATE projects SET archived = ? WHERE user_id = ? AND name = ?",
        args: [archived ? 1 : 0, userId, name]
      });
    } else {
      await db.execute({
        sql: "INSERT INTO projects (user_id, name, archived) VALUES (?, ?, ?)",
        args: [userId, name, archived ? 1 : 0]
      });
    }
  }
}

export async function savePersonAction(name: string, archived: boolean, oldName?: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  if (oldName && oldName !== name) {
    await db.execute({
      sql: "UPDATE people SET name = ? WHERE user_id = ? AND name = ?",
      args: [name, userId, oldName]
    });
    await db.execute({
      sql: "UPDATE tasks SET assignee = ? WHERE user_id = ? AND assignee = ?",
      args: [name, userId, oldName]
    });
  } else {
    const exists = await db.execute({
      sql: "SELECT 1 FROM people WHERE user_id = ? AND name = ?",
      args: [userId, name]
    });

    if (exists.rows.length > 0) {
      await db.execute({
        sql: "UPDATE people SET archived = ? WHERE user_id = ? AND name = ?",
        args: [archived ? 1 : 0, userId, name]
      });
    } else {
      await db.execute({
        sql: "INSERT INTO people (user_id, name, archived) VALUES (?, ?, ?)",
        args: [userId, name, archived ? 1 : 0]
      });
    }
  }
}
