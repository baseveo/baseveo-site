/** A local illustration of SELECT visibility, never an authorization check. */
export const users = ['Alice', 'Sam'] as const;
export const tasks = [
  { id: 'homepage', owner: 'Alice' },
  { id: 'schema', owner: 'Sam' },
  { id: 'docs', owner: 'Alice' },
  { id: 'signIn', owner: 'Sam' },
] as const;

export function visibleTasks(user: string, ownerOnly: boolean) {
  return tasks.filter((task) => !ownerOnly || task.owner === user);
}
