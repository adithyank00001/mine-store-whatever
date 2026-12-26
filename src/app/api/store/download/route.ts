import { readFile } from "fs/promises";

import { NextResponse } from "next/server";

import { assertStoreDownloadRateLimits } from "@/lib/rate-limit";
import { getStoreDownloadForSlug } from "@/lib/store/download";
import { verifyStoreDodoPayment } from "@/lib/store/verify-dodo-payment";
import { ApiValidationError } from "@/lib/validation/errors";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await assertStoreDownloadRateLimits(request);

    const { searchParams } = new URL(request.url);
    const paymentId = searchParams.get("payment_id")?.trim();
    const sessionId =
      searchParams.get("session_id")?.trim() ||
      searchParams.get("checkout_session_id")?.trim();

    if (!paymentId && !sessionId) {
      return NextResponse.json(
        { ok: false, error: { message: "Missing payment verification ID." } },
        { status: 400 },
      );
    }

    const verification = await verifyStoreDodoPayment({
      paymentId,
      sessionId,
      status: "succeeded",
    });

    if (!verification.ok) {
      return NextResponse.json(
        { ok: false, error: { message: "Download not available." } },
        { status: 403 },
      );
    }

    const download = getStoreDownloadForSlug(verification.productSlug);
    if (!download) {
      return NextResponse.json(
        { ok: false, error: { message: "Download not available." } },
        { status: 404 },
      );
    }

    const file = await readFile(download.absolutePath);

    return new NextResponse(file, {
      status: 200,
      headers: {
        "Content-Type": download.contentType,
        "Content-Disposition": `attachment; filename="${download.fileName}"`,
        "Cache-Control": "no-store, max-age=0",
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[store/download]", error);
    if (error instanceof ApiValidationError) {
      return NextResponse.json(
        { ok: false, error: { message: error.message } },
        { status: error.status },
      );
    }

    return NextResponse.json(
      {
        ok: false,
        error: {
          message: "Download failed.",
        },
      },
      { status: 500 },
    );
  }
}
