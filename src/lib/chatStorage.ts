import {
  collection,
  doc,
  getDocs,
  query,
  where,
  limit,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  getDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { ChatMessage } from '../types';
import { FullChatHistory } from '../data/chatHistories';

export function makeSafeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

export function sanitizeId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').slice(0, 120);
  return cleaned.length > 0 ? cleaned : makeSafeId(fallbackPrefix);
}

function clampString(val: string | undefined, maxLen: number): string {
  if (!val || typeof val !== 'string') return '';
  return val.slice(0, maxLen);
}

export async function loadUserConversations(
  uid: string
): Promise<Record<string, FullChatHistory>> {
  const path = `users/${uid}/conversations`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snapshot = await getDocs(q);
    const items: Array<{ updatedMs: number; entry: FullChatHistory }> = [];

    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const updatedMs =
        data.updatedAt && typeof data.updatedAt.toMillis === 'function'
          ? data.updatedAt.toMillis()
          : 0;
      const allowedCategories: Array<FullChatHistory['category']> = [
        'Today',
        'Pinned',
        'Yesterday',
        'Previous 7 Days',
      ];
      const safeCategory: FullChatHistory['category'] = allowedCategories.includes(
        data.category as FullChatHistory['category']
      )
        ? (data.category as FullChatHistory['category'])
        : 'Today';
      const entry: FullChatHistory = {
        id: data.id || docSnap.id,
        title: typeof data.title === 'string' && data.title.trim() ? data.title : 'Conversation',
        category: safeCategory,
        timestamp: 'Synced',
        pinned: Boolean(data.pinned),
        messages: [],
      };
      items.push({ updatedMs, entry });
    });

    items.sort((a, b) => b.updatedMs - a.updatedMs);

    const record: Record<string, FullChatHistory> = {};
    for (const item of items) {
      let key = item.entry.title;
      if (record[key]) {
        key = `${item.entry.title} (${item.entry.id.slice(-4)})`;
      }
      record[key] = { ...item.entry, title: key };
    }
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadConversationMessages(
  uid: string,
  conversationId: string
): Promise<ChatMessage[]> {
  const safeConvId = sanitizeId(conversationId, 'chat');
  const path = `users/${uid}/conversations/${safeConvId}/messages`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(200)
    );
    const snapshot = await getDocs(q);
    const rows: Array<{ orderIndex: number; msg: ChatMessage }> = [];

    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const msg: ChatMessage = {
        id: data.id || docSnap.id,
        sender: data.sender === 'user' ? 'user' : 'assistant',
        content: typeof data.content === 'string' ? data.content : '',
        timestamp: typeof data.timestamp === 'string' ? data.timestamp : '',
        ...(typeof data.toolUsed === 'string' && data.toolUsed ? { toolUsed: data.toolUsed as any } : {}),
        ...(typeof data.thoughtProcess === 'string' && data.thoughtProcess
          ? { thoughtProcess: data.thoughtProcess }
          : {}),
      };
      rows.push({
        orderIndex: typeof data.orderIndex === 'number' ? data.orderIndex : 0,
        msg,
      });
    });

    rows.sort((a, b) => a.orderIndex - b.orderIndex);
    return rows.map((r) => r.msg);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function persistConversation(
  uid: string,
  conversationId: string,
  title: string,
  pinned: boolean,
  messages: ChatMessage[]
): Promise<void> {
  const safeConvId = sanitizeId(conversationId, 'chat');
  const convPath = `users/${uid}/conversations/${safeConvId}`;
  const convRef = doc(db, 'users', uid, 'conversations', safeConvId);
  const safeTitle = clampString(title.trim() || 'New conversation', 120);
  const safeMessages = messages.slice(0, 500);

  try {
    const existingSnap = await getDoc(convRef);
    if (!existingSnap.exists()) {
      await setDoc(convRef, {
        id: safeConvId,
        ownerId: uid,
        title: safeTitle,
        category: 'Today',
        pinned,
        messageCount: safeMessages.length,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(convRef, {
        title: safeTitle,
        category: 'Today',
        pinned,
        messageCount: safeMessages.length,
        updatedAt: serverTimestamp(),
      });
    }

    // Write only the most recent 2 turns (or all if brand new) in a batch for quota efficiency
    const startIdx = existingSnap.exists() ? Math.max(0, safeMessages.length - 2) : 0;
    const toWrite = safeMessages.slice(startIdx);
    if (toWrite.length === 0) return;

    const existingFlags = await Promise.all(
      toWrite.map((msg) => {
        const safeMsgId = sanitizeId(msg.id, 'msg');
        const msgRef = doc(db, 'users', uid, 'conversations', safeConvId, 'messages', safeMsgId);
        return existingSnap.exists() ? getDoc(msgRef).then((s) => s.exists()).catch(() => false) : Promise.resolve(false);
      })
    );

    const batch = writeBatch(db);
    toWrite.forEach((msg, offset) => {
      const orderIndex = startIdx + offset;
      const safeMsgId = sanitizeId(msg.id, 'msg');
      const msgRef = doc(db, 'users', uid, 'conversations', safeConvId, 'messages', safeMsgId);
      const alreadyExists = existingFlags[offset];

      if (alreadyExists) {
        const updatePayload: Record<string, any> = {
          content: clampString(msg.content, 30000),
          timestamp: clampString(msg.timestamp, 32),
        };
        if (msg.toolUsed) {
          updatePayload.toolUsed = clampString(String(msg.toolUsed), 40);
        }
        if (msg.thoughtProcess) {
          updatePayload.thoughtProcess = clampString(msg.thoughtProcess, 2000);
        }
        batch.update(msgRef, updatePayload);
      } else {
        const payload: Record<string, any> = {
          id: safeMsgId,
          ownerId: uid,
          conversationId: safeConvId,
          sender: msg.sender === 'user' ? 'user' : 'assistant',
          content: clampString(msg.content, 30000),
          timestamp: clampString(msg.timestamp, 32),
          orderIndex,
          createdAt: serverTimestamp(),
        };
        if (msg.toolUsed) {
          payload.toolUsed = clampString(String(msg.toolUsed), 40);
        }
        if (msg.thoughtProcess) {
          payload.thoughtProcess = clampString(msg.thoughtProcess, 2000);
        }
        batch.set(msgRef, payload);
      }
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, convPath);
  }
}

export async function renameUserConversation(
  uid: string,
  conversationId: string,
  newTitle: string
): Promise<void> {
  const safeConvId = sanitizeId(conversationId, 'chat');
  const convPath = `users/${uid}/conversations/${safeConvId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'conversations', safeConvId), {
      title: clampString(newTitle.trim() || 'Conversation', 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, convPath);
  }
}

export async function togglePinUserConversation(
  uid: string,
  conversationId: string,
  pinned: boolean
): Promise<void> {
  const safeConvId = sanitizeId(conversationId, 'chat');
  const convPath = `users/${uid}/conversations/${safeConvId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'conversations', safeConvId), {
      pinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, convPath);
  }
}

export async function deleteUserConversation(
  uid: string,
  conversationId: string
): Promise<void> {
  const safeConvId = sanitizeId(conversationId, 'chat');
  const convPath = `users/${uid}/conversations/${safeConvId}`;
  try {
    const msgsSnap = await getDocs(
      query(
        collection(db, 'users', uid, 'conversations', safeConvId, 'messages'),
        where('ownerId', '==', uid),
        limit(200)
      )
    );
    const batch = writeBatch(db);
    msgsSnap.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'users', uid, 'conversations', safeConvId));
    await batch.commit();
  } catch (error) {
    // Fallback to direct doc delete if messages empty
    try {
      await deleteDoc(doc(db, 'users', uid, 'conversations', safeConvId));
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.DELETE, convPath);
    }
  }
}
