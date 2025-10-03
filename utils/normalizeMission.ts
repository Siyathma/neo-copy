import { supabase } from "@/lib/supabaseClient";
import { MissionMeta } from "@/utils/queries";

export type NormalizedStep = {
  title?: string;
  text?: string;        // unified for instruction/description
  note?: string;
  image?: string;
  video?: string;       // YouTube video URL or video file path
  points?: number;
  mcq?: any;
  blocks?: any;
  tryThis?: any;
  whyItWorks?: any;
};

/**
 * Video Support for Mission Steps
 * 
 * For Mission 1 (id: "01"), the first 3 steps (index 0, 1, 2) will display YouTube videos instead of images.
 * 
 * To use videos in mission JSON:
 * 1. Add a "video" field to the step object with a YouTube URL, OR
 * 2. Add a YouTube URL to the "image" field (will be automatically detected for Mission 1 steps 1-3)
 * 
 * Supported YouTube URL formats:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * 
 * Example mission step JSON (preferred method):
 * {
 *   "title": "Step 1: Introduction",
 *   "instruction": "Watch this video to learn about...",
 *   "video": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
 *   "points": 10
 * }
 * 
 * Example mission step JSON (fallback method - for backward compatibility):
 * {
 *   "title": "Step 1: Introduction", 
 *   "instruction": "Watch this video to learn about...",
 *   "image": "https://youtu.be/dQw4w9WgXcQ",
 *   "points": 10
 * }
 * 
 * The system will automatically:
 * - Detect YouTube URLs in both "video" and "image" fields for Mission 1 steps 1-3
 * - Extract the video ID from YouTube URLs
 * - Embed the video using YouTube's iframe API
 * - Fall back to images for steps without videos
 * - Show error message for invalid YouTube URLs
 * - Prevent YouTube URLs from being loaded as images (which would cause errors)
 */

export type NormalizedMission = {
  id: string;               // "01"
  title: string;
  missionDescription: string;
  layout: "StandardMissionLayout" | "BlocklySplitLayout";
  missionPageImage?: string;
  intro: {
    timeAllocated: string;
    image?: string;
    description?: string;
    learn_before_you_code?: (string | { topic?: string; explanation?: string })[];
    requirements?: (string | { topic?: string; name?: string; item?: string })[];
  };
  steps: NormalizedStep[];
  overlays: any[];
  order_no?: number;
  totalPoints: number;      // Total points from all steps
  isUnlocked?: boolean;     // Whether this mission is unlocked for the user
  completed?: boolean;      // Whether this mission has been completed by the user
  report_card?: (string | { task?: string; points?: number })[]; // Report card items for congrats card
  learning_outcomes?: string[]; // Learning outcomes for congrats card
};

/** Build a storage public URL under: <bucket>/<prefix>/images/<file> */
function storagePublicUrl(
  bucket?: string | null,
  prefix?: string | null,
  file?: string | null
): string | undefined {
  if (!bucket || !prefix || !file) return undefined;
  const safePrefix = prefix.endsWith("/") ? prefix : `${prefix}/`;
  const path = `${safePrefix}images/${file}`;
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data?.publicUrl;
}

function isHttp(u?: string) {
  return !!u && /^https?:\/\//i.test(u);
}

function resolveMissionImage(raw?: string, meta?: MissionMeta): string | undefined {
  if (!raw) return undefined;
  if (isHttp(raw)) return raw;           // already absolute
  if (raw.startsWith("/")) return raw;   // public/ asset
  // treat as filename inside assets/images
  return storagePublicUrl(meta?.assets_bucket, meta?.assets_prefix, raw);
}

function resolveVideoUrl(raw?: string, meta?: MissionMeta): string | undefined {
  if (!raw) return undefined;
  if (isHttp(raw)) return raw;           // already absolute (YouTube URL, etc.)
  if (raw.startsWith("/")) return raw;   // public/ asset
  // treat as filename inside assets/videos
  return storagePublicUrl(meta?.assets_bucket, meta?.assets_prefix, raw);
}

/** UID rule: 1–2 standard, >=3 blockly unless JSON overrides */
function pickLayoutByUid(uid: string): "StandardMissionLayout" | "BlocklySplitLayout" {
  // Extract numeric part from mission ID (e.g., "M3" -> 3, "01" -> 1)
  const n = parseInt(uid.replace(/\D/g, '')) || 0;
  if (n >= 3) return "BlocklySplitLayout";
  return "StandardMissionLayout";
}

/** Normalize our JSON structure into the UI-facing type. */
export function normalizeMissionFromJson(meta: MissionMeta, json: any): NormalizedMission {
  const {
    mission_uid,
    title: metaTitle,
    description: metaDesc,
    order_no,
  } = meta;

  console.log(`🎯 [normalizeMission] Mission ${mission_uid} JSON data:`, {
    jsonTitle: json?.title,
    jsonMissionTitle: json?.mission_title,
    jsonName: json?.name,
    jsonDescription: json?.description,
    jsonMissionDescription: json?.mission_description,
    jsonSummary: json?.summary,
    jsonIntroText: json?.intro_text,
    metaTitle,
    metaDesc
  });

  const layout: "StandardMissionLayout" | "BlocklySplitLayout" =
    json?.layout === "BlocklySplitLayout" || json?.layout === "StandardMissionLayout"
      ? json.layout
      : pickLayoutByUid(mission_uid);

  const steps: NormalizedStep[] = Array.isArray(json?.steps)
    ? json.steps.map((s: any, idx: number) => ({
        title: s?.title ?? `Step ${idx + 1}`,
        text: s?.instruction ?? s?.description ?? "",
        note: s?.note ?? "",
        image: resolveMissionImage(s?.image, meta),
        video: s?.video ? resolveVideoUrl(s?.video, meta) : undefined,
        points: s?.points,
        mcq: s?.mcq,
        blocks: s?.blocks,
        tryThis: s?.tryThis,
        whyItWorks: s?.whyItWorks,
      }))
    : [];

  const timeAllocated = json?.mission_time
    ? `${Math.max(1, Math.round((json.mission_time || 0) / 60))} mins`
    : (json?.intro?.timeAllocated || "15 mins");

  const totalPoints = steps.reduce((sum, step) => sum + (step.points || 0), 0);

  return {
    id: mission_uid,
    layout,
    title: json?.title ?? json?.mission_title ?? json?.name ?? metaTitle ?? `Mission ${mission_uid}`,
    missionDescription: json?.description ?? json?.mission_description ?? json?.summary ?? json?.intro_text ?? metaDesc ?? `Mission ${mission_uid}`,
    missionPageImage: resolveMissionImage(
      json?.missionPageImage ?? json?.mission_page_image ?? json?.cover_image ?? "missions_page_image.png",
      meta
    ),
    intro: {
      timeAllocated,
      image: resolveMissionImage(json?.intro?.image, meta),
      description: json?.intro?.description ?? json?.intro_description,
      learn_before_you_code: Array.isArray(json?.learn_before_you_code) ? json.learn_before_you_code : undefined,
      requirements: Array.isArray(json?.requirements) ? json.requirements : undefined,
    },
    steps,
    overlays: Array.isArray(json?.overlays) ? json.overlays : [],
    order_no,
    totalPoints,
    report_card: Array.isArray(json?.report_card) ? json.report_card : undefined,
    learning_outcomes: Array.isArray(json?.learning_outcomes) ? json.learning_outcomes : undefined,
  };
}
