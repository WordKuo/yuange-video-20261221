import type { SubtitlePosition, SubtitleLayout, TextAnchor } from "./types";
import { BODY_SUBTITLE_CENTER_Y, HOOK_SUBTITLE_CENTER_Y } from "./theme";

export type TextRole = "body" | "brush" | "chapter";
export type Anchor = { x: number; y: number };
export const FRAME_WIDTH = 1920;
export const FRAME_HEIGHT = 1080;

// All coordinates are visual centers in the 1920×1080 composition.
export function resolveTextPosition(
  role: TextRole,
  position?: SubtitlePosition,
  layout?: SubtitleLayout,
  legacyBrushY?: number,
  defaultBodyY = BODY_SUBTITLE_CENTER_Y,
): Anchor {
  const base: Anchor = {
    x: 960,
    y: role === "body" ? defaultBodyY : role === "brush" ? HOOK_SUBTITLE_CENTER_Y : 98,
  };
  const merge = (a: Anchor, b?: TextAnchor): Anchor => ({
    x: b?.x ?? a.x,
    y: b?.y ?? a.y,
  });
  let anchor = merge(base, layout?.[role]);
  if (role === "brush" && legacyBrushY !== undefined)
    anchor = { ...anchor, y: legacyBrushY };
  if (position === "center")
    return merge({ x: 960, y: HOOK_SUBTITLE_CENTER_Y }, role === "body" ? layout?.hook : undefined);
  if (position === "lower")
    return role === "body" ? merge({ x: 960, y: BODY_SUBTITLE_CENTER_Y }, layout?.body) : { x: 960, y: BODY_SUBTITLE_CENTER_Y };
  if (position === "upper")
    return { x: 960, y: role === "chapter" ? 98 : 240 };
  return merge(anchor, position);
}

// Keep the original 120 px margin on both sides even when the anchor moves.
export const availableLineWidth = (x: number) =>
  Math.max(0, 2 * (Math.min(x, FRAME_WIDTH - x) - 120));
export const availableBodySize = (y: number) =>
  Math.floor((Math.min(y, FRAME_HEIGHT - y) - 25) / 1.1);
