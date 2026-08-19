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
