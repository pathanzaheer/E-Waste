import { GoogleGenAI, Type } from "@google/genai";
import { DeviceType } from "../types";

// Initialize the Google GenAI client using the API key from the environment.
// As per guidelines, we assume process.env.API_KEY is available.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface AIAnalysisResult {
  isValid: boolean;
  validationMessage: string;
  type: DeviceType;
  model: string;
  ageYears: number;
  condition: 'Like New' | 'Good' | 'Fair' | 'Poor' | 'Broken';
  powerStatus: boolean;
  batteryStatus: 'Normal' | 'Swollen' | 'Missing' | 'Unknown';
  detailedAnalysis: string; // "Visible Issues"
  confidence: 'High' | 'Medium' | 'Low';
}

// Exported utility for use in CitizenView
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const base64Data = result.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = error => reject(error);
  });
};

export const analyzeEwasteImages = async (frontFile: File, backFile: File): Promise<AIAnalysisResult> => {
  const frontBase64 = await fileToBase64(frontFile);
  const backBase64 = await fileToBase64(backFile);

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: frontFile.type || 'image/jpeg',
              data: frontBase64
            }
          },
          {
            inlineData: {
              mimeType: backFile.type || 'image/jpeg',
              data: backBase64
            }
          },
          {
            text: `You are an AI system responsible for assessing the physical condition of a mobile phone using two images uploaded by a citizen.

Step 1: Image Validation (MANDATORY)
First, clearly analyze the images and identify:
- Whether one image shows the front view
- Whether one image shows the back view

Validation Rules:
- If both images are front views, isValid=false, validationMessage="Both uploaded images appear to be front views. Please upload one front view and one back view of the phone."
- If both images are back views, isValid=false, validationMessage="Both uploaded images appear to be back views. Please upload one front view and one back view of the phone."
- If one image is missing or unclear, isValid=false, validationMessage="The uploaded images are unclear. Please upload clear front and back views of the phone."
- If valid (one front, one back), isValid=true, validationMessage="Valid front and back views detected."

Step 2: Physical Condition Analysis (Only if isValid is true)
Analyze external physical condition only.
Check for:
- Screen cracks, scratches, or display damage
- Body dents, bends, or cracks
- Camera lens damage
- Missing or broken external parts
- Visible corrosion or heavy wear

Do not assume internal functionality.

Step 3: Final Classification
Map findings to 'condition':
- 'Good Condition' (Minor/no visible damage) -> Map to 'Good' or 'Like New'
- 'Damaged Condition' (Major physical damage) -> Map to 'Fair', 'Poor', or 'Broken'
- 'detailedAnalysis' must contain a short bullet list of Visible Issues or "None".

If isValid is false, populate other fields with generic placeholders (e.g., condition='Broken', type='Smartphone').`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isValid: {
              type: Type.BOOLEAN,
              description: "True if one clear front view and one clear back view are detected."
            },
            validationMessage: {
              type: Type.STRING,
              description: "Validation result message."
            },
            type: {
              type: Type.STRING,
              enum: Object.values(DeviceType),
              description: "Device category."
            },
            model: {
              type: Type.STRING,
              description: "Estimated brand and model."
            },
            ageYears: {
              type: Type.INTEGER,
              description: "Estimated age."
            },
            condition: {
              type: Type.STRING,
              enum: ['Like New', 'Good', 'Fair', 'Poor', 'Broken'],
              description: "Physical condition."
            },
            powerStatus: {
              type: Type.BOOLEAN,
              description: "Does it look functional?"
            },
            batteryStatus: {
              type: Type.STRING,
              enum: ['Normal', 'Swollen', 'Missing', 'Unknown'],
              description: "Battery visual status."
            },
            detailedAnalysis: {
              type: Type.STRING,
              description: "Short bullet list of visible issues."
            },
            confidence: {
              type: Type.STRING,
              enum: ['High', 'Medium', 'Low'],
              description: "Confidence level of the assessment."
            }
          },
          required: ["isValid", "validationMessage", "type", "model", "ageYears", "condition", "powerStatus", "batteryStatus", "detailedAnalysis", "confidence"]
        }
      }
    });

    if (response.text) {
      let jsonText = response.text.trim();
      if (jsonText.startsWith("```json")) {
          jsonText = jsonText.replace(/^```json\s*/, "").replace(/\s*```$/, "");
      } else if (jsonText.startsWith("```")) {
          jsonText = jsonText.replace(/^```\s*/, "").replace(/\s*```$/, "");
      }
      
      return JSON.parse(jsonText) as AIAnalysisResult;
    }
  } catch (error) {
    console.error("AI Service Error:", error);
    throw new Error("AI Analysis unavailable. Please try again later.");
  }
  
  throw new Error("Failed to analyze images.");
};