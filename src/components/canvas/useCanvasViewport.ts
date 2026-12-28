import { useEffect, useRef, useState } from 'react';
import type Konva from 'konva';

export function getCanvasInsertionPoint(layer: Konva.Layer | null) {
  const stage = layer?.getStage();
  if (!stage) return;
  return stage.getAbsoluteTransform().copy().invert().point({
    x: stage.width() / 3,
    y: stage.height() / 3,
  });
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
