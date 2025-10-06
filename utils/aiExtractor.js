// utils/aiExtractor.js
import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = process.env.OPENAI_MODEL || "gpt-3.5-turbo";

/**
 * Finds the first {...} JSON substring in text and parses it.
 * Useful when model adds text around the JSON.
 */
function safeParseJSON(maybeJson) {
  try {
    // try direct parse
    return JSON.parse(maybeJson);
  } catch (e) {
    // fallback: find first { ... } block
    const match = maybeJson.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("No JSON found in model output");
    return JSON.parse(match[0]);
  }
}

/**
 * Ask OpenAI to parse resume text and return structured JSON.
 * Returns an object with expected fields or throws on failure.
 */
export async function extractResumeWithAI(text) {
  // Trim very large text (you may want chunking in prod)
  const CHARS_LIMIT = 100000; // adjust if necessary
  if (text.length > CHARS_LIMIT) text = text.slice(0, CHARS_LIMIT);

  const systemPrompt = `
You are a precise resume parser. Given raw resume text, you MUST return a SINGLE JSON object (no surrounding explanation).
Return only valid JSON. Do NOT wrap JSON in markdown.
Fields required (use null if not available):
{
  "name": string|null,
  "email": string|null,
  "phone": string|null,
  "summary": string|null,
  "education": string|null,
  "experience": string|null,
  "skills": string|null,
  "certifications": string|null,
  "projects": string|null
}
Put multiple items in a single string separated by semicolons if needed.
Be concise and do not invent data not present in the text.
`;

  const userPrompt = `Resume text:\n\n${text}\n\nReturn the JSON only.`;

  // call the chat completion
  const response = await client.chat.completions.create({
    model: MODEL,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    temperature: 0,
    max_tokens: 1500
  });

  // adapt to SDK response shape: get text output
  const content = response.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty response from OpenAI");

  // parse JSON robustly
  return safeParseJSON(content);
}
