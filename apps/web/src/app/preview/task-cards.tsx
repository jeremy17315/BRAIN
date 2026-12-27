'use client';

import type { Task } from '@brain/shared';
import { TaskCard } from '@/components/productivity/task-card';

export function TaskCards({ tasks }: { tasks: Task[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tasks.map((task) => (
        <TaskCard key={task.id} task={task} />
      ))}
    </div>
  );
}
