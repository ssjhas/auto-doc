import ts from "typescript";

export interface ParamDoc {
  name: string;
  type: string;
  description: string;
  optional: boolean;
}

export interface FunctionDoc {
  name: string;
  kind: "function" | "method";
  signature: string;
  description: string;
  params: ParamDoc[];
  returns: { type: string; description: string };
  exported: boolean;
  line: number;
}

export interface ClassDoc {
  name: string;
  description: string;
  exported: boolean;
  line: number;
  methods: FunctionDoc[];
}

export interface DocStats {
  functionCount: number;
  classCount: number;
  documentedCount: number;
  symbolCount: number;
  coverage: number;
}

export interface DocResult {
  functions: FunctionDoc[];
  classes: ClassDoc[];
  stats: DocStats;
}

function commentToString(comment: string | ts.NodeArray<ts.JSDocComment> | undefined): string {
  if (!comment) return "";
  if (typeof comment === "string") return comment.trim();
  return ts.displayPartsToString(comment as unknown as ts.SymbolDisplayPart[]).trim();
}

function getDescription(node: ts.Node): string {
  const jsDocs = (node as unknown as { jsDoc?: ts.JSDoc[] }).jsDoc;
  if (!jsDocs || jsDocs.length === 0) return "";
  return commentToString(jsDocs[jsDocs.length - 1].comment);
}

function getJSDocParamMap(node: ts.Node, sourceFile: ts.SourceFile): Record<string, string> {
  const map: Record<string, string> = {};
  for (const tag of ts.getJSDocTags(node)) {
    if (ts.isJSDocParameterTag(tag)) {
      const name = tag.name.getText(sourceFile);
      map[name] = commentToString(tag.comment);
    }
  }
  return map;
}

function getJSDocReturnDescription(node: ts.Node): string {
  for (const tag of ts.getJSDocTags(node)) {
    if (ts.isJSDocReturnTag(tag)) {
      return commentToString(tag.comment);
    }
  }
  return "";
}

function isExported(node: ts.Node): boolean {
  return (ts.getCombinedModifierFlags(node as ts.Declaration) & ts.ModifierFlags.Export) !== 0;
}

function lineOf(node: ts.Node, sourceFile: ts.SourceFile): number {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
}

function buildFunctionDoc(
  name: string,
  fn: ts.SignatureDeclaration,
  jsDocHost: ts.Node,
  exported: boolean,
  kind: "function" | "method",
  sourceFile: ts.SourceFile
): FunctionDoc {
  const paramMap = getJSDocParamMap(jsDocHost, sourceFile);
  const params: ParamDoc[] = fn.parameters.map((p) => {
    const paramName = p.name.getText(sourceFile);
    return {
      name: paramName,
      type: p.type ? p.type.getText(sourceFile) : "any",
      optional: Boolean(p.questionToken) || Boolean((p as ts.ParameterDeclaration).initializer),
      description: paramMap[paramName] ?? "",
    };
  });

  const returnType = fn.type ? fn.type.getText(sourceFile) : "void";
  const paramSignature = params
    .map((p) => `${p.name}${p.optional ? "?" : ""}: ${p.type}`)
    .join(", ");

  return {
    name,
    kind,
    signature: `${name}(${paramSignature}): ${returnType}`,
    description: getDescription(jsDocHost),
    params,
    returns: { type: returnType, description: getJSDocReturnDescription(jsDocHost) },
    exported,
    line: lineOf(jsDocHost, sourceFile),
  };
}

/**
 * Parse a JavaScript/TypeScript source string and extract structured documentation
 * for its top-level functions and classes based on their JSDoc annotations.
 *
 * @param source The raw source code to analyze.
 * @param fileName Logical file name used for diagnostics and script-kind detection.
 * @returns Structured documentation including functions, classes and coverage stats.
 */
export function parseDocs(source: string, fileName = "input.ts"): DocResult {
  const scriptKind = fileName.endsWith(".js") || fileName.endsWith(".jsx")
    ? ts.ScriptKind.JSX
    : ts.ScriptKind.TSX;

  const sourceFile = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    /* setParentNodes */ true,
    scriptKind
  );

  const functions: FunctionDoc[] = [];
  const classes: ClassDoc[] = [];

  for (const statement of sourceFile.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name) {
      functions.push(
        buildFunctionDoc(statement.name.getText(sourceFile), statement, statement, isExported(statement), "function", sourceFile)
      );
      continue;
    }

    if (ts.isVariableStatement(statement)) {
      const exported = isExported(statement);
      for (const decl of statement.declarationList.declarations) {
        const initializer = decl.initializer;
        if (
          initializer &&
          (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer))
        ) {
          functions.push(
            buildFunctionDoc(
              decl.name.getText(sourceFile),
              initializer,
              statement,
              exported,
              "function",
              sourceFile
            )
          );
        }
      }
      continue;
    }

    if (ts.isClassDeclaration(statement) && statement.name) {
      const methods: FunctionDoc[] = [];
      for (const member of statement.members) {
        if (ts.isMethodDeclaration(member) && member.name) {
          methods.push(
            buildFunctionDoc(member.name.getText(sourceFile), member, member, true, "method", sourceFile)
          );
        }
      }
      classes.push({
        name: statement.name.getText(sourceFile),
        description: getDescription(statement),
        exported: isExported(statement),
        line: lineOf(statement, sourceFile),
        methods,
      });
    }
  }

  const allSymbols: Array<{ description: string }> = [
    ...functions,
    ...classes,
    ...classes.flatMap((c) => c.methods),
  ];
  const documentedCount = allSymbols.filter((s) => s.description.length > 0).length;
  const symbolCount = allSymbols.length;

  return {
    functions,
    classes,
    stats: {
      functionCount: functions.length,
      classCount: classes.length,
      documentedCount,
      symbolCount,
      coverage: symbolCount === 0 ? 0 : Math.round((documentedCount / symbolCount) * 100),
    },
  };
}
