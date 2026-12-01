export interface BrainDumpPriorityCandidate {
  name: string;
  subtasks: string[];
}

const BULLET_PREFIX = "•";
const SUBTASK_PREFIX = "→";

export function parseBrainDumpPriorityCandidates(
  brainDump: string
): BrainDumpPriorityCandidate[] {
  const seenPriorities = new Set<string>();
  const results: BrainDumpPriorityCandidate[] = [];
  let current: BrainDumpPriorityCandidate | null = null;

  for (const line of brainDump.split(/\r?\n/)) {
    const trimmedStart = line.trimStart();

    if (trimmedStart.startsWith(SUBTASK_PREFIX)) {
      const text = trimmedStart.slice(SUBTASK_PREFIX.length).trim();
      if (!text || !current) {
        continue;
      }

      const subtaskKey = text.toLowerCase();
      if (current.subtasks.some((subtask) => subtask.toLowerCase() === subtaskKey)) {
        continue;
      }

      current.subtasks.push(text);
      continue;
    }

    if (!trimmedStart.startsWith(BULLET_PREFIX)) {
      continue;
    }

    const text = trimmedStart.slice(BULLET_PREFIX.length).trim();
    if (!text) {
      continue;
    }

    const priorityKey = text.toLowerCase();
    if (seenPriorities.has(priorityKey)) {
      current = null;
      continue;
    }

    seenPriorities.add(priorityKey);
    current = { name: text, subtasks: [] };
    results.push(current);
  }

  return results;
}
