import { buildStudyTutorSystemPrompt, type StudentContext } from "./prompts";

export type Phase2AgentType =
  | "study_tutor"
  | "problem_solver"
  | "concept_explainer"
  | "doubt_solver"
  | "homework_assistant";

export type SolveOutputMode = "step_by_step" | "final_only" | "detailed" | "alternative_method";

export function classifyAgentIntent(message: string, requestedAgent?: Phase2AgentType): Phase2AgentType {
  if (requestedAgent) return requestedAgent;
  const lower = message.toLowerCase();
  if (/\b(homework|assignment|worksheet|essay)\b/.test(lower)) return "homework_assistant";
  if (/\b(doubt|confused about|why did you|don't understand step)\b/.test(lower)) return "doubt_solver";
  if (/\b(solve|calculate|find x|evaluate|integrate|differentiate|numerical)\b/.test(lower)) {
    return "problem_solver";
  }
  if (/\b(explain concept|what is|overview of|flowchart|real-life application)\b/.test(lower)) {
    return "concept_explainer";
  }
  return "study_tutor";
}

const SOLVE_MODE_LINES: Record<SolveOutputMode, string> = {
  step_by_step: "Show Given, Formula, clear numbered steps, and the boxed final answer.",
  final_only: "Provide only the verified final answer and units concisely.",
  detailed: "Explain the reasoning behind every algebraic and physical transformation.",
  alternative_method: "Solve using two distinct valid methods and compare when each is faster.",
};

export function buildAgentSystemPrompt(
  agent: Phase2AgentType,
  ctx: StudentContext,
  options?: { baseTemplate?: string; solveMode?: SolveOutputMode }
): string {
  const base = buildStudyTutorSystemPrompt(ctx, options?.baseTemplate);

  if (agent === "problem_solver") {
    const modeLine = SOLVE_MODE_LINES[options?.solveMode ?? "step_by_step"];
    return `${base}\n\nProblem Solver Directive:\n- ${modeLine}\n- Write intermediate arithmetic equalities explicitly (e.g., 14 - 4 = 10) so they can be verified.`;
  }
  if (agent === "concept_explainer") {
    return `${base}\n\nConcept Explainer Directive:\n- Organize into: Simple Definition, Core Mechanism, Worked Example, Real-Life Applications, and Quick Summary.`;
  }
  if (agent === "doubt_solver") {
    return `${base}\n\nDoubt Solver Directive:\n- Isolate the exact misunderstanding without repeating the whole chapter, then ask one brief check question.`;
  }
  if (agent === "homework_assistant") {
    return `${base}\n\nHomework Assistant Directive:\n- Split multi-question tasks into numbered parts, teach the method for each, and avoid encouraging blind copying.`;
  }
  return base;
}
