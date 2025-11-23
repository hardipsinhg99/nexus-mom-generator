import { GoogleGenAI, Type, Schema } from "@google/genai";
import { MeetingMinutes } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const momSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "A suitable title for the meeting." },
    date: { type: Type.STRING, description: "Date of the meeting (YYYY-MM-DD) or 'Unknown'." },
    duration: { type: Type.STRING, description: "Estimated duration or 'Unknown'." },
    attendees: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of people present."
    },
    summary: { type: Type.STRING, description: "A comprehensive executive summary of the discussion." },
    keyDecisions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of agreed-upon decisions."
    },
    actionItems: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          task: { type: Type.STRING },
          owner: { type: Type.STRING },
          dueDate: { type: Type.STRING },
          priority: { type: Type.STRING, enum: ["High", "Medium", "Low"] }
        },
        required: ["task", "owner", "dueDate", "priority"]
      },
      description: "List of tasks assigned to individuals."
    },
    nextSteps: { type: Type.STRING, description: "General next steps for the group." },
    mood: { type: Type.STRING, enum: ["Positive", "Neutral", "Tense", "Productive"], description: "The general atmosphere of the meeting." }
  },
  required: ["title", "summary", "keyDecisions", "actionItems", "mood"]
};

export const generateMinutes = async (
  content: string | { data: string; mimeType: string },
  meetingType: string,
  templateInstruction: string
): Promise<MeetingMinutes> => {
  const modelId = "gemini-2.5-flash"; // Efficient for text and audio analysis

  const baseSystemPrompt = `
    You are an expert Executive Assistant and Project Manager.
    Your task is to generate professional Minutes of Meeting (MoM) based on the provided input.
    
    Context:
    - Meeting Type: ${meetingType}

    Template Instructions (Follow strictly):
    ${templateInstruction}

    General Constraints:
    1. Analyze the input (transcript or audio) thoroughly.
    2. Extract the key components defined in the output schema.
    3. Infer the mood based on the tone of speakers.
    4. If dates for action items are not mentioned, use "TBD".
    5. Be precise and professional.
  `;

  let userContent: any;

  if (typeof content === 'string') {
    userContent = [{ text: content }];
  } else {
    // Audio content
    userContent = [
      {
        inlineData: {
          data: content.data,
          mimeType: content.mimeType
        }
      },
      { text: "Please generate the Minutes of Meeting from this audio recording." }
    ];
  }

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        role: 'user',
        parts: userContent
      },
      config: {
        systemInstruction: baseSystemPrompt,
        responseMimeType: "application/json",
        responseSchema: momSchema,
        temperature: 0.2, // Low temperature for factual accuracy
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as MeetingMinutes;
    } else {
      throw new Error("Empty response from Gemini");
    }
  } catch (error) {
    console.error("Gemini Generation Error:", error);
    throw error;
  }
};