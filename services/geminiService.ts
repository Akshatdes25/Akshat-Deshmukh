
import { GoogleGenAI, Type } from "@google/genai";
import { TranscriptionMode } from "../types";

// Always use the process.env.API_KEY directly in the constructor
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function transcribeAudio(
  base64Audio: string,
  mimeType: string,
  languageName: string,
  mode: TranscriptionMode
) {
  const model = "gemini-3-flash-preview";
  
  const isAuto = languageName === 'Detect Automatically';
  
  const prompt = `You are an expert linguist and audio analyst. 
    
    TASKS:
    1. IDENTIFY: ${isAuto ? "Identify the primary Indian language spoken in the audio." : `Verify if the audio is in "${languageName}". If it is not, return the JSON: {"error": "language_mismatch"}.`}
    2. DIFFERENTIATE: Distinguish between different speakers in the audio.
    3. TRANSCRIBE: Transcribe the speech accurately in its native script, labeling each speaker (e.g., Speaker 1, Speaker 2).
    ${mode === TranscriptionMode.TRANSLATE ? "4. TRANSLATE: Provide a contextually accurate English translation, maintaining speaker labels." : ""}

    Return the output as a JSON object.
    Fields: 
    - 'original' (the transcription)
    - 'translation' (optional English translation)
    - 'detectedLanguage' (The name of the language identified, e.g. "Hindi")
    - 'error' (if verification fails or language cannot be identified)
    
    Format the transcription text with speaker labels clearly, e.g., "Speaker 1: [Text]\\nSpeaker 2: [Text]".`;

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: mimeType,
            data: base64Audio,
          },
        },
        { text: prompt },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          original: { 
            type: Type.STRING,
            description: "The verbatim transcription with speaker labels" 
          },
          translation: { 
            type: Type.STRING, 
            description: "The English translation with speaker labels" 
          },
          detectedLanguage: {
            type: Type.STRING,
            description: "The name of the identified language"
          },
          error: {
            type: Type.STRING,
            description: "Error message if language identification or verification fails"
          }
        }
      }
    }
  });

  const resultText = response.text;
  if (!resultText) throw new Error("Failed to get response from Gemini");
  
  const parsed = JSON.parse(resultText);
  if (parsed.error === "language_mismatch") {
    throw new Error(`Speech detected does not match the identified language (${languageName}). Please check your configuration.`);
  }
  
  if (parsed.error) {
    throw new Error(parsed.error);
  }
  
  return parsed;
}

export async function translateText(text: string, sourceLanguage: string) {
  const model = "gemini-3-flash-preview";
  
  const prompt = `You are a machine translation expert. 
    Translate the following text from ${sourceLanguage} to English. 
    The text contains dialogue with speaker labels like "Speaker 1: ...". 
    Maintain these labels exactly.
    
    Text:
    "${text}"`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          translation: { 
            type: Type.STRING,
            description: "The English translation" 
          }
        },
        required: ["translation"]
      }
    }
  });

  const resultText = response.text;
  if (!resultText) throw new Error("Translation failed");
  
  return JSON.parse(resultText);
}

export async function generateInterviewResearchFormat(transcript: string, language: string) {
  const model = "gemini-3-pro-preview";
  
  const prompt = `Analyze the following interview transcript (Language: ${language}) and generate a structured Research Summary and Qualitative Coding analysis.
  
  Transcript:
  """
  ${transcript}
  """
  
  Return a JSON object exactly matching this schema:
  {
    "details": {
      "interviewId": "Auto-generate unique ID",
      "date": "Extract or placeholder",
      "time": "Extract or placeholder",
      "mode": "Infer if possible (Phone/Zoom/etc) or placeholder",
      "interviewer": "Extract name or placeholder",
      "interviewee": "Extract name or placeholder",
      "role": "Extract role or placeholder",
      "organization": "Extract org or placeholder",
      "sector": "Identify sector (Govt / NGO / Business / Academia / Citizen / Other)",
      "languages": "Identify all languages used",
      "duration": "Estimate based on transcript length"
    },
    "notes": {
      "tone": "Describe tone of respondent",
      "emotions": "Note emotional cues",
      "context": "Contextual background"
    },
    "highlights": {
      "mainPoints": ["Array of strings"],
      "uniqueInsights": ["Array of strings"],
      "strongQuotes": ["Array of verbatim impactful quotes"]
    },
    "codingTable": [
      {
        "lineNo": 1,
        "speaker": "I or R",
        "transcript": "Brief verbatim snippet",
        "initialCode": "Short code label",
        "theme": "Thematic category",
        "notes": "Analytic note"
      }
    ],
    "fullFormattedTranscript": "The full transcript formatted strictly with 'Interviewer (I):' and 'Respondent (R):' labels. Use paragraphs for long responses."
  }
  
  Rules:
  - If a detail isn't clear, use "[Not Specified]" or "[TBD]".
  - For Qualitative Coding, pick the most significant exchanges (at least 5-10 entries).
  - Use 'Interviewer (I):' and 'Respondent (R):' labels for the fullFormattedTranscript.`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          details: {
            type: Type.OBJECT,
            properties: {
              interviewId: { type: Type.STRING },
              date: { type: Type.STRING },
              time: { type: Type.STRING },
              mode: { type: Type.STRING },
              interviewer: { type: Type.STRING },
              interviewee: { type: Type.STRING },
              role: { type: Type.STRING },
              organization: { type: Type.STRING },
              sector: { type: Type.STRING },
              languages: { type: Type.STRING },
              duration: { type: Type.STRING }
            },
            required: ["interviewId", "date", "time", "mode", "interviewer", "interviewee", "role", "organization", "sector", "languages", "duration"]
          },
          notes: {
            type: Type.OBJECT,
            properties: {
              tone: { type: Type.STRING },
              emotions: { type: Type.STRING },
              context: { type: Type.STRING }
            },
            required: ["tone", "emotions", "context"]
          },
          highlights: {
            type: Type.OBJECT,
            properties: {
              mainPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
              uniqueInsights: { type: Type.ARRAY, items: { type: Type.STRING } },
              strongQuotes: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["mainPoints", "uniqueInsights", "strongQuotes"]
          },
          codingTable: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                lineNo: { type: Type.NUMBER },
                speaker: { type: Type.STRING },
                transcript: { type: Type.STRING },
                initialCode: { type: Type.STRING },
                theme: { type: Type.STRING },
                notes: { type: Type.STRING }
              },
              required: ["lineNo", "speaker", "transcript", "initialCode", "theme", "notes"]
            }
          },
          fullFormattedTranscript: { type: Type.STRING }
        },
        required: ["details", "notes", "highlights", "codingTable", "fullFormattedTranscript"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("Analysis failed");
  return JSON.parse(text);
}
