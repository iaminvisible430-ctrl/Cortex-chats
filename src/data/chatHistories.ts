import { ChatMessage } from '../types';

export interface FullChatHistory {
  id: string;
  title: string;
  category?: 'Pinned' | 'Today' | 'Yesterday' | 'Previous 7 Days';
  timestamp: string;
  pinned?: boolean;
  messages: ChatMessage[];
}

export const INITIAL_CHAT_HISTORIES: Record<string, FullChatHistory> = {};

export const SAMPLE_STARTER_CONVERSATION: FullChatHistory = {
  id: 'starter-overview',
  title: 'Workspace overview',
  category: 'Today',
  timestamp: 'Just now',
  pinned: false,
  messages: [
    {
      id: 'welcome-1',
      sender: 'user',
      content: 'What can you help me with?',
      timestamp: '12:00 PM',
    },
    {
      id: 'welcome-2',
      sender: 'assistant',
      content: `Here is how I can help across your day:

* **Math & Derivations**: Step-by-step proofs, symbolic equations, calculus, and clear mathematical reasoning.
* **Web Search**: Real-time research with concise synthesis and linked sources.
* **Native Interactive UI**: Live calculators, dynamic growth charts, route maps, timelines, and custom preference builders directly inside chat.
* **Website Analysis**: Structural audits covering layout, readability, headings, and architecture.
* **Writing & Files**: Drafting documents, analyzing uploads, creating visuals, and sketching ideas.`,
      timestamp: '12:01 PM',
    },
  ],
};
