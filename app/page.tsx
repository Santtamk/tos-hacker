"use client";

import { useState } from "react";

export default function Home() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [response, setResponse] = useState<{ answer: string; sources: string[] } | null>(null);
  
  // Track active target document database and display state of upload zone
  const [activeDb, setActiveDb] = useState("contract_vectors.json");
  const [showUploadZone, setShowUploadZone] = useState(true);
  const [availableDocs, setAvailableDocs] = useState<{ name: string; db: string }[]>([
    { name: "contract.pdf (Master Service Agreement)", db: "contract_vectors.json" },
    { name: "privacy_policy.pdf (Data Protection & Privacy)", db: "privacy_policy_vectors.json" }
  ]);

  // Handle Select Upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (data.success) {
        const newDoc = { name: file.name, db: data.database };
        setAvailableDocs((prev) => [...prev, newDoc]);
        setActiveDb(data.database); // Automatically target the newly uploaded file
        setShowUploadZone(false); // Hide the upload zone once successfully uploaded
      } else {
        alert(data.error || "Upload failed");
      }
    } catch (err) {
      console.error(err);
      alert("Error uploading file.");
    } finally {
      setUploading(false);
    }
  };

  const askDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    setLoading(true);
    setResponse(null);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, targetDb: activeDb }),
      });

      const data = await res.json();
      setResponse(data);
    } catch (err) {
      console.error(err);
      alert("Failed to query the document.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-6 py-12 min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col justify-between selection:bg-slate-200">
      <div className="w-full">
        {/* Header - Neat SaaS Navigation bar */}
        <header className="mb-10 border-b border-slate-200 pb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            {/* Professional Slate Icon */}
            <div className="w-10 h-10 rounded-lg bg-slate-900 flex items-center justify-center shadow-sm">
              <span className="text-white font-bold text-lg tracking-tight">A</span>
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-950 flex items-center gap-2">
                AccordAI <span className="text-[10px] font-semibold tracking-wide text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">Compliance Tool</span>
              </h1>
              <p className="text-slate-500 text-xs font-medium">Local Document Verification & Intelligence</p>
            </div>
          </div>
          
          {/* Document Targeting controls */}
          <div className="flex flex-col gap-1.5 w-full sm:w-auto">
            <div className="flex justify-between items-center">
              <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Active Analysis Scope:</label>
              {!showUploadZone && (
                <button
                  onClick={() => setShowUploadZone(true)}
                  className="text-[10px] text-blue-600 hover:text-blue-700 font-bold tracking-wide cursor-pointer transition-colors"
                >
                  + Upload Document
                </button>
              )}
            </div>
            <div className="relative">
              <select 
                value={activeDb} 
                onChange={(e) => setActiveDb(e.target.value)}
                className="w-full sm:w-72 bg-white border border-slate-200 text-slate-700 text-xs pl-3 pr-10 py-2.5 rounded-lg focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400/20 cursor-pointer font-semibold transition-all duration-200 appearance-none shadow-sm"
              >
                {availableDocs.map((doc, idx) => (
                  <option key={idx} value={doc.db}>{doc.name}</option>
                ))}
              </select>
              <div className="absolute top-1/2 right-3.5 -translate-y-1/2 pointer-events-none text-slate-400 text-xs">
                ▼
              </div>
            </div>
          </div>
        </header>

        {/* Clean & Plain Upload Dropzone - No futuristic sparkles */}
        {showUploadZone && (
          <section className="mb-10 relative overflow-hidden rounded-xl border-2 border-dashed border-slate-200 bg-white p-10 text-center transition-all duration-300 group hover:border-slate-400 hover:bg-slate-50/50 shadow-sm flex flex-col items-center justify-center gap-4 relative">
            <label className="cursor-pointer block w-full py-4 relative z-10">
              <div className="flex flex-col items-center justify-center gap-3">
                {uploading ? (
                  <div className="space-y-3">
                    {/* Clean Standard Spinner */}
                    <div className="w-10 h-10 rounded-full border-2 border-slate-200 border-t-slate-800 animate-spin mx-auto" />
                    <span className="animate-pulse text-slate-600 font-bold text-xs tracking-wider uppercase">
                      Extracting text and indexing vector database...
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500 shadow-sm group-hover:bg-slate-100 transition-colors duration-200">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                      </svg>
                    </div>
                    <div className="space-y-1">
                      <h2 className="text-sm font-semibold text-slate-800 transition-colors">
                        Click or drag a PDF document here to upload
                      </h2>
                      <p className="text-[11px] text-slate-500 max-w-sm mx-auto leading-relaxed">
                        Securely imports the file, splits it into structured paragraph chunks, and generates 3072-dimensional vector coordinates for semantic search.
                      </p>
                    </div>
                  </>
                )}
              </div>
              <input 
                type="file" 
                accept=".pdf" 
                onChange={handleFileUpload} 
                disabled={uploading} 
                className="hidden" 
              />
            </label>
            
            {/* Close / Hide Button */}
            <button
              onClick={(e) => {
                e.preventDefault();
                setShowUploadZone(false);
              }}
              className="absolute top-4 right-4 text-[10px] text-slate-400 hover:text-slate-600 font-bold uppercase transition-colors z-20 cursor-pointer"
            >
              [ Dismiss ]
            </button>
          </section>
        )}

        {/* Clean, Plain Query Input */}
        <form onSubmit={askDocument} className="mb-10 flex gap-3">
          <div className="relative flex-1">
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={
                activeDb.includes("privacy_policy")
                  ? "Search privacy terms e.g., How is biometric data protected?"
                  : "Search agreement clauses e.g., What are the terms of liability?"
              }
              className="w-full bg-white border border-slate-200 text-slate-800 pl-11 pr-4 py-3 text-sm focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400/20 rounded-lg transition-all duration-200 placeholder:text-slate-400 shadow-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading || uploading}
            className="bg-slate-900 hover:bg-slate-800 text-white px-8 py-3 text-sm font-semibold active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none rounded-lg transition-all duration-150 cursor-pointer shadow-sm tracking-wide"
          >
            {loading ? "Searching..." : "Search"}
          </button>
        </form>

        {/* Response Presentation Zone */}
        {response && (
          <div className="space-y-8 animate-in fade-in duration-200">
            {/* Decrypted System Answer */}
            <div className="bg-white border border-slate-200 p-7 rounded-xl shadow-sm">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                Document Synthesis:
              </h2>
              <p className="text-slate-800 text-sm leading-relaxed whitespace-pre-wrap">
                {response.answer}
              </p>
            </div>

            {/* Document Sources */}
            <div>
              <h3 className="text-[10px] text-slate-500 uppercase mb-4 tracking-widest font-black">
                Grounded References (Top Semantic Context Matches)
              </h3>
              <div className="grid grid-cols-1 gap-4">
                {response.sources.map((source, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-5 border border-slate-200 rounded-xl text-xs text-slate-600 leading-relaxed shadow-sm relative"
                  >
                    <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold mr-2 text-[10px] border border-slate-200">
                      REFERENCE 0{idx + 1}
                    </span>
                    {source}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Dynamic Secured Pipeline Guide */}
        <section className="mt-12 bg-white border border-slate-200 p-8 rounded-xl shadow-sm">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest mb-4 flex items-center gap-2">
            <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            How the Secure Retrieval Pipeline Works
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-slate-800">1. Document Parsing & Partitioning</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                When a PDF is uploaded, a secure parser extracts the plain text content. It splits the document into distinct semantic paragraphs (chunks) to preserve structural integrity.
              </p>
            </div>
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-slate-800">2. Vector Embeddings Generation</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Each paragraph chunk is translated into a 3,072-dimensional floating-point vector using Google's neural embedding model. This represents the semantic mathematical coordinates of the text.
              </p>
            </div>
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-slate-800">3. Cosine Similarity Matching</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Your search query is vectorized in real-time. The system calculates the cosine similarity score between the query vector and all chunk vectors, instantly locating the top 3 most relevant matches.
              </p>
            </div>
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-slate-800">4. Grounded Prompt Synthesis (RAG)</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                The retrieved paragraphs are injected into a highly-constrained prompt. The synthesis model is strictly instructed to answer based <strong>only</strong> on these sources, eliminating AI hallucination risks.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Corporate Footnote */}
      <footer className="mt-20 pt-6 border-t border-slate-200 text-center">
        <p className="text-[10px] text-slate-400 tracking-wider font-semibold uppercase">
          AccordAI // Compliant Enterprise Retrieval-Augmented Generation (RAG) // Secure Local Database
        </p>
      </footer>
    </main>
  );
}
