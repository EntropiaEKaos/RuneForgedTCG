import { redirect } from "next/navigation";
import { getStudioPageSession } from "@/lib/admin-studio-page-access";
import { studioLandingForRole } from "@/lib/admin-studio-access";
import AuditClient from "./AuditClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Auditoria | FORGED" };
export default async function AuditPage() {
  const actor = await getStudioPageSession("/admin/studio/audit");
  if (!actor) redirect("/admin/studio");
  if (actor.role !== "admin") redirect(studioLandingForRole(actor.role));
  return <AuditClient />;
}
