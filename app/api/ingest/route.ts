import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { PDFParse } from "pdf-parse";
import { GoogleGenAI } from "@google/genai";

// Initialize the AI (it automatically grabs GEMINI_API_KEY from your .env.local)
const ai = new GoogleGenAI({});

export async function POST(req: Request) {
  try {
    const { filename } = await req.json();
    if (!filename) {
      return NextResponse.json({ error: "Filename is required" }, { status: 400 });
    }

    const filePath = path.join(process.cwd(), "data", filename);
    
    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: `${filename} not found in the data folder!` }, { status: 404 });
    }

    const dataBuffer = fs.readFileSync(filePath);
    
    // Parse using the modern pdf-parse class API to prevent default export crashes
    const parser = new PDFParse({ data: dataBuffer });
    const parsedData = await parser.getText();
    const rawText = parsedData.text;
    await parser.destroy();

    // 1. Chunking Phase
    const chunks = rawText
      .split(/\n(?=\d+\.\s+[A-Z])|\n\n/) // Split at sections or double newlines
      .map((c) => c.trim())
      .filter((c) => c.length > 50);

    // To ensure we don't hit free-tier rate limits, we'll just process the first 30 paragraphs for now.
    const sampleChunks = chunks.slice(0, 30);
    const vectorStore = [];

    console.log(`Embedding ${sampleChunks.length} chunks for ${filename}...`);

    // 2. Embedding Phase (Translating words to math)
    for (const chunk of sampleChunks) {
      // Using gemini-embedding-2 which is fully supported and available on your API key
      const response = await ai.models.embedContent({
        model: "gemini-embedding-2",
        contents: chunk,
      });

      // The AI returns a 'vector': an array of floating-point numbers.
      // We save both the original text AND its math representation.
      if (response && response.embeddings && response.embeddings[0] && response.embeddings[0].values) {
        vectorStore.push({
          text: chunk,
          vector: response.embeddings[0].values,
        });
      } else {
        console.warn(`Skipping chunk due to missing embedding values in response.`);
      }
    }

    // 3. Storage Phase (Saving our local Vector Database with a unique name)
    const dbName = `${path.parse(filename).name}_vectors.json`;
    const dbPath = path.join(process.cwd(), "data", dbName);
    fs.writeFileSync(dbPath, JSON.stringify(vectorStore, null, 2));

    return NextResponse.json({
      message: `${filename} successfully vectorized!`,
      database: dbName,
      chunks_embedded: vectorStore.length
    });

  } catch (error) {
    console.error("Ingestion Error:", error);
    return NextResponse.json(
      { error: "Failed to process document" },
      { status: 500 }
    );
  }
}
