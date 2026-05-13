import { Annotation } from "@langchain/langgraph";

export const GraphState = Annotation.Root({
  query: Annotation(),
  subQuestions: Annotation(),
  answers: Annotation(),
  finalAnswer: Annotation(),
  currentStep: Annotation(),
  confidence: Annotation(), 
  retries: Annotation(), 
});