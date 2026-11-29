import { NextRequest, NextResponse } from 'next/server';
import { and, eq, gt, gte, sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured, schema } from '@/db';
import { getThemeBySlug, THEMES } from '@/themes/registry';
import {
  buildWordTimestampsFromText,
  generateScenesWithGemini,
  isGeminiConfigured,
  isGroqConfigured,
  transcribeInMemoryWithGroq,
} from '@/lib/ai-pipeline';
import { getSandboxState } from '@/lib/sandbox-store';
import type { SpokenLanguage } from '@/lib/types';

const DEMO_VOUCHER_CODE = 'PG-DEMO1-2026A';

export async function POST(request: NextRequest) {
  try {
    const dbConfigured = isDatabaseConfigured();
    const groqConfigured = isGroqConfigured();
    const geminiConfigured = isGeminiConfigured();

    const formData = await request.formData();
    const audioEntry = formData.get('audio');
    const voucherCode = String(formData.get('voucherCode') ?? '')
      .trim()
      .toUpperCase();
    const themeSlug = String(formData.get('themeSlug') ?? 'roblox_bot').trim();
    const language = (String(formData.get('language') ?? 'id').trim() || 'id') as SpokenLanguage;
    const manualTranscript = String(formData.get('manualTranscript') ?? '').trim();
    const mode = String(formData.get('mode') ?? 'full_scenes') as
      | 'transcribe_only'
      | 'full_scenes';
    const rawDuration = Number(formData.get('audioDurationSec') ?? 0);

    if (!(audioEntry instanceof File)) {
      return NextResponse.json(
        { error: 'Audio file/recording is required (missing FormData "audio").' },
        { status: 400 }
      );
    }

    const themeExists = THEMES.some((t) => t.slug === themeSlug);
    if (!themeExists) {
      return NextResponse.json({ error: `Unknown themeSlug: ${themeSlug}` }, { status: 400 });
    }
    const theme = getThemeBySlug(themeSlug);

    const durationSec = Math.ceil(rawDuration);
    if (!Number.isFinite(durationSec) || durationSec < 3 || durationSec > 300) {
      return NextResponse.json(
        {
          error: `Audio duration (${rawDuration}s) must be between 3 seconds and 5 minutes (300 seconds).`,
        },
        { status: 400 }
      );
    }

    if (!/^PG-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(voucherCode)) {
      return NextResponse.json(
        { error: 'Please enter a valid voucher code (PG-XXXXX-XXXXX).' },
        { status: 400 }
      );
    }

    const db = dbConfigured ? getDb() : null;
    let voucherId = '';
    let remainingSeconds = 0;
    let didDeduct = false;

    if (db) {
      try {
        // Ensure PG-DEMO1-2026A always exists and stays usable in Neon demo mode
        if (voucherCode === DEMO_VOUCHER_CODE) {
          const demoExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
          await db
            .insert(schema.vouchers)
            .values({
              code: DEMO_VOUCHER_CODE,
              package_name: '30_MIN',
              initial_seconds: 1800,
              remaining_seconds: 1800,
              expires_at: demoExpiry,
              status: 'ACTIVE',
            })
            .onConflictDoNothing();
        }

        if (mode === 'full_scenes') {
          // Atomic credit check + deduction in a single conditional PostgreSQL UPDATE
          const updatedRows = await db
            .update(schema.vouchers)
            .set({
              remaining_seconds: sql`${schema.vouchers.remaining_seconds} - ${durationSec}`,
              status: sql`CASE WHEN ${schema.vouchers.remaining_seconds} - ${durationSec} <= 0 THEN 'DEPLETED' ELSE 'ACTIVE' END`,
            })
            .where(
              and(
                eq(schema.vouchers.code, voucherCode),
                eq(schema.vouchers.status, 'ACTIVE'),
                gt(schema.vouchers.expires_at, new Date()),
                gte(schema.vouchers.remaining_seconds, durationSec)
              )
            )
            .returning();

          if (updatedRows.length === 0) {
            const existing = await db
              .select()
              .from(schema.vouchers)
              .where(eq(schema.vouchers.code, voucherCode))
              .limit(1);

            if (existing.length === 0) {
              return NextResponse.json(
                { error: `Voucher ${voucherCode} not found in database.` },
                { status: 402 }
              );
            }
            const v = existing[0];
            if (v.expires_at <= new Date() || v.status === 'EXPIRED') {
              return NextResponse.json(
                { error: `Voucher ${voucherCode} has expired.` },
                { status: 402 }
              );
            }
            return NextResponse.json(
              {
                error: `Voucher ${voucherCode} has ${v.remaining_seconds}s remaining, but this audio needs ${durationSec}s.`,
              },
              { status: 402 }
            );
          }

          voucherId = updatedRows[0].id;
          remainingSeconds = Math.max(0, updatedRows[0].remaining_seconds);
          didDeduct = true;

          await db.insert(schema.usage_logs).values({
            voucher_id: voucherId,
            theme_slug: theme.slug,
            audio_duration_sec: durationSec,
            action_type: 'DEDUCT',
          });
        } else {
          const rows = await db
            .select()
            .from(schema.vouchers)
            .where(
              and(
                eq(schema.vouchers.code, voucherCode),
                eq(schema.vouchers.status, 'ACTIVE'),
                gt(schema.vouchers.expires_at, new Date()),
                gt(schema.vouchers.remaining_seconds, 0)
              )
            )
            .limit(1);

          if (rows.length === 0) {
            return NextResponse.json(
              { error: `Voucher ${voucherCode} is inactive, expired, or has 0 seconds left.` },
              { status: 402 }
            );
          }
          voucherId = rows[0].id;
          remainingSeconds = rows[0].remaining_seconds;
        }
      } catch (dbError) {
        const dbMsg = dbError instanceof Error ? dbError.message : String(dbError);
        console.error('[generate-scenes DB Error]', dbError);
        return NextResponse.json(
          {
            error: `Database query failed (DATABASE_URL=${dbConfigured ? 'configured' : 'missing'}): ${dbMsg}`,
          },
          { status: 500 }
        );
      }
    } else {
      // Sandbox Mode
      const state = getSandboxState();
      const v = state.vouchers.get(voucherCode);
      if (!v || v.status !== 'ACTIVE' || v.expires_at <= new Date()) {
        return NextResponse.json(
          { error: 'Voucher not found or expired. Try PG-DEMO1-2026A in sandbox mode.' },
          { status: 402 }
        );
      }

      if (mode === 'full_scenes') {
        if (v.remaining_seconds < durationSec) {
          return NextResponse.json(
            { error: 'Insufficient voucher seconds remaining for this audio.' },
            { status: 402 }
          );
        }
        v.remaining_seconds -= durationSec;
        if (v.remaining_seconds <= 0) {
          v.remaining_seconds = 0;
          v.status = 'DEPLETED';
        }
        didDeduct = true;
        state.usageLogs.push({
          id: crypto.randomUUID(),
          voucher_id: v.id,
          theme_slug: theme.slug,
          audio_duration_sec: durationSec,
          action_type: 'DEDUCT',
          created_at: new Date(),
        });
      }
      voucherId = v.id;
      remainingSeconds = v.remaining_seconds;
    }

    // In-memory AI pipeline wrapped with automatic refund on failure
    try {
      const fallbackText =
        language === 'en' ? theme.sampleLineEn : theme.sampleLineId;

      const transcription = await transcribeInMemoryWithGroq({
        audioFile: audioEntry,
        language,
        manualTranscript,
        durationSec,
        fallbackSampleText: fallbackText,
      });

      const finalWords =
        manualTranscript && transcription.words.length === 0
          ? buildWordTimestampsFromText(manualTranscript, durationSec)
          : transcription.words;

      if (mode === 'transcribe_only') {
        return NextResponse.json({
          mode,
          transcript: transcription.transcript,
          words: finalWords,
          scenes: [],
          audioDurationSec: durationSec,
          remainingSeconds,
          sandboxMode: transcription.sandboxMode,
        });
      }

      const sceneResult = await generateScenesWithGemini({
        theme,
        words: finalWords,
        transcript: transcription.transcript,
        durationSec,
      });

      return NextResponse.json({
        mode,
        transcript: transcription.transcript,
        words: finalWords,
        scenes: sceneResult.scenes,
        audioDurationSec: durationSec,
        remainingSeconds,
        sandboxMode: transcription.sandboxMode || sceneResult.sandboxMode,
      });
    } catch (aiError) {
      // Automatic credit refund if Groq or Gemini fails after deduction
      if (didDeduct) {
        if (db && voucherId) {
          const refundedRows = await db
            .update(schema.vouchers)
            .set({
              remaining_seconds: sql`${schema.vouchers.remaining_seconds} + ${durationSec}`,
              status: 'ACTIVE',
            })
            .where(eq(schema.vouchers.id, voucherId))
            .returning();

          remainingSeconds = refundedRows[0]?.remaining_seconds ?? remainingSeconds;

          await db.insert(schema.usage_logs).values({
            voucher_id: voucherId,
            theme_slug: theme.slug,
            audio_duration_sec: durationSec,
            action_type: 'REFUND_FAILED_AI',
          });
        } else {
          const state = getSandboxState();
          const v = state.vouchers.get(voucherCode);
          if (v) {
            v.remaining_seconds += durationSec;
            v.status = 'ACTIVE';
            remainingSeconds = v.remaining_seconds;
            state.usageLogs.push({
              id: crypto.randomUUID(),
              voucher_id: v.id,
              theme_slug: theme.slug,
              audio_duration_sec: durationSec,
              action_type: 'REFUND_FAILED_AI',
              created_at: new Date(),
            });
          }
        }
      }

      const message =
        aiError instanceof Error ? aiError.message : 'AI scene generation failed.';
      console.error('[generate-scenes AI Error]', {
        groqConfigured,
        geminiConfigured,
        themeSlug: theme.slug,
        message,
      });
      return NextResponse.json(
        {
          error: `AI pipeline error (Groq=${groqConfigured ? 'configured' : 'sandbox'}, Gemini=${geminiConfigured ? 'configured' : 'sandbox'}): ${message}. Your ${durationSec}s voucher credit has been automatically refunded.`,
          refunded: didDeduct,
          remainingSeconds,
        },
        { status: 502 }
      );
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to process audio.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

