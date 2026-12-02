import { verifyNumericSteps, type EquationCheckResult } from "./math-verifier";

export interface QualityEvaluation {
  mathCheck: EquationCheckResult;
  warnings: string[];
  badge: "verified" | "check_steps" | "guidance";
}

const EXAM_GUARANTEE_REGEX =
  /\b(will definitely appear|guaranteed to come|100%\s+will be on the exam|sure-shot exam question)\b/i;

export function evaluateAnswerQuality(
  agentType: string,
  responseText: string
): QualityEvaluation {
  const mathCheck = verifyNumericSteps(responseText);
  const warnings: string[] = [];

  if (mathCheck.status === "discrepancy") {
    warnings.push(
      `Detected ${mathCheck.failedSteps.length} arithmetic discrepancy in intermediate steps.`
    );
  }
  if (EXAM_GUARANTEE_REGEX.test(responseText)) {
    warnings.push("Response contains an unverified exam-guarantee claim.");
  }
  if (responseText.trim().length < 20) {
    warnings.push("Response is unusually short and may not address the student's question.");
  }

  let badge: QualityEvaluation["badge"] = "guidance";
  if (mathCheck.status === "discrepancy" || warnings.length > 0) {
    badge = "check_steps";
  } else if (mathCheck.status === "verified") {
    badge = "verified";
  } else if (agentType === "problem_solver") {
    badge = "guidance";
  }

  return { mathCheck, warnings, badge };
}
