import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import type { Member } from "@/types/member";

export function parseVerificationKey(raw: string): {
  year: string;
  phoneSuffix: string;
} | null {
  const cleaned = raw.trim();
  // Accept formats like "1986-9539121237", "1986 9539121237", "1986-+919539121237"
  const match = /^(\d{4})[-\s]+([+\d\s-]+)$/.exec(cleaned);
  if (!match) return null;

  const year = match[1];
  const digits = match[2].replace(/\D/g, "");
  if (digits.length < 6) return null;

  const phoneSuffix = digits.length >= 10 ? digits.slice(-10) : digits;
  return { year, phoneSuffix };
}

function normalizePhone(phone: string | null | undefined): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export async function POST(request: Request) {
  try {
    const { key } = (await request.json()) as { key?: string };
    if (!key) {
      return NextResponse.json(
        { error: "Please enter your DOB Year and Phone Number (e.g. 1986-9539121237)" },
        { status: 400 }
      );
    }

    const parsed = parseVerificationKey(key);
    if (!parsed) {
      return NextResponse.json(
        {
          error:
            "ദയവായി ശരിയായ രീതിയിൽ നൽകുക: ജനനവർഷം-ഫോൺ നമ്പർ (Format: YYYY-PHONENUMBER, e.g. 1986-9539121237)",
        },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("members")
      .select("*")
      .gte("dob", `${parsed.year}-01-01`)
      .lte("dob", `${parsed.year}-12-31`);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const matches = ((data ?? []) as Member[]).filter(
      (m) =>
        normalizePhone(m.phone) === parsed.phoneSuffix ||
        normalizePhone(m.whatsapp) === parsed.phoneSuffix
    );

    return NextResponse.json({ members: matches });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lookup failed" },
      { status: 500 }
    );
  }
}
