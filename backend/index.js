import express from "express";
import dotenv from "dotenv";
import { createGraph } from "./graph/graph.js";
import cors from "cors";

dotenv.config();


const app = express();
app.use(express.json());

app.use(cors({
  origin: "http://localhost:3000", // ✅ Allow requests from this origin
}));

const graph = createGraph();

app.post("/ask", async (req, res) => {
  const { query } = req.body;

  const result = await graph.invoke({
    query,
    subQuestions: [],
    answers: [],
    finalAnswer: "",
    currentStep: 0,
  });

  res.json(result);
});

app.post("/ask-stream", async (req, res) => {
  const { query } = req.body;

  res.setHeader("Content-Type", "text/plain");
  res.setHeader("Transfer-Encoding", "chunked");

  try {
    const result = await graph.invoke({
      query,
      subQuestions: [],
      answers: [],
      finalAnswer: "",
      currentStep: 0,
    });

    // 👇 Simulate streaming (for now)
    const words = result.finalAnswer.split(" ");

    for (let word of words) {
      res.write(word + " ");
      await new Promise((r) => setTimeout(r, 50));
    }

    res.end();
  } catch (err) {
    console.error(err);
    res.end("Error occurred");
  }
});

app.listen(5000, () => {
  console.log("Server running on port 5000");
});