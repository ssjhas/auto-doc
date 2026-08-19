import express from "express";
import cors from "cors";
import { parseDocs } from "./parser.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const PORT = Number(process.env.PORT ?? 4000);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "auto-doc-server" });
});

app.post("/api/generate", (req, res) => {
  const { source, fileName } = req.body ?? {};
  if (typeof source !== "string" || source.trim().length === 0) {
    res.status(400).json({ error: "Request body must include a non-empty 'source' string." });
    return;
  }
  try {
    const result = parseDocs(source, typeof fileName === "string" ? fileName : undefined);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: `Failed to parse source: ${(err as Error).message}` });
  }
});

app.listen(PORT, () => {
  console.log(`auto-doc server listening on http://localhost:${PORT}`);
});
