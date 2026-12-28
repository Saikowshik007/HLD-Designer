import type { DesignElement } from '@/types';

export interface Point { x: number; y: number }

type Anchor = NonNullable<DesignElement['startAnchor']>;

export function itemSize(item: Pick<DesignElement, 'type' | 'width' | 'height' | 'radius'>) {
  const diameter = item.type === 'circle' ? 2 * (item.radius ?? 50) : undefined;
  return {
    width: item.width ?? diameter ?? (item.type === 'sticky-note' ? 200 : 140),
    height: item.height ?? diameter ?? (item.type === 'sticky-note' ? 150 : 72),
  };
}

function anchorPoint(item: DesignElement, side: Anchor): Point {
  const { width, height } = itemSize(item);
  return {
    x: item.x + (side === 'left' ? 0 : side === 'right' ? width : width / 2),
    y: item.y + (side === 'top' ? 0 : side === 'bottom' ? height : height / 2),
  };
}

export function nearestAnchor(item: DesignElement, point: Point): Anchor {
  const { width, height } = itemSize(item);
  const x = (point.x - item.x) / width - 0.5;
  const y = (point.y - item.y) / height - 0.5;
  if (Math.abs(x) > Math.abs(y)) return x < 0 ? 'left' : 'right';
  return y < 0 ? 'top' : 'bottom';
}

export function connectorPoints(element: DesignElement, items: ReadonlyMap<string, DesignElement>) {
  const source = element.startElementId ? items.get(element.startElementId) : undefined;
  const target = element.endElementId ? items.get(element.endElementId) : undefined;
  if (!source || !target) return element.points ?? [];
  const from = anchorPoint(source, element.startAnchor ?? 'right');
  const to = anchorPoint(target, element.endAnchor ?? 'left');
  return [from.x, from.y, to.x, to.y];
}

export function connectorMidpoint(points: number[]): Point {
  const segments = [];
  let halfLength = 0;
  for (let index = 2; index + 1 < points.length; index += 2) {
    const x = points[index - 2];
    const y = points[index - 1];
    const dx = points[index] - x;
    const dy = points[index + 1] - y;
    const length = Math.hypot(dx, dy);
    if (length === 0) continue;
    segments.push({ x, y, dx, dy, length });
    halfLength += length / 2;
  }
  for (const { x, y, dx, dy, length } of segments) {
    if (halfLength <= length) return { x: x + dx * halfLength / length, y: y + dy * halfLength / length };
    halfLength -= length;
  }
  return { x: points[0], y: points[1] };
}

export function draftConnector(source: DesignElement, anchor: Anchor, point: Point) {
  const from = anchorPoint(source, anchor);
  return [from.x, from.y, point.x, point.y];
}
