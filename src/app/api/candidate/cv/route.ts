import { NextRequest, NextResponse } from "next/server";
import { getOptionalVerifiedUserId } from "@/lib/customer-auth";
import { isAdminRequest } from "@/lib/admin-auth";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

const BUCKET = "candidate-cvs";
const MAX_CV_BYTES = 5 * 1024 * 1024; // 5 MiB
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "cv.pdf";
}

export async function POST(req: NextRequest) {
  const requestUrl = new URL(req.url);
  const origin = req.headers.get("origin");
  if (!origin || origin !== requestUrl.origin) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const userId = await getOptionalVerifiedUserId();
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach a PDF or Word document." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    if (file.size <= 0 || file.size > MAX_CV_BYTES) {
      return NextResponse.json(
        { error: "CV file must be between 1 byte and 5 MB." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only PDF, DOC, and DOCX files are supported." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const safeName = sanitizeFilename(file.name);
    const storagePath = `${userId}/${crypto.randomUUID()}-${safeName}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const { data: existingProfile } = await supabaseAdmin
      .from("candidate_profiles")
      .select("cv_storage_path")
      .eq("user_id", userId)
      .maybeSingle();

    const { error: uploadError } = await supabaseAdmin.storage
      .from(BUCKET)
      .upload(storagePath, bytes, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("CV upload error:", uploadError.message);
      return NextResponse.json(
        { error: "Failed to upload CV. Ensure storage migration is applied." },
        { status: 500, headers: NO_STORE_HEADERS },
      );
    }

    const { error: dbError } = await supabaseAdmin
      .from("candidate_profiles")
      .upsert(
        {
          user_id: userId,
          cv_storage_path: storagePath,
          cv_filename: safeName,
        },
        { onConflict: "user_id" },
      );

    if (dbError) {
      await supabaseAdmin.storage.from(BUCKET).remove([storagePath]);
      return NextResponse.json(
        { error: "Failed to save CV reference." },
        { status: 500, headers: NO_STORE_HEADERS },
      );
    }

    if (existingProfile?.cv_storage_path) {
      await supabaseAdmin.storage
        .from(BUCKET)
        .remove([existingProfile.cv_storage_path]);
    }

    return NextResponse.json(
      { success: true, cvFilename: safeName },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    console.error("Unexpected CV upload error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred while uploading your CV." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const applicationId = searchParams.get("applicationId");

  let storagePath: string | null = null;
  let filename = "cv.pdf";

  if (applicationId) {
    // Employer or Admin viewing an applicant's CV
    const isAdmin = await isAdminRequest();
    const userId = await getOptionalVerifiedUserId();

    if (!isAdmin && !userId) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    const { data: appRow } = await supabaseAdmin
      .from("job_applications")
      .select("id, user_id, employer_id, cv_storage_path, cv_filename")
      .eq("id", applicationId)
      .maybeSingle();

    if (!appRow?.cv_storage_path) {
      return NextResponse.json(
        { error: "CV not found for this application." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }

    let authorized = isAdmin || appRow.user_id === userId;

    if (!authorized && userId && appRow.employer_id) {
      const { data: employer } = await supabaseAdmin
        .from("employers")
        .select("id")
        .eq("id", appRow.employer_id)
        .eq("owner_user_id", userId)
        .maybeSingle();
      authorized = Boolean(employer);
    }

    if (!authorized) {
      return NextResponse.json(
        { error: "Forbidden." },
        { status: 403, headers: NO_STORE_HEADERS },
      );
    }

    storagePath = appRow.cv_storage_path;
    filename = appRow.cv_filename || "cv.pdf";
  } else {
    // Candidate downloading their own CV
    const userId = await getOptionalVerifiedUserId();
    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401, headers: NO_STORE_HEADERS },
      );
    }

    const { data: profile } = await supabaseAdmin
      .from("candidate_profiles")
      .select("cv_storage_path, cv_filename")
      .eq("user_id", userId)
      .maybeSingle();

    if (!profile?.cv_storage_path) {
      return NextResponse.json(
        { error: "No CV uploaded." },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }

    storagePath = profile.cv_storage_path;
    filename = profile.cv_filename || "cv.pdf";
  }

  if (!storagePath) {
    return NextResponse.json(
      { error: "No CV found." },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const { data: signed, error: signError } = await supabaseAdmin.storage
    .from(BUCKET)
    .createSignedUrl(storagePath, 60, { download: filename });

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Unable to generate download link." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }

  return NextResponse.json(
    { success: true, downloadUrl: signed.signedUrl, filename },
    { headers: NO_STORE_HEADERS },
  );
}

export async function DELETE(req: NextRequest) {
  const requestUrl = new URL(req.url);
  const origin = req.headers.get("origin");
  if (!origin || origin !== requestUrl.origin) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const userId = await getOptionalVerifiedUserId();
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const { data: profile } = await supabaseAdmin
    .from("candidate_profiles")
    .select("cv_storage_path")
    .eq("user_id", userId)
    .maybeSingle();

  if (profile?.cv_storage_path) {
    await supabaseAdmin.storage.from(BUCKET).remove([profile.cv_storage_path]);
  }

  await supabaseAdmin
    .from("candidate_profiles")
    .update({ cv_storage_path: null, cv_filename: null })
    .eq("user_id", userId);

  return NextResponse.json({ success: true }, { headers: NO_STORE_HEADERS });
}
