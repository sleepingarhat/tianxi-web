export type SearchViewport = { width: number; height: number; offsetTop: number; offsetLeft: number };
export type SearchAnchor = { left: number; top: number; width: number; height: number };

/** Keep the full search controls in the visible viewport, including with a keyboard. */
export function searchPanelPosition(anchor: SearchAnchor, view: SearchViewport) {
  const margin = 8;
  const gap = 12;
  const width = Math.min(380, Math.max(0, view.width - margin * 2));
  const minLeft = view.offsetLeft + margin;
  const maxLeft = view.offsetLeft + view.width - margin - width;
  const leftAligned = anchor.left + anchor.width / 2 < view.offsetLeft + view.width / 2;
  const left = Math.max(minLeft, Math.min(maxLeft, leftAligned ? anchor.left : anchor.left + anchor.width - width));
  const minTop = view.offsetTop + margin;
  const maxBottom = view.offsetTop + view.height - margin;
  const above = Math.max(0, anchor.top - gap - minTop);
  const below = Math.max(0, maxBottom - anchor.top - anchor.height - gap);
  const placeAbove = above >= 180 || above >= below;
  const available = placeAbove ? above : below;
  const maxHeight = Math.min(520, Math.max(0, view.height - margin * 2), available >= 180 ? available : Math.max(0, view.height - margin * 2));
  const ideal = placeAbove ? anchor.top - gap - maxHeight : anchor.top + anchor.height + gap;
  const top = Math.max(minTop, Math.min(maxBottom - maxHeight, ideal));
  return { left, top, width, maxHeight };
}