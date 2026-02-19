
export interface Language {
  code: string;
  name: string;
  nativeName: string;
}

export interface QualitativeCode {
  lineNo: number;
  speaker: string;
  transcript: string;
  initialCode: string;
  theme: string;
  notes: string;
}

export interface InterviewResearchData {
  details: {
    interviewId: string;
    date: string;
    time: string;
    mode: string;
    interviewer: string;
    interviewee: string;
    role: string;
    organization: string;
    sector: string;
    languages: string;
    duration: string;
  };
  notes: {
    tone: string;
    emotions: string;
    context: string;
  };
  highlights: {
    mainPoints: string[];
    uniqueInsights: string[];
    strongQuotes: string[];
  };
  codingTable: QualitativeCode[];
  fullFormattedTranscript: string;
}

export interface TranscriptionRecord {
  id: string;
  timestamp: number;
  language: string;
  originalText: string;
  translatedText?: string;
  audioBlobUrl?: string;
  researchData?: InterviewResearchData;
}

export enum TranscriptionMode {
  TRANSCRIBE = 'TRANSCRIBE',
  TRANSLATE = 'TRANSLATE'
}
