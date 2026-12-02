// Deterministic, zero-eval arithmetic & algebraic step verifier (Tier 1 Answer Quality Evaluator).

interface Token {
  type: "num" | "op" | "lparen" | "rparen" | "fn";
  value: string;
}

function tokenize(expr: string): Token[] {
  const cleaned = expr.replace(/\s+/g, "").replace(/×/g, "*").replace(/÷/g, "/");
  const tokens: Token[] = [];
  let i = 0;

  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (/[0-9.]/.test(ch)) {
      let num = "";
      while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) num += cleaned[i++];
      if (Number.isNaN(Number(num))) throw new Error("INVALID_NUMBER");
      tokens.push({ type: "num", value: num });
    } else if (cleaned.slice(i, i + 4) === "sqrt") {
      tokens.push({ type: "fn", value: "sqrt" });
      i += 4;
    } else if ("+-*/^".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i++;
    } else if (ch === "(") {
      tokens.push({ type: "lparen", value: ch });
      i++;
    } else if (ch === ")") {
      tokens.push({ type: "rparen", value: ch });
      i++;
    } else {
      throw new Error(`UNSUPPORTED_TOKEN:${ch}`);
    }
  }
  return tokens;
}

export function evaluateSafeExpression(expr: string): number {
  const tokens = tokenize(expr);
  let pos = 0;

  function parseAddSub(): number {
    let left = parseMulDiv();
    while (pos < tokens.length && tokens[pos].type === "op" && "+-".includes(tokens[pos].value)) {
      const op = tokens[pos++].value;
      const right = parseMulDiv();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseMulDiv(): number {
    let left = parsePower();
    while (pos < tokens.length && tokens[pos].type === "op" && "*/".includes(tokens[pos].value)) {
      const op = tokens[pos++].value;
      const right = parsePower();
      if (op === "/" && right === 0) throw new Error("DIVISION_BY_ZERO");
      left = op === "*" ? left * right : left / right;
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (pos < tokens.length && tokens[pos].type === "op" && tokens[pos].value === "^") {
      pos++;
      return Math.pow(base, parsePower());
    }
    return base;
  }

  function parseUnary(): number {
    if (pos < tokens.length && tokens[pos].type === "op" && tokens[pos].value === "-") {
      pos++;
      return -parseUnary();
    }
    if (pos < tokens.length && tokens[pos].type === "fn" && tokens[pos].value === "sqrt") {
      pos++;
      const val = parsePrimary();
      if (val < 0) throw new Error("NEGATIVE_SQRT");
      return Math.sqrt(val);
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = tokens[pos];
    if (!tok) throw new Error("UNEXPECTED_EOF");
    if (tok.type === "num") {
      pos++;
      return Number(tok.value);
    }
    if (tok.type === "lparen") {
      pos++;
      const val = parseAddSub();
      if (tokens[pos]?.type !== "rparen") throw new Error("MISSING_RPAREN");
      pos++;
      return val;
    }
    throw new Error("UNEXPECTED_TOKEN");
  }

  const result = parseAddSub();
  if (pos !== tokens.length) throw new Error("TRAILING_TOKENS");
  return result;
}

export interface EquationCheckResult {
  checkedCount: number;
  passedCount: number;
  failedSteps: Array<{ raw: string; lhsValue: number; rhsValue: number }>;
  status: "verified" | "discrepancy" | "not_applicable";
}

export function verifyNumericSteps(responseText: string): EquationCheckResult {
  const candidates =
    responseText.match(
      /[0-9().+\-*/^×÷\s]+(?:sqrt\([0-9().+\-*/^\s]+\))?[0-9().+\-*/^×÷\s]*=\s*-?[0-9.]+/g
    ) ?? [];
  const failedSteps: EquationCheckResult["failedSteps"] = [];
  let checkedCount = 0;
  let passedCount = 0;

  for (const raw of candidates) {
    const [lhs, rhs] = raw.split("=");
    if (!lhs || !rhs) continue;
    if (!/[+\-*/^×÷]|sqrt/.test(lhs)) continue;
    try {
      const lhsValue = evaluateSafeExpression(lhs);
      const rhsValue = evaluateSafeExpression(rhs);
      checkedCount++;
      if (Math.abs(lhsValue - rhsValue) <= 1e-4) {
        passedCount++;
      } else {
        failedSteps.push({ raw: raw.trim(), lhsValue, rhsValue });
      }
    } catch {
      // Ignore non-numeric symbolic equalities
    }
  }

  if (checkedCount === 0) {
    return { checkedCount: 0, passedCount: 0, failedSteps: [], status: "not_applicable" };
  }
  return {
    checkedCount,
    passedCount,
    failedSteps,
    status: failedSteps.length === 0 ? "verified" : "discrepancy",
  };
}
