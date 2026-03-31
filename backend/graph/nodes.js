import { llm } from "../services/llm.js";
import { searchTool } from "../services/search.js";


export async function planner(state) {
  const prompt = `
  Break the following query into 2-3 sub-questions.

  Return ONLY JSON in this format:
  {
    "questions": ["q1", "q2", "q3"]
  }

  Query: ${state.query}
  `;

  const res = await llm.invoke(prompt);

  let subQuestions = [];

  try {
    const parsed = JSON.parse(res.content);
    subQuestions = parsed.questions;
  } catch (err) {
    console.log("Planner parsing failed:", res.content);
    subQuestions = [state.query]; // fallback
  }

  return {
    subQuestions,
    currentStep: 0,
  };
}



export function shouldContinue(state) {
  if (state.currentStep < state.subQuestions.length) {
    return "executor";
  }
  return "summarizer";
}


export async function summarizer(state) {
  const combined = state.answers.join("\n");

  const prompt = `
  Combine the following answers into a well-structured final response.

  Make it:
  - Clear
  - Concise
  - Well formatted

  ${combined}
  `;

  const res = await llm.invoke(prompt);

  return {
    finalAnswer: res.content,
  };
}

export async function executor(state) {
  const question = state.subQuestions[state.currentStep];

  // 🔍 Call custom search
  const searchResults = await searchTool(question);

  const prompt = `
  Answer the question using the context below:

  Question: ${question}

  Context:
  ${JSON.stringify(searchResults)}

  Answer clearly.
  `;

  const res = await llm.invoke(prompt);

  return {
    answers: [...state.answers, res.content],
    currentStep: state.currentStep + 1,
  };
}