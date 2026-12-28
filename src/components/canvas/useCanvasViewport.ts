import { useEffect, useRef, useState } from 'react';
import type Konva from 'konva';
import type { DesignElement } from '@/types';

export function getCanvasInsertionPoint(layer: Konva.Layer | null, component: Omit<DesignElement, 'id'>) {
  const stage = layer?.getStage();
  if (!layer || !stage) return;

  const inset = 16;
  const inverse = stage.getAbsoluteTransform().copy().invert();
  const start = inverse.point({ x: inset, y: inset });
  const end = inverse.point({ x: stage.width() - inset, y: stage.height() - inset });
  const preferred = inverse.point({ x: stage.width() / 3, y: stage.height() / 3 });
  const width = component.width ?? 2 * (component.radius ?? 60);
  const height = component.height ?? 2 * (component.radius ?? 40);
  const maxX = Math.max(start.x, end.x - width);
  const maxY = Math.max(start.y, end.y - height);
  const anchor = {
    x: Math.max(start.x, Math.min(maxX, preferred.x)),
    y: Math.max(start.y, Math.min(maxY, preferred.y)),
  };
  const occupied = layer.getChildren()
    .filter((node) => node.getClassName() === 'Group')
    .map((node) => node.getClientRect({ relativeTo: stage, skipShadow: true }));
  const gap = 12 / stage.scaleX();
  const step = 28 / stage.scaleX();

  function overlapAt(x: number, y: number) {
    return occupied.reduce((total, box) => {
      const xOverlap = Math.min(x + width + gap, box.x + box.width) - Math.max(x - gap, box.x);
      const yOverlap = Math.min(y + height + gap, box.y + box.height) - Math.max(y - gap, box.y);
      return total + Math.max(0, xOverlap) * Math.max(0, yOverlap);
    }, 0);
  }

  let best = anchor;
  let leastOverlap = overlapAt(anchor.x, anchor.y);
  if (leastOverlap === 0) return best;

  let nearest = 0;
  for (let y = start.y; y <= maxY; y += step) {
    for (let x = start.x; x <= maxX; x += step) {
      const overlap = overlapAt(x, y);
      const distance = Math.hypot(x - anchor.x, y - anchor.y);
      if (overlap < leastOverlap || (overlap === leastOverlap && distance < nearest)) {
        best = { x, y };
        leastOverlap = overlap;
        nearest = distance;
      }
    }
  }
  return best;
}

export function useCanvasViewport() {
  const container = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: Math.floor(entry.contentRect.width), height: Math.floor(entry.contentRect.height) });
    });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  return { container, size };
}
