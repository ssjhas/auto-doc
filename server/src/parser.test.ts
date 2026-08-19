import { describe, it, expect } from "vitest";
import { parseDocs } from "./parser.js";

describe("parseDocs", () => {
  it("extracts an exported function with JSDoc params and return", () => {
    const source = `
/**
 * Add two numbers together.
 * @param a The first addend.
 * @param b The second addend.
 * @returns The sum of a and b.
 */
export function add(a: number, b: number): number {
  return a + b;
}
`;
    const result = parseDocs(source);
    expect(result.functions).toHaveLength(1);
    const fn = result.functions[0];
    expect(fn.name).toBe("add");
    expect(fn.exported).toBe(true);
    expect(fn.description).toBe("Add two numbers together.");
    expect(fn.signature).toBe("add(a: number, b: number): number");
    expect(fn.params).toEqual([
      { name: "a", type: "number", optional: false, description: "The first addend." },
      { name: "b", type: "number", optional: false, description: "The second addend." },
    ]);
    expect(fn.returns).toEqual({ type: "number", description: "The sum of a and b." });
  });

  it("detects arrow functions assigned to exported const", () => {
    const source = `
/** Greet a person by name. */
export const greet = (name: string): string => \`Hi \${name}\`;
`;
    const result = parseDocs(source);
    expect(result.functions).toHaveLength(1);
    expect(result.functions[0].name).toBe("greet");
    expect(result.functions[0].description).toBe("Greet a person by name.");
    expect(result.functions[0].exported).toBe(true);
  });

  it("parses classes and their methods", () => {
    const source = `
/** A simple counter. */
export class Counter {
  /** Increment the counter by a step. */
  increment(step: number = 1): void {}
}
`;
    const result = parseDocs(source);
    expect(result.classes).toHaveLength(1);
    const cls = result.classes[0];
    expect(cls.name).toBe("Counter");
    expect(cls.description).toBe("A simple counter.");
    expect(cls.methods).toHaveLength(1);
    expect(cls.methods[0].name).toBe("increment");
    expect(cls.methods[0].params[0].optional).toBe(true);
  });

  it("computes documentation coverage", () => {
    const source = `
/** documented */
export function a(): void {}
export function b(): void {}
`;
    const result = parseDocs(source);
    expect(result.stats.symbolCount).toBe(2);
    expect(result.stats.documentedCount).toBe(1);
    expect(result.stats.coverage).toBe(50);
  });

  it("marks non-exported functions correctly", () => {
    const source = `function helper(): void {}`;
    const result = parseDocs(source);
    expect(result.functions[0].exported).toBe(false);
  });
});
