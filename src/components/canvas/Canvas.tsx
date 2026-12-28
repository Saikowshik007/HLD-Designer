import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Arrow, Group, Label, Layer, Rect, Stage, Tag, Text, Transformer } from 'react-konva';
import { Maximize, Minus, Plus } from 'lucide-react';
import type Konva from 'konva';
import type { DesignElement } from '@/types';
import { useCanvasStore } from '@/store/canvasStore';
import { BoardItem } from './BoardItem';
import { CanvasTextEditor } from './CanvasTextEditor';
import { connectorMidpoint, connectorPoints, draftConnector, itemSize, nearestAnchor, type Point } from './boardGeometry';

interface CanvasProps {
  boardRef: RefObject<Konva.Group>;
  width: number;
  height: number;
}

type ConnectorDrag = {
  source: DesignElement;
  anchor: ReturnType<typeof nearestAnchor>;
  absolutePosition: Point;
};

const viewButton = 'rounded-md p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-700';
const minimumZoom = 0.1;
const maximumZoom = 2;
const minimumNoteWidth = 112;
const minimumNoteHeight = 88;

export function Canvas({ width, height, boardRef }: CanvasProps) {
  const { elements, selectedId, editingTextId, selectElement, editText, addElement, updateElement } = useCanvasStore();
  const stage = useRef<Konva.Stage>(null);
  const surface = useRef<HTMLDivElement>(null);
  const noteTransformer = useRef<Konva.Transformer>(null);
  const panOrigin = useRef<Point>();
  const connectorDrag = useRef<ConnectorDrag>();
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
  const [moving, setMoving] = useState<{ id: string; position: Point }>();
  const [connection, setConnection] = useState<number[]>();
  const editor = elements.find((item) => item.id === editingTextId);
  const selectedNote = elements.find((item) => item.id === selectedId && item.type === 'sticky-note');
  const noteId = selectedNote?.id;
  const noteWidth = selectedNote?.width;
  const noteHeight = selectedNote?.height;
  const sideEditor = Boolean(editor && width >= 700);
  const editorWidth = sideEditor ? 272 : 0;
  const editorHeight = editor && !sideEditor ? Math.min(170, Math.floor(height * 0.45)) : 0;
  const boardWidth = width - editorWidth;
  const boardHeight = height - editorHeight;
  const center = { x: boardWidth / 2, y: boardHeight / 2 };

  useLayoutEffect(() => {
    const transformer = noteTransformer.current;
    const note = noteId && boardRef.current?.findOne<Konva.Group>((node: Konva.Node) => node.id() === noteId);
    if (transformer && note) {
      transformer.nodes([note]);
      transformer.forceUpdate();
    }
  }, [boardRef, noteId, noteWidth, noteHeight]);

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

  function fitBoard() {
    const board = boardRef.current;
    if (!board || elements.length === 0) return;
    const bounds = board.getClientRect({ relativeTo: board });
    const zoom = Math.min(1, Math.max(1, boardWidth - 48) / Math.max(1, bounds.width), Math.max(1, boardHeight - 72) / Math.max(1, bounds.height));
    setView({
      zoom,
      x: center.x - (bounds.x + bounds.width / 2) * zoom,
      y: center.y - 12 - (bounds.y + bounds.height / 2) * zoom,
    });
  }

  function focusBoard() {
    surface.current?.focus({ preventScroll: true });
  }

  function textInteractions(id: string) {
    return {
      onMouseDown: focusBoard,
      onTouchStart: focusBoard,
      onClick: (event: Konva.KonvaEventObject<MouseEvent>) => {
        if (event.evt.detail === 2 && useCanvasStore.getState().selectedId === id) editText(id);
        else selectElement(id);
      },
      onTap: (event: Konva.KonvaEventObject<TouchEvent>) => {
        event.evt.preventDefault();
        selectElement(id);
      },
      onDblTap: (event: Konva.KonvaEventObject<TouchEvent>) => {
        event.evt.preventDefault();
        editText(id);
      },
    };
  }

  function pan(background: Konva.Rect) {
    const origin = panOrigin.current;
    if (!origin) return;
    const { x, y } = background.position();
    setView((current) => ({ ...current, x: origin.x + x, y: origin.y + y }));
  }

  function itemAtPointer() {
    const canvas = stage.current;
    const point = canvas?.getPointerPosition();
    if (!canvas || !point) return;
    let node: Konva.Node | null = canvas.getIntersection(point);
    while (node && !node.id()) node = node.getParent();
    const id = node?.id();
    return elements.find((item) => item.id === id);
  }

  function beginItemDrag(item: DesignElement, node: Konva.Group, event: MouseEvent | TouchEvent) {
    selectElement(item.id);
    if (item.type === 'sticky-note' || !(event.ctrlKey || event.metaKey)) return;
    const point = boardRef.current?.getRelativePointerPosition();
    if (!point) return;
    connectorDrag.current = { source: item, anchor: nearestAnchor(item, point), absolutePosition: node.absolutePosition() };
  }

  function moveItem(item: DesignElement, node: Konva.Group) {
    const drag = connectorDrag.current;
    if (!drag) {
      setMoving({ id: item.id, position: node.position() });
      return;
    }
    const point = boardRef.current?.getRelativePointerPosition();
    if (point) setConnection(draftConnector(drag.source, drag.anchor, point));
  }

  function finishItemDrag(item: DesignElement, node: Konva.Group) {
    const drag = connectorDrag.current;
    connectorDrag.current = undefined;
    setMoving(undefined);
    setConnection(undefined);
    if (!drag) {
      updateElement(item.id, node.position(), { bringToFront: true });
      return;
    }

    const target = itemAtPointer();
    const point = boardRef.current?.getRelativePointerPosition();
    if (!target || !point || target.id === item.id || target.type === 'connector' || target.type === 'sticky-note') return;
    const connector: DesignElement = {
      id: crypto.randomUUID(),
      type: 'connector',
      x: 0,
      y: 0,
      startElementId: item.id,
      endElementId: target.id,
      startAnchor: drag.anchor,
      endAnchor: nearestAnchor(target, point),
      stroke: '#526982',
      strokeWidth: 2,
    };
    addElement({ ...connector, points: connectorPoints(connector, new Map([
      [item.id, item],
      [target.id, target],
    ])) });
    selectElement(connector.id);
  }

  function resizeNote(item: DesignElement, node: Konva.Group) {
    const size = itemSize(item);
    const width = Math.max(minimumNoteWidth, Math.round(size.width * node.scaleX()));
    const height = Math.max(minimumNoteHeight, Math.round(size.height * node.scaleY()));
    node.scale({ x: 1, y: 1 });
    updateElement(item.id, { ...node.position(), width, height });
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
        >
          <Stage
            ref={stage}
            width={boardWidth}
            height={boardHeight}
            onWheel={(event) => {
              event.evt.preventDefault();
              const point = stage.current?.getPointerPosition();
              if ((event.evt.ctrlKey || event.evt.metaKey) && point) {
                scaleAt(event.evt.deltaY < 0 ? 1.12 : 1 / 1.12, point);
              } else {
                setView((current) => ({ ...current, x: current.x - event.evt.deltaX, y: current.y - event.evt.deltaY }));
              }
            }}
          >
            <Layer>
              <Rect
                width={boardWidth}
                height={boardHeight}
                fill="transparent"
                draggable
                onMouseDown={focusBoard}
                onTouchStart={focusBoard}
                onClick={() => selectElement(null)}
                onTap={(event) => {
                  event.evt.preventDefault();
                  selectElement(null);
                }}
                onDragStart={() => {
                  panOrigin.current = { x: view.x, y: view.y };
                  selectElement(null);
                }}
                onDragMove={(event) => pan(event.currentTarget as Konva.Rect)}
                onDragEnd={(event) => {
                  const background = event.currentTarget as Konva.Rect;
                  pan(background);
                  background.position({ x: 0, y: 0 });
                  panOrigin.current = undefined;
                }}
              />
              <Group ref={boardRef} x={view.x} y={view.y} scaleX={view.zoom} scaleY={view.zoom}>
                {elements.filter((item) => item.type === 'connector').map((item) => {
                  const points = connectorPoints(item, visibleById);
                  if (points.length < 4) return null;
                  const active = selectedId === item.id;
                  const label = item.text?.trim();
                  const midpoint = label ? connectorMidpoint(points) : undefined;
                  const stroke = active ? '#0879bd' : item.stroke ?? '#526982';
                  return (
                    <Group key={item.id} id={item.id} {...textInteractions(item.id)}>
                      <Arrow points={points} stroke={stroke} fill={stroke} strokeWidth={active ? 3 : item.strokeWidth ?? 2} hitStrokeWidth={16} />
                      {label && midpoint && <Label x={midpoint.x} y={midpoint.y - 2}>
                        <Tag fill={active ? '#e6f5fd' : '#f8fafc'} stroke={active ? stroke : '#99adc2'} strokeWidth={1}
                          cornerRadius={5} pointerDirection="down" pointerWidth={7} pointerHeight={4} />
                        <Text text={label} width={label.length > 28 ? 192 : undefined} align="center" padding={5}
                          fill="#20354d" fontSize={12} lineHeight={1.15} />
                      </Label>}
                    </Group>
                  );
                })}
                {visible.map((item) => (
                  <Group
                    key={item.id}
                    id={item.id}
                    x={item.x}
                    y={item.y}
                    draggable
                    dragBoundFunc={(position) => connectorDrag.current?.absolutePosition ?? position}
                    {...textInteractions(item.id)}
                    onDragStart={(event) => beginItemDrag(item, event.currentTarget as Konva.Group, event.evt)}
                    onDragMove={(event) => moveItem(item, event.currentTarget as Konva.Group)}
                    onDragEnd={(event) => finishItemDrag(item, event.currentTarget as Konva.Group)}
                    onTransformEnd={item.type === 'sticky-note' ? (event) => resizeNote(item, event.currentTarget as Konva.Group) : undefined}
                  >
                    <BoardItem item={item} selected={item.id === selectedId} />
                  </Group>
                ))}
                {connection && <Arrow points={connection} stroke="#0879bd" fill="#0879bd" strokeWidth={2} dash={[6, 4]} listening={false} />}
                {noteId && (
                  <Transformer
                    ref={noteTransformer}
                    enabledAnchors={['bottom-right']}
                    anchorSize={12 / view.zoom}
                    anchorCornerRadius={2 / view.zoom}
                    anchorStroke="#0879bd"
                    borderEnabled={false}
                    flipEnabled={false}
                    ignoreStroke
                    keepRatio={false}
                    rotateEnabled={false}
                    onTransformStart={focusBoard}
                    boundBoxFunc={(oldBox, newBox) => (
                      newBox.width < minimumNoteWidth * view.zoom || newBox.height < minimumNoteHeight * view.zoom
                        ? oldBox
                        : newBox
                    )}
                  />
                )}
              </Group>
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
                  (changes.title !== undefined && changes.title !== (editor.title ?? '')) ||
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
