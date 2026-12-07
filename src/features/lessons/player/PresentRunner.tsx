"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { Badge } from "@/components/ui-v2";
import { apiPost, apiSend } from "@/lib/api";
import type { BoardStrokes } from "../board/Board";
import type { Stroke } from "../board/geometry";
import type { AnswerResult, AttemptView, PlayerPage, PlayerView } from "../types";
import { LessonPlayer, type PlayerAdapter } from "./LessonPlayer";

export type PresentData = {
  id: string;
  title: string;
  topicId: string;
  source: "published" | "draft";
  hasPublished: boolean;
  draftAhead: boolean;
  pages: PlayerPage[];
  notes: Record<string, string>;
  board: BoardStrokes;
};

/**
 * Ustoz darsni sinfda (proyektor/ekranda) ko'rsatadi: hamma sahifa ochiq, javoblar tekshiriladi lekin saqlanmaydi,
 * doska yozuvlari har sahifa uchun serverga saqlanadi (keyingi safar shu darsni ochganda turadi).
 */
export function PresentRunner({ data }: { data: PresentData }) {
  const t = useTranslations("staff.editor.presentMode");
  const router = useRouter();
  const { initial, adapter } = useMemo(() => {
    const attempts: Record<string, AttemptView> = {};
    const view = (): PlayerView => ({
      lesson: { id: data.id, title: data.title, topicId: data.topicId },
      totalPages: data.pages.length,
      unlocked: data.pages.length,
      allDone: true,
      completed: false,
      pages: data.pages,
      attempts: { ...attempts },
    });
    const adapter: PlayerAdapter = {
      async answer(blockId, payload) {
        const r = await apiPost<AnswerResult>(`/staff/lessons/${data.id}/preview/answer`, { blockId, payload, source: data.source });
        if (!r.ok) return null;
        const prev = attempts[blockId];
        attempts[blockId] = { correct: r.data.correct, everCorrect: r.data.correct || !!prev?.everCorrect, tries: (prev?.tries ?? 0) + 1, response: payload };
        return { result: r.data, view: view() };
      },
      async complete() {
        return { ok: true };
      },
    };
    return { initial: view(), adapter };
  }, [data]);

  const onSaveBoard = async (pageId: string, strokes: Stroke[]) => (await apiSend("PUT", `/staff/lessons/${data.id}/board/${encodeURIComponent(pageId)}`, { strokes })).ok;

  const badge = (
    <span className="flex flex-wrap items-center gap-2">
      <Badge tone="brand" icon="present">
        {t("badge")}
      </Badge>
      <Badge tone={data.source === "published" && !data.draftAhead ? "success" : "warning"}>
        {data.source === "published" ? (data.draftAhead ? t("pubAhead") : t("pub")) : t("draft")}
      </Badge>
    </span>
  );

  return (
    <LessonPlayer
      initial={initial}
      adapter={adapter}
      backHref={`/teacher/lessons/${data.id}`}
      onBack={() => router.push(`/teacher/lessons/${data.id}`)}
      preview
      presenter={{ notes: data.notes, board: data.board, onSaveBoard, badge, backLabel: t("back") }}
    />
  );
}
