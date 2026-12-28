import { Group, Rect, Text } from 'react-konva';
import type { DesignElement } from '@/types';
import { noteCategories } from '@/data/noteCategories';

interface StickyNoteProps {
  element: DesignElement;
  isSelected: boolean;
  isEditing: boolean;
  onSelect: () => void;
  onTouchSelect: () => void;
  onMove: (position: { x: number; y: number }) => void;
  onEdit: () => void;
}

export const StickyNote = ({ element, isSelected, isEditing, onSelect, onTouchSelect, onMove, onEdit }: StickyNoteProps) => {
  const width = element.width || 200;
  const height = element.height || 150;
  const { label, fill, stroke, ink } = noteCategories[element.category ?? 'general'];

  return (
    <Group
      x={element.x}
      y={element.y}
      draggable={!isEditing}
      onClick={(e) => {
        e.cancelBubble = true;
        onSelect();
      }}
      onMouseDown={(e) => {
        e.cancelBubble = true;
      }}
      onTouchStart={(e) => {
        e.cancelBubble = true;
      }}
      onTap={(e) => {
        e.evt.preventDefault();
        e.cancelBubble = true;
        onTouchSelect();
      }}
      onDragStart={onSelect}
      onDragEnd={(e) => {
        e.cancelBubble = true;
        onMove(e.currentTarget.position());
      }}
      onDblClick={(e) => {
        e.cancelBubble = true;
        onEdit();
      }}
    >
      <Rect
        width={width}
        height={height}
        fill={fill}
        stroke={isSelected ? '#2563eb' : stroke}
        strokeWidth={isSelected ? 3 : 2}
        cornerRadius={7}
        shadowColor="#0f172a"
        shadowBlur={5}
        shadowOffset={{ x: 2, y: 2 }}
        shadowOpacity={0.12}
      />

      {/* Category label */}
      <Text
        x={12}
        y={10}
        width={width - 24}
        text={label}
        fontSize={11}
        fontStyle="bold"
        fill={ink}
        listening={false}
      />

      {/* Content text */}
      {!isEditing && element.text && (
        <Text
          x={12}
          y={32}
          width={width - 24}
          height={height - 40}
          text={element.text}
          fontSize={element.fontSize || 14}
          fill="#1e293b"
          lineHeight={1.25}
          wrap="word"
          align="left"
          verticalAlign="top"
          listening={false}
        />
      )}
    </Group>
  );
};
