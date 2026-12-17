import { NextResponse } from "next/server";
import { createAdminClient, requireAdmin } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { firstMemberId, secondMemberId } = (await request.json()) as {
      firstMemberId?: string;
      secondMemberId?: string;
    };

    if (!firstMemberId || !secondMemberId) {
      return NextResponse.json(
        { error: "Both member IDs are required." },
        { status: 400 }
      );
    }

    if (firstMemberId === secondMemberId) {
      return NextResponse.json(
        { error: "Please select two different members to swap." },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    const { data: members, error: fetchError } = await supabase
      .from("members")
      .select("id, full_name, membership_id, status")
      .in("id", [firstMemberId, secondMemberId]);

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }

    if (!members || members.length !== 2) {
      return NextResponse.json(
        { error: "One or both selected members could not be found." },
        { status: 404 }
      );
    }

    const first = members.find((m) => m.id === firstMemberId);
    const second = members.find((m) => m.id === secondMemberId);

    if (!first || !second) {
      return NextResponse.json(
        { error: "Could not resolve both selected members." },
        { status: 404 }
      );
    }

    if (first.status !== "approved" || second.status !== "approved") {
      return NextResponse.json(
        { error: "Only approved members can have their Membership IDs swapped." },
        { status: 400 }
      );
    }

    if (!first.membership_id || !second.membership_id) {
      return NextResponse.json(
        { error: "Both members must already have an assigned Membership ID." },
        { status: 400 }
      );
    }

    const firstCode = first.membership_id;
    const secondCode = second.membership_id;
    const tempCode = `TEMP-SWAP-${Date.now()}`;

    // Step 1: Move first member to a temporary unique ID
    const { error: step1Error } = await supabase
      .from("members")
      .update({ membership_id: tempCode })
      .eq("id", first.id);

    if (step1Error) {
      return NextResponse.json({ error: step1Error.message }, { status: 500 });
    }

    // Step 2: Assign first member's original ID to second member
    const { error: step2Error } = await supabase
      .from("members")
      .update({ membership_id: firstCode })
      .eq("id", second.id);

    if (step2Error) {
      // Rollback step 1
      await supabase
        .from("members")
        .update({ membership_id: firstCode })
        .eq("id", first.id);
      return NextResponse.json({ error: step2Error.message }, { status: 500 });
    }

    // Step 3: Assign second member's original ID to first member
    const { error: step3Error } = await supabase
      .from("members")
      .update({ membership_id: secondCode })
      .eq("id", first.id);

    if (step3Error) {
      // Rollback step 2 and step 1
      await supabase
        .from("members")
        .update({ membership_id: secondCode })
        .eq("id", second.id);
      await supabase
        .from("members")
        .update({ membership_id: firstCode })
        .eq("id", first.id);
      return NextResponse.json({ error: step3Error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      swapped: {
        first: { id: first.id, full_name: first.full_name, oldId: firstCode, newId: secondCode },
        second: { id: second.id, full_name: second.full_name, oldId: secondCode, newId: firstCode },
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to swap membership IDs.",
      },
      { status: 500 }
    );
  }
}
