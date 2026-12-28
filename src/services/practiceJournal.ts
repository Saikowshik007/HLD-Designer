export const rubric = ['Requirements', 'Architecture and data flow', 'Scaling', 'Failure handling', 'Trade-offs'] as const;

export interface PracticeAttempt {
  id: string;
  questionId: string;
  completedAt: number;
  durationSeconds: number;
  diagram: Blob;
  notes: string;
  nextDrill: string;
  scores: Partial<Record<(typeof rubric)[number], number>>;
}

const storeName = 'attempts';

async function openJournal(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('hld-designer-practice', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadAttempts(): Promise<PracticeAttempt[]> {
  const db = await openJournal();
  try {
    const attempts = await new Promise<PracticeAttempt[]>((resolve, reject) => {
      const request = db.transaction(storeName).objectStore(storeName).getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return attempts.sort((a, b) => b.completedAt - a.completedAt);
  } finally {
    db.close();
  }
}

export async function saveAttempt(attempt: PracticeAttempt): Promise<void> {
  const db = await openJournal();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
      transaction.objectStore(storeName).add(attempt);
    });
  } finally {
    db.close();
  }
}
