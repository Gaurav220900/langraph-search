import { ChatOpenAI } from "@langchain/openai";

export const llm = new ChatOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  model: "gpt-4o-mini", // ✅ IMPORTANT
  temperature: 0.7,
  streaming: true,
});