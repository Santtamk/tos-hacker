import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({});

// The math formula to compare how similar two vectors are
function cosineSimilarity(vecA: number[], vecB: number[]) {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += Math.pow(vecA[i], 2);
    normB += Math.pow(vecB[i], 2);
  }
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function POST(req: Request) {
  try {
    const { question, targetDoc, targetDb } = await req.json();
    if (!question) return NextResponse.json({ error: "Question required" }, { status: 400 });

    // Support both targetDb (from upload interface) and targetDoc (for backward compatibility)
    const docName = targetDb || targetDoc || "contract_vectors.json";

    // 1. Embed the user's question using gemini-embedding-2 to match the vector store database
    const queryResponse = await ai.models.embedContent({
      model: "gemini-embedding-2",
      contents: question,
    });

    if (!queryResponse || !queryResponse.embeddings || !queryResponse.embeddings[0] || !queryResponse.embeddings[0].values) {
      return NextResponse.json({ error: "Failed to generate question embedding vector." }, { status: 500 });
    }
    const questionVector = queryResponse.embeddings[0].values;

    // 2. Load our selected local Vector Database
    const dbPath = path.join(process.cwd(), "data", docName);
    if (!fs.existsSync(dbPath)) {
      return NextResponse.json({ error: `Vector store database '${docName}' not found. Please ingest or upload the PDF first!` }, { status: 404 });
    }
    const rawData = fs.readFileSync(dbPath, "utf-8");
    const vectorStore = JSON.parse(rawData);

    // 3. Score every chunk in the database against the user's question
    const scoredChunks = vectorStore.map((entry: any) => ({
      text: entry.text,
      score: cosineSimilarity(questionVector, entry.vector),
    }));

    // 4. Sort by highest score and grab the top 3 most relevant paragraphs
    scoredChunks.sort((a: any, b: any) => b.score - a.score);
    const topContexts = scoredChunks.slice(0, 3).map((c: any) => c.text);

    // 5. The RAG Prompt: Force the LLM to ONLY use our retrieved data
    const systemPrompt = `
      You are a ruthless legal analyzer. Answer the user's question based ONLY on the provided Context. 
      If the answer is not in the Context, say "I cannot find this in the document." Do not guess.
      
      CONTEXT:
      ${topContexts.join("\n\n---\n\n")}
      
      QUESTION: ${question}
    `;

    const finalResponse = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: systemPrompt,
    });

    // Return the AI's answer PLUS the exact paragraphs it used to get there
    return NextResponse.json({
      answer: finalResponse.text,
      sources: topContexts
    });

  } catch (error) {
    console.error("Retrieval Error:", error);
    return NextResponse.json({ error: "Failed to retrieve answer." }, { status: 500 });
  }
}
