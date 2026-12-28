import { collection, doc, getDocs, orderBy, query, Timestamp, where, writeBatch } from 'firebase/firestore';
import { db } from '@/config/firebase';
import type { ConversationMode } from './designAssistant';

export interface ChatMessage {
  id: string;
  designId: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  topicId?: string;
  mode?: ConversationMode;
  memory?: string;
}

function messagesForDesign(userId: string, designId: string) {
  return query(
    collection(db, 'chats'),
    where('userId', '==', userId),
    where('designId', '==', designId),
    orderBy('timestamp', 'asc'),
  );
}

export const chatService = {
  async saveTurn({ userId, designId, topicId, mode, message, reply, memory }: {
    userId: string;
    designId: string;
    topicId?: string;
    mode: ConversationMode;
    message: string;
    reply: string;
    memory?: string;
  }): Promise<ChatMessage[]> {
    const batch = writeBatch(db);
    const timestamp = Date.now();
    const turns = (['user', 'assistant'] as const).map((role, index) => {
      const ref = doc(collection(db, 'chats'));
      const turn: ChatMessage = {
        id: ref.id,
        userId,
        designId,
        role,
        content: role === 'user' ? message : reply,
        timestamp: timestamp + index,
        mode,
        ...(topicId ? { topicId } : {}),
        ...(role === 'assistant' && memory ? { memory } : {}),
      };
      batch.set(ref, { ...turn, createdAt: Timestamp.fromMillis(turn.timestamp) });
      return turn;
    });
    await batch.commit();
    return turns;
  },

  async getMessagesForDesign(userId: string, designId: string): Promise<ChatMessage[]> {
    const snapshot = await getDocs(messagesForDesign(userId, designId));
    return snapshot.docs.map((entry) => {
      const data = entry.data();
      return {
        id: entry.id, userId, designId, role: data.role, content: data.content, timestamp: data.timestamp,
        topicId: data.topicId, mode: data.mode, memory: data.memory,
      };
    });
  },

  async deleteMessagesForDesign(userId: string, designId: string): Promise<void> {
    const snapshot = await getDocs(messagesForDesign(userId, designId));
    for (let index = 0; index < snapshot.docs.length; index += 450) {
      const batch = writeBatch(db);
      snapshot.docs.slice(index, index + 450).forEach((entry) => batch.delete(entry.ref));
      await batch.commit();
    }
  },
};
