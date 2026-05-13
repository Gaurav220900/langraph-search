import { llm } from "../services/llm.js";
import { searchTool } from "../services/search.js";


export async function planner(state) {
  const query = state.query;

  // 🧠 Step 1: Agent decides strategy
  const strategyPrompt = `
  You are an intelligent research planner.
  
  Analyze the query and decide:
  1. Does this need external research? (yes/no)
  2. What are the key aspects to cover?

  Return JSON:
  {
    "needsSearch": boolean,
    "aspects": ["aspect1", "aspect2", "aspect3"]
  }

  Query: ${query}
  `;

  const strategyRes = await llm.invoke(strategyPrompt);

  let needsSearch = false;
  let aspects = [];

  try {
    const parsed = JSON.parse(strategyRes.content);
    needsSearch = parsed.needsSearch;
    aspects = parsed.aspects;
  } catch (e) {
    aspects = [query];
  }

  // 🔍 Step 2: (Agent decision) optional search
  let context = "";

  if (needsSearch) {
    const searchResults = await searchTool(query);
    context = JSON.stringify(searchResults);
  }

  // 🧠 Step 3: Generate better sub-questions
  const planningPrompt = `
  Create high-quality research questions.

  Query: ${query}

  Context (if available):
  ${context}

  Aspects to cover:
  ${JSON.stringify(aspects)}

  Return JSON:
  {
    "questions": ["q1", "q2", "q3"]
  }
  `;

  const planRes = await llm.invoke(planningPrompt);

  let subQuestions = [];

  try {
    const parsed = JSON.parse(planRes.content);
    subQuestions = parsed.questions;
  } catch (e) {
    subQuestions = aspects;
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
  return "evaluator";
}

export async function summarizer(state) {
  const prompt = `
  Combine answers into structured JSON:

  {
    "finalAnswer": "...",
    "keyPoints": ["..."],
    "confidence": number
  }

  ${state.answers.join("\n")}
  `;

  const res = await llm.invoke(prompt);

  let finalAnswer = "";
  let confidence = state.confidence;

  try {
    const parsed = JSON.parse(res.content);
    finalAnswer = parsed.finalAnswer;
    confidence = parsed.confidence;
  } catch (e) {
    finalAnswer = res.content;
  }

  return {
    finalAnswer,
    confidence,
  };
}

export async function executor(state) {
  const question = state.subQuestions[state.currentStep];

  let context = "";
  let answer = "";
  let steps = 0;

  while (steps < 3) {
    // 🧠 Thought
    const thoughtPrompt = `
    You are an AI researcher.

    Question: ${question}

    Current context:
    ${context}

    Decide next action:
    1. SEARCH
    2. ANSWER

    Return JSON:
    {
      "action": "SEARCH" or "ANSWER",
      "reason": "..."
    }
    `;

    const thoughtRes = await llm.invoke(thoughtPrompt);

    let action = "ANSWER";

    try {
      const parsed = JSON.parse(thoughtRes.content);
      action = parsed.action;
    } catch {}

    // 🔍 Action: SEARCH
    if (action === "SEARCH") {
      const searchResults = await searchTool(question);
      context += JSON.stringify(searchResults);
    }

    // 🧾 Action: ANSWER
    if (action === "ANSWER") {
      const answerRes = await llm.invoke(`
        Answer the question:

        ${question}

        Context:
        ${context}
      `);

      answer = answerRes.content;
      break;
    }

    steps++;
  }

  return {
    answers: [...state.answers, answer],
    currentStep: state.currentStep + 1,
  };
}


export async function evaluator(state) {
  const prompt = `
  Evaluate the quality of this answer.

  Answer:
  ${state.answers.join("\n")}

  Return JSON:
  {
    "confidence": number (0 to 1),
    "reason": "short explanation"
  }
  `;

  const res = await llm.invoke(prompt);

  let confidence = 0;

  try {
    const parsed = JSON.parse(res.content);
    confidence = parsed.confidence;
  } catch (e) {
    console.log("Evaluator parse failed");
  }

  return {
    confidence,
  };
}


export function shouldRetry(state) {
  if (state.confidence < 0.6 && state.retries < 2) {
    return "executor"; // retry
  }
  return "summarizer"; // move forward
}
