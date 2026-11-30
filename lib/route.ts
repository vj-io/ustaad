import { ZodError } from "zod";
import { DomainError } from "./data";
import { apiError } from "./http";
import { StoreConflict } from "./store";
import { BudgetExceeded } from "./models";

/** Maps thrown errors to {error:{code,message}} with the right status. */
export function handle(e: unknown) {
  if (e instanceof DomainError) return apiError(e.status, e.code, e.message);
  if (e instanceof ZodError) return apiError(400, "invalid_input", e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  if (e instanceof StoreConflict) return apiError(409, "conflict", "Record already exists and cannot be changed");
  if (e instanceof BudgetExceeded) return apiError(429, "budget_exceeded", e.message);
  if (e instanceof SyntaxError) return apiError(400, "invalid_json", "Body must be JSON");
  console.error(e);
  return apiError(500, "internal", "Couldn't complete the request, please retry");
}
