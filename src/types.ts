export interface AttachmentFile {
  id: string;
  name: string;
  size: string;
  type: 'image' | 'document' | 'code';
  previewUrl?: string;
  base64Data?: string;
  mimeType?: string;
}

export type ActiveTool = 'none' | 'web-search' | 'website-analysis' | 'create-image' | 'sketch' | 'thinking';

export interface GroundingSource {
  title: string;
  url: string;
  domain?: string;
  snippet?: string;
}

export interface WebsiteAnalysisResult {
  success: boolean;
  url: string;
  domain: string;
  statusCode?: number;
  title: string;
  description: string;
  siteName?: string;
  ogImage?: string;
  headings?: Array<{ level: string; text: string }>;
  sampleLinks?: Array<{ text: string; href: string }>;
  wordCount?: number;
  techStack?: string[];
  extractedText?: string;
  aiSummary?: string;
  architectureReview?: string;
  uxEvaluation?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  timestamp: string;
  attachments?: AttachmentFile[];
  toolUsed?: ActiveTool;
  isStreaming?: boolean;
  isThinkingStreaming?: boolean;
  groundingSources?: GroundingSource[];
  generatedImage?: string;
  thoughtProcess?: string;
  websiteAnalysis?: WebsiteAnalysisResult;
  searchQuery?: string;
  protocol?: 'r/md.e:t' | 'r/md.e:c' | 'r/md.e:ui' | 'r/md.e:m';
  responseId?: string;
}

export interface ModelOption {
  id: string;
  name: string;
  badge?: string;
  description: string;
  iconName: string;
  isPlusOnly?: boolean;
}

export interface RecentChat {
  id: string;
  title: string;
  dateGroup: 'Today' | 'Yesterday' | 'Previous 7 Days';
}
