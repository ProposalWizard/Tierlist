import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { canTest, readRoleSure, type RoleClient } from "@/lib/roles";

/**
 * Who is signed in: { isAdmin, isTester }. isAdmin is exactly the old answer;
 * isTester (added 5 Oct 2026, tester access) is true for testers AND admins.
 * `sure` is false when this is not a real "no": no login was seen (it may just
 * be out of date) or the roles could not be read. lib/adminAnswer.ts asks again.
 */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ isAdmin: false, isTester: false, sure: false });
  const { role, sure } = await readRoleSure(createServiceClient() as unknown as RoleClient, user.id);
  return NextResponse.json({ isAdmin: role === "admin", isTester: canTest(role), sure });
}
