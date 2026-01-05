
export interface Opinion {
  id: string;
  groupId: string;
  content: string;
  imageUrl?: string;
  timestamp: number;
}

export interface Group {
  id: string;
  name: string;
}

export interface SummaryCategory {
  title: string;
  description: string;
  opinions: string[];
}

export interface SessionSummary {
  overview: string;
  categories: SummaryCategory[];
  keyTakeaways: string[];
}

export interface SessionState {
  id: string;
  topic: string;
  groups: Group[];
  opinions: Opinion[];
  summary?: SessionSummary;
  isAnalyzing: boolean;
}
