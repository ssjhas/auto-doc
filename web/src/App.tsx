import { useState } from "react";
import type { DocResult, FunctionDoc } from "./types";

const SAMPLE = `/**
 * Represents a bank account with a running balance.
 */
export class Account {
  /**
   * Deposit money into the account.
   * @param amount The positive amount to add.
   * @returns The updated balance.
   */
  deposit(amount: number): number {
    return amount;
  }
}

/**
 * Format a number as a currency string.
 * @param value The numeric value to format.
 * @param currency The ISO currency code, e.g. "USD".
 * @returns A localized currency string.
 */
export function formatCurrency(value: number, currency: string = "USD"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value);
}

export const slugify = (text: string): string =>
  text.toLowerCase().replace(/\\s+/g, "-");
`;

function Badge({ children, tone }: { children: React.ReactNode; tone: "green" | "gray" | "blue" }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

function FunctionCard({ fn }: { fn: FunctionDoc }) {
  return (
    <div className="card">
      <div className="card-head">
        <code className="sig">{fn.signature}</code>
        <div className="tags">
          {fn.exported ? <Badge tone="green">exported</Badge> : <Badge tone="gray">local</Badge>}
          <Badge tone="blue">{fn.kind}</Badge>
          <span className="line">line {fn.line}</span>
        </div>
      </div>
      {fn.description ? (
        <p className="desc">{fn.description}</p>
      ) : (
        <p className="desc missing">No description provided.</p>
      )}
      {fn.params.length > 0 && (
        <table className="params">
          <thead>
            <tr>
              <th>Parameter</th>
              <th>Type</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {fn.params.map((p) => (
              <tr key={p.name}>
                <td>
                  <code>{p.name}</code>
                  {p.optional && <span className="opt">?</span>}
                </td>
                <td>
                  <code>{p.type}</code>
                </td>
                <td>{p.description || <span className="missing">—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="returns">
        <strong>Returns</strong> <code>{fn.returns.type}</code>
        {fn.returns.description && <span> — {fn.returns.description}</span>}
      </div>
    </div>
  );
}

export function App() {
  const [source, setSource] = useState(SAMPLE);
  const [result, setResult] = useState<DocResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Request failed (${res.status})`);
      }
      setResult((await res.json()) as DocResult);
    } catch (err) {
      setError((err as Error).message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">◆</span>
          <div>
            <h1>auto-doc</h1>
            <p>Generate browsable documentation from your JavaScript / TypeScript source.</p>
          </div>
        </div>
      </header>

      <main className="layout">
        <section className="editor-pane">
          <div className="pane-head">
            <h2>Source</h2>
            <button className="primary" onClick={generate} disabled={loading}>
              {loading ? "Generating…" : "Generate docs"}
            </button>
          </div>
          <textarea
            spellCheck={false}
            value={source}
            onChange={(e) => setSource(e.target.value)}
            aria-label="Source code input"
          />
        </section>

        <section className="docs-pane">
          <div className="pane-head">
            <h2>Documentation</h2>
            {result && (
              <div className="stats">
                <Badge tone="blue">{result.stats.functionCount} functions</Badge>
                <Badge tone="blue">{result.stats.classCount} classes</Badge>
                <Badge tone={result.stats.coverage >= 80 ? "green" : "gray"}>
                  {result.stats.coverage}% documented
                </Badge>
              </div>
            )}
          </div>

          {error && <div className="error">{error}</div>}
          {!result && !error && <p className="empty">Click “Generate docs” to see results.</p>}

          {result && (
            <div className="results">
              {result.classes.map((cls) => (
                <div key={cls.name} className="class-block">
                  <h3>
                    class <code>{cls.name}</code>{" "}
                    {cls.exported && <Badge tone="green">exported</Badge>}
                  </h3>
                  {cls.description && <p className="desc">{cls.description}</p>}
                  {cls.methods.map((m) => (
                    <FunctionCard key={m.name} fn={m} />
                  ))}
                </div>
              ))}
              {result.functions.map((fn) => (
                <FunctionCard key={fn.name} fn={fn} />
              ))}
              {result.functions.length === 0 && result.classes.length === 0 && (
                <p className="empty">No functions or classes found in the source.</p>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
