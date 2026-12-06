import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { parseVerificationKey } from "../lookup/route";
import type { Member } from "@/types/member";

function normalizePhone(phone: string | null | undefined): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      verificationKey?: string;
      updates?: Record<string, unknown>;
    };

    if (!body.verificationKey || !body.updates) {
      return NextResponse.json(
        { error: "Verification key and updates are required" },
        { status: 400 }
      );
    }

    const parsed = parseVerificationKey(body.verificationKey);
    if (!parsed) {
      return NextResponse.json(
        { error: "Invalid verification key" },
        { status: 401 }
      );
    }

    const supabase = createAdminClient();
    const { data: existing, error: fetchError } = await supabase
      .from("members")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    const existingMember = existing as Member;
    const dobYear = (existingMember.dob ?? "").slice(0, 4);
    const phoneMatches =
      normalizePhone(existingMember.phone) === parsed.phoneSuffix ||
      normalizePhone(existingMember.whatsapp) === parsed.phoneSuffix;

    if (dobYear !== parsed.year || !phoneMatches) {
      return NextResponse.json(
        { error: "Unauthorized to edit this record" },
        { status: 403 }
      );
    }

    // Strictly whitelist member-editable fields (cannot alter status, membership_id, validity_date)
    const allowedFields = [
      "full_name",
      "fathers_name",
      "photo_url",
      "dob",
      "blood_group",
      "marital_status",
      "wife_name",
      "children_count",
      "children_details",
      "nominee_name",
      "nominee_relation",
      "nominee_phone",
      "varis_count",
      "varis_details",
      "phone",
      "whatsapp",
      "email",
      "islamic_qualification",
      "general_education",
      "profession",
      "residence_type",
      "current_region",
      "current_address",
      "house_name",
      "place_po",
      "post_office",
      "district",
      "pincode",
      "house_status",
      "shaikhuna_connection",
      "shaikhuna_lineage",
      "study_from_year",
      "study_to_year",
      "subscription_amount",
    ];

    const sanitized: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if (field in body.updates) {
        sanitized[field] = body.updates[field];
      }
    }

    const { data: updated, error: updateError } = await supabase
      .from("members")
      .update(sanitized)
      .eq("id", id)
      .select()
      .single();

    if (updateError) {
      if (updateError.code === "23505") {
        return NextResponse.json(
          {
            error:
              "ഈ മൊബൈൽ നമ്പർ മറ്റൊരു അംഗത്തിനായി ഇതിനകം ഉപയോഗിച്ചിട്ടുണ്ട്. (This phone number is already used by another member.)",
          },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ member: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save changes" },
      { status: 500 }
    );
  }
}
