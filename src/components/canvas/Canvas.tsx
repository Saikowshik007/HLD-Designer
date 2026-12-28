import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type Ref } from 'react';
import { Arrow, Layer, Stage } from 'react-konva';
import { Maximize, Minus, Plus } from 'lucide-react';
import type Konva from 'konva';
import type { DesignElement } from '@/types';
import { useCanvasStore } from '@/store/canvasStore';
import { BoardItem } from './BoardItem';
import { CanvasTextEditor } from './CanvasTextEditor';
import { connectorPoints, draftConnector, nearestAnchor, type Point } from './boardGeometry';

interface CanvasProps {
  diagramLayerRef: Ref<Konva.Layer>;
  width: number;
  height: number;
}

type Gesture = { pointerId: number; start: Point; moved: boolean } & (
  | { kind: 'pan'; origin: Point }
  | { kind: 'move'; item: DesignElement }
  | { kind: 'connect'; item: DesignElement; anchor: ReturnType<typeof nearestAnchor> }
  | { kind: 'select' }
);

const viewButton = 'rounded-md p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-700';
const minimumZoom = 0.1;
const maximumZoom = 2;

export function Canvas({ width, height, diagramLayerRef }: CanvasProps) {
  const { elements, selectedId, editingTextId, selectElement, editText, addElement, updateElement } = useCanvasStore();
  const stage = useRef<Konva.Stage>(null);
  const surface = useRef<HTMLDivElement>(null);
  const activeGesture = useRef<Gesture>();
  const lastPress = useRef<{ id: string; precedingId?: string; time: number; pointerType: string }>();
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
  const [moving, setMoving] = useState<{ id: string; position: Point }>();
  const [connection, setConnection] = useState<number[]>();
  const editor = elements.find((item) => item.id === editingTextId);
  const sideEditor = Boolean(editor && width >= 700);
  const editorWidth = sideEditor ? 272 : 0;
  const editorHeight = editor && !sideEditor ? Math.min(170, Math.floor(height * 0.45)) : 0;
  const boardWidth = width - editorWidth;
  const boardHeight = height - editorHeight;
  const center = { x: boardWidth / 2, y: boardHeight / 2 };

  function scaleAt(factor: number, anchor: Point) {
    setView((current) => {
      const zoom = Math.max(minimumZoom, Math.min(maximumZoom, current.zoom * factor));
      const ratio = zoom / current.zoom;
      return {
        zoom,
        x: anchor.x - (anchor.x - current.x) * ratio,
        y: anchor.y - (anchor.y - current.y) * ratio,
      };
    });
  }

  useEffect(() => {
    const board = surface.current;
    if (!board) return;
    function onWheel(event: WheelEvent) {
      if (!board || activeGesture.current) return;
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) {
        const bounds = board.getBoundingClientRect();
        scaleAt(event.deltaY < 0 ? 1.12 : 1 / 1.12, { x: event.clientX - bounds.left, y: event.clientY - bounds.top });
      } else {
        setView((current) => ({ ...current, x: current.x - event.deltaX, y: current.y - event.deltaY }));
      }
    }
    board.addEventListener('wheel', onWheel, { passive: false });
    return () => board.removeEventListener('wheel', onWheel);
  }, []);

  function fitBoard() {
    const canvas = stage.current;
    const layer = canvas?.getLayers()[0];
    if (!canvas || !layer || elements.length === 0) return;
    const bounds = layer.getClientRect({ relativeTo: canvas });
    const zoom = Math.min(1, Math.max(1, boardWidth - 48) / Math.max(1, bounds.width), Math.max(1, boardHeight - 72) / Math.max(1, bounds.height));
    setView({
      zoom,
      x: center.x - (bounds.x + bounds.width / 2) * zoom,
      y: center.y - 12 - (bounds.y + bounds.height / 2) * zoom,
    });
  }

  function pointOnSurface(event: MouseEvent<HTMLDivElement>): Point {
    const bounds = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  function pointOnBoard(point: Point): Point {
    return { x: (point.x - view.x) / view.zoom, y: (point.y - view.y) / view.zoom };
  }

  function hitItem(point: Point) {
    let node: Konva.Node | null | undefined = stage.current?.getIntersection(point);
    while (node && !node.id()) node = node.getParent();
    const id = node?.id();
    return id ? elements.find((item) => item.id === id) : undefined;
  }

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || activeGesture.current) return;
    const start = pointOnSurface(event);
    const item = hitItem(start);
    const base = { pointerId: event.pointerId, start, moved: false };
    if (!item) {
      activeGesture.current = { ...base, kind: 'pan', origin: { x: view.x, y: view.y } };
    } else if (item.type === 'connector') {
      activeGesture.current = { ...base, kind: 'select' };
    } else if ((event.ctrlKey || event.metaKey) && item.type !== 'sticky-note') {
      activeGesture.current = { ...base, kind: 'connect', item, anchor: nearestAnchor(item, pointOnBoard(start)) };
    } else {
      activeGesture.current = { ...base, kind: 'move', item };
    }
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    selectElement(item?.id ?? null);
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const gesture = activeGesture.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const point = pointOnSurface(event);
    const dx = point.x - gesture.start.x;
    const dy = point.y - gesture.start.y;
    if (!gesture.moved && Math.hypot(dx, dy) < 4) return;
    gesture.moved = true;
    if (gesture.kind === 'pan') {
      setView((current) => ({ ...current, x: gesture.origin.x + dx, y: gesture.origin.y + dy }));
    } else if (gesture.kind === 'move') {
      setMoving({ id: gesture.item.id, position: { x: gesture.item.x + dx / view.zoom, y: gesture.item.y + dy / view.zoom } });
    } else if (gesture.kind === 'connect') {
      setConnection(draftConnector(gesture.item, gesture.anchor, pointOnBoard(point)));
    }
  }

  function cancel(event: PointerEvent<HTMLDivElement>) {
    if (activeGesture.current?.pointerId !== event.pointerId) return;
    activeGesture.current = undefined;
    lastPress.current = undefined;
    setMoving(undefined);
    setConnection(undefined);
  }

  function finish(event: PointerEvent<HTMLDivElement>) {
    const gesture = activeGesture.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const point = pointOnSurface(event);
    const dx = point.x - gesture.start.x;
    const dy = point.y - gesture.start.y;
    const moved = gesture.moved || Math.hypot(dx, dy) >= 4;
    const previous = lastPress.current;
    cancel(event);

    if (gesture.kind === 'pan' && moved) {
      setView((current) => ({ ...current, x: gesture.origin.x + dx, y: gesture.origin.y + dy }));
    } else if (gesture.kind === 'move') {
      const { item } = gesture;
      if (moved) {
        updateElement(item.id, { x: item.x + dx / view.zoom, y: item.y + dy / view.zoom }, { bringToFront: true });
      } else if (event.pointerType !== 'mouse' && previous?.pointerType === event.pointerType &&
          previous.id === item.id && event.timeStamp - previous.time < 420) {
        editText(item.id);
      } else {
        lastPress.current = { id: item.id, precedingId: previous?.id, time: event.timeStamp, pointerType: event.pointerType };
      }
    } else if (gesture.kind === 'connect' && moved) {
      const target = hitItem(point);
      if (!target || target.id === gesture.item.id || target.type === 'connector' || target.type === 'sticky-note') return;
      const connector: DesignElement = {
        id: crypto.randomUUID(),
        type: 'connector',
        x: 0,
        y: 0,
        startElementId: gesture.item.id,
        endElementId: target.id,
        startAnchor: gesture.anchor,
        endAnchor: nearestAnchor(target, pointOnBoard(point)),
        stroke: '#526982',
        strokeWidth: 2,
      };
      addElement({ ...connector, points: connectorPoints(connector, new Map([
        [gesture.item.id, gesture.item],
        [target.id, target],
      ])) });
      selectElement(connector.id);
    }
  }

  function doubleClick(event: MouseEvent<HTMLDivElement>) {
    const item = hitItem(pointOnSurface(event));
    if (item && lastPress.current?.pointerType === 'mouse' &&
        lastPress.current.id === item.id && lastPress.current.precedingId === item.id) {
      lastPress.current = undefined;
      editText(item.id);
    }
  }

  const items = elements.filter((item) => item.type !== 'connector');
  const selected = items.find((item) => item.id === selectedId);
  const ordered = selected ? [...items.filter((item) => item !== selected), selected] : items;
  const visible = ordered.map((item) => moving?.id === item.id ? { ...item, ...moving.position } : item);
  const visibleById = new Map(visible.map((item) => [item.id, item]));
  const grid = 24 * view.zoom * Math.max(1, Math.ceil(12 / (24 * view.zoom)));

  return (
    <div className={`flex overflow-hidden ${sideEditor ? 'flex-row' : 'flex-col'}`} style={{ width, height }}>
      <div className="relative shrink-0 overflow-hidden bg-slate-50 [--board-dot:#cad5e2] dark:bg-slate-950 dark:[--board-dot:#35465c]"
        style={{
          width: boardWidth,
          height: boardHeight,
          backgroundImage: 'radial-gradient(circle, var(--board-dot) 1px, transparent 1px)',
          backgroundSize: `${grid}px ${grid}px`,
          backgroundPosition: `${view.x}px ${view.y}px`,
        }}
      >
        <div
          ref={surface}
          role="group"
          tabIndex={0}
          aria-label="Design board"
          className="touch-none outline-none"
          onPointerDown={begin}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onDoubleClick={doubleClick}
        >
          <Stage ref={stage} width={boardWidth} height={boardHeight} x={view.x} y={view.y} scaleX={view.zoom} scaleY={view.zoom}>
            <Layer ref={diagramLayerRef}>
              {elements.filter((item) => item.type === 'connector').map((item) => {
                const points = connectorPoints(item, visibleById);
                if (points.length < 4) return null;
                const active = selectedId === item.id;
                return <Arrow key={item.id} id={item.id} points={points} stroke={active ? '#0879bd' : item.stroke ?? '#526982'}
                  fill={active ? '#0879bd' : item.stroke ?? '#526982'} strokeWidth={active ? 3 : item.strokeWidth ?? 2} hitStrokeWidth={16} />;
              })}
              {visible.map((item) => <BoardItem key={item.id} item={item} selected={item.id === selectedId} />)}
              {connection && <Arrow points={connection} stroke="#0879bd" fill="#0879bd" strokeWidth={2} dash={[6, 4]} listening={false} />}
            </Layer>
          </Stage>
        </div>
        <div role="group" aria-label="Canvas view" className="absolute bottom-3 right-3 flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <button className={viewButton} aria-label="Zoom out" title="Zoom out" disabled={view.zoom <= minimumZoom} onClick={() => scaleAt(1 / 1.15, center)}>
            <Minus aria-hidden="true" className="h-4 w-4" />
          </button>
          <span className="min-w-12 text-center text-xs tabular-nums text-slate-700 dark:text-slate-200">{Math.round(view.zoom * 100)}%</span>
          <button className={viewButton} aria-label="Zoom in" title="Zoom in" disabled={view.zoom >= maximumZoom} onClick={() => scaleAt(1.15, center)}>
            <Plus aria-hidden="true" className="h-4 w-4" />
          </button>
          <button className={viewButton} aria-label="Fit to board" title="Fit to board" disabled={elements.length === 0} onClick={fitBoard}>
            <Maximize aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </div>
      {editor && (
        <div
          className={`shrink-0 overflow-y-auto border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 ${sideEditor ? 'border-l' : 'border-t'}`}
          style={{ width: sideEditor ? editorWidth : width, height: sideEditor ? height : editorHeight }}
        >
          <CanvasTextEditor
            key={editor.id}
            element={editor}
            onFinish={(changes) => {
              if (useCanvasStore.getState().editingTextId !== editor.id) return;
              if (changes && (changes.text !== (editor.text ?? '') ||
                  (changes.category !== undefined && changes.category !== (editor.category ?? 'general')))) {
                updateElement(editor.id, changes);
              }
              editText(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
