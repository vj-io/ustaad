import { cookies } from "next/headers";
import { Role } from "./schemas";
import { apiError } from "./http";

export async function getRole(): Promise<Role> {
  const parsed = Role.safeParse((await cookies()).get("role")?.value);
  return parsed.success ? parsed.data : "trainee";
}

/** Server-side role check for supervisor-only actions. Returns an error response, or null when allowed. */
export async function requireRole(allowed: Role[]) {
  const role = await getRole();
  return allowed.includes(role) ? null : apiError(403, "forbidden", `Requires role: ${allowed.join(" or ")}`);
}

export const SUPERVISOR_NAME = "Demo supervisor (synthetic)";
export const DEMO_ORG = "Malwa Auto Components, Pithampur (synthetic)";
