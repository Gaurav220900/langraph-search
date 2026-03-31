import { StateGraph } from "@langchain/langgraph";
import { GraphState } from "./state.js";
import { planner, executor, summarizer, shouldContinue } from "./nodes.js";

export function createGraph() {
  const graph = new StateGraph(GraphState);

  graph.addNode("planner", planner);
  graph.addNode("executor", executor);
  graph.addNode("summarizer", summarizer);

  graph.setEntryPoint("planner");

  graph.addEdge("planner", "executor");

  graph.addConditionalEdges("executor", shouldContinue, {
    executor: "executor",
    summarizer: "summarizer",
  });

  graph.addEdge("summarizer", "__end__");

  return graph.compile();
}