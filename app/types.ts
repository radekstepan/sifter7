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
