import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { PDFParse } from "pdf-parse";
import { GoogleGenAI } from "@google/genai";

// Initialize the AI (it automatically grabs GEMINI_API_KEY from your .env.local)
const ai = new GoogleGenAI({});

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    // 1. Save the raw PDF file to the data folder
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    const dataDir = path.join(process.cwd(), "data");
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    const filePath = path.join(dataDir, file.name);
    fs.writeFileSync(filePath, buffer);

    // 2. Immediately Parse & Chunk the new file using modern pdf-parse API
    const parser = new PDFParse({ data: buffer });
    const parsedData = await parser.getText();
    const rawText = parsedData.text;
    await parser.destroy();

    const chunks = rawText
      .split(/\n(?=\d+\.\s+[A-Z])|\n\n/) // Split at sections or double newlines
      .map((c) => c.trim())
      .filter((c) => c.length > 50);

    // Limit to 30 chunks to safeguard free-tier rate limits
    const sampleChunks = chunks.slice(0, 30);
    const vectorStore = [];

    console.log(`Vectorizing uploaded file: ${file.name} (${sampleChunks.length} chunks)...`);

    // 3. Generate Embeddings
    for (const chunk of sampleChunks) {
      const response = await ai.models.embedContent({
        model: "gemini-embedding-2",
        contents: chunk,
      });

      if (response && response.embeddings && response.embeddings[0] && response.embeddings[0].values) {
        vectorStore.push({
          text: chunk,
          vector: response.embeddings[0].values,
        });
      } else {
        console.warn(`Skipping chunk due to missing embedding values in response.`);
      }
    }

    // 4. Save the vector database with a filename matched to the PDF
    const dbName = `${path.parse(file.name).name}_vectors.json`;
    const dbPath = path.join(dataDir, dbName);
    fs.writeFileSync(dbPath, JSON.stringify(vectorStore, null, 2));

    return NextResponse.json({ 
      success: true, 
      filename: file.name,
      database: dbName 
    });

  } catch (error) {
    console.error("Upload & Ingest Error:", error);
    return NextResponse.json({ error: "Failed to process upload" }, { status: 500 });
  }
}
