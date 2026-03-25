import OpenAI from "openai";

export async function openaiChat(apiKey: string, baseURL: string, prompt: string) {
  const openai = new OpenAI({
    apiKey: apiKey,
    baseURL: baseURL
  });
  const response = await openai.responses.create({
    model: "qwen3.5-plus",
    input: prompt
  });
  return response.output_text;
}

