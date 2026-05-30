# AccordAI

AccordAI is a secure, enterprise-grade Document Intelligence and Verification Platform. It enables corporate compliance officers, legal analysts, and operations teams to securely ingest PDF documents (such as Master Service Agreements, Terms of Service, and Privacy Policies), transform them into semantic vector coordinates, and interrogate them via custom context-bounded Retrieval-Augmented Generation (RAG).

The platform prioritizes local data privacy and strict compliance—ensuring that information remains sandboxed, hallucinations are entirely eliminated, and answers are strictly grounded in verifiable source text references.

---

## System Architecture

AccordAI operates on a localized, secure document retrieval and prompt synthesis pipeline:

```mermaid
graph TD
    subgraph Ingestion Pipeline
        A[PDF Document] -->|POST /api/upload| B[PDFParse Structure Extractor]
        B -->|Smart Section Chunks| C[Paragraph Partitions]
        C -->|gemini-embedding-2| D[Vector Generation]
        D -->|Write Database| E[data/document_vectors.json]
    end

    subgraph Query & RAG Synthesis Pipeline
        F[User Question] -->|POST /api/ask| G[gemini-embedding-2 Query Vector]
        G -->|Cosine Similarity Comparison| H[Top 3 Semantic Context Matches]
        H -->|Strict Context Injection| I[Grounded Prompt Compiler]
        I -->|gemini-3.5-flash LLM| J[Fact-Checked Synthesis Report]
        J -->|JSON Web Client| K[AccordAI Compliance Dashboard]
    end
```

---

## Technology Stack

AccordAI is engineered with modern, enterprise-ready software components to guarantee high performance, security, and developer efficiency:

| Category | Technology | Purpose |
| :--- | :--- | :--- |
| **Core Framework** | Next.js 16.2.6 (Turbopack) | Server-rendered React frontend and serverless API routing endpoints. |
| **Type Safety** | TypeScript 5.x | Strict static typing ensuring zero-error code compilation and runtime stability. |
| **Styling Engine** | Tailwind CSS 4.x | Clean, responsive modern corporate UI layout system. |
| **PDF Extraction** | PDFParse (Kozan v2.4.5) | Thread-safe server-side PDF raw text parsing and metadata analysis. |
| **Neural Embeddings**| Google GenAI SDK (`gemini-embedding-2`) | 3,072-dimensional vector embedding model for high-precision semantic search. |
| **Synthesis Generator**| Google GenAI SDK (`gemini-3.5-flash`) | Context-bounded inference model delivering strict, grounded factual reports. |
| **Local Database** | Flat JSON Storage (`_vectors.json`) | Secure, local file-based vector storage for offline sandboxing. |

---

## Secure Retrieval-Augmented Generation (RAG) Process

1. **Document Parsing**: Large documents are scanned on-demand. Instead of simple line slicing, text is partitioned using clean semantic splits matching section headings (e.g. `\n(?=\d+\.\s+[A-Z])|\n\n`) to preserve paragraph integrity.
2. **Vectorization**: Paragraph coordinates are generated using Google’s state-of-the-art embedding model and saved in standard flat-file databases.
3. **Similarity Search**: Queries are vectorized dynamically. Cosine similarity calculates the proximity of search concepts against all paragraph coordinates to retrieve the top 3 matches.
4. **Hallucination Prevention**: Retained context blocks are wrapped inside a restricted prompt environment. The synthesis model is instructed to answer **only** using these contexts, and must strictly return `"I cannot find this in the document."` if no verified reference is present.

---

## Scope of Future Improvement

To transition AccordAI from a team utility to a multi-department enterprise-wide compliance suite, the following technical paths represent the immediate scope of development:

### 1. Hybrid Retrieval (Sparse + Dense Search)
* **Goal**: Implement a hybrid keyword-plus-concept search pipeline.
* **Details**: Integrate BM25 sparse lexical searching with dense vector similarity scores (using Reciprocal Rank Fusion). This ensures exact legal clause numbers (e.g. `"Section 4.2.1"`) are found alongside conceptual matches (e.g. `"NDA duration"`).

### 2. Parent-Child Hierarchical Chunking
* **Goal**: Maintain broad context while searching for granular clauses.
* **Details**: Implement hierarchical document splitting. Large parent sections (entire clauses) are kept for context, while small child sentences are embedded for similarity queries. When a child matches, the parent context is injected into the prompt.

### 3. OCR (Optical Character Recognition) Integration
* **Goal**: Process physical paper agreements and scanned document image PDFs.
* **Details**: Integrate server-side OCR pipeline (such as Tesseract or Cloud Vision API) to extract and parse non-selectable, hand-signed corporate contracts.

### 4. Role-Based Access Controls (RBAC) & Vector Segments
* **Goal**: Secure private vector collections across corporate departments.
* **Details**: Implement multi-tenant authentication mapping vectors to specific groups (e.g., Legal, HR, Finance). Enforce segment matching during query requests to ensure users only retrieve documents they are authorized to read.

### 5. Metadata Pre-Filtering
* **Goal**: Restrict search coordinates prior to similarity comparisons.
* **Details**: Inject structured metadata fields (such as `"signature_year"`, `"governing_law"`, `"counterparty"`) alongside paragraph values. Query requests can pre-filter vector coordinates based on these database fields to speed up search.

---

## Getting Started

### Prerequisites
- Node.js (version 20.16.x or newer)
- pnpm (version 11.x or newer)

### Installation
1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Configure environment variables in `.env.local`:
   ```env
   GEMINI_API_KEY=your_google_gemini_api_key_here
   ```
3. Run the development server:
   ```bash
   pnpm dev
   ```
4. Access the AccordAI portal at `http://localhost:3000`.
