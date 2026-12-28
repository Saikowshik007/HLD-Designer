import { Group, Rect, Text } from 'react-konva';
import { noteCategories } from '@/data/noteCategories';
import type { DesignElement } from '@/types';
import { itemSize } from './boardGeometry';

const colors: Partial<Record<DesignElement['type'], string>> = {
  database: '#08766a',
  cylinder: '#08766a',
  cloud: '#5546a6',
  'server-stack': '#2b5f9e',
};

export function BoardItem({ item, selected, editing }: {
  item: DesignElement;
  selected: boolean;
  editing: boolean;
}) {
  const { width, height } = itemSize(item);
  const note = item.type === 'sticky-note' ? noteCategories[item.category ?? 'general'] : undefined;
  const ink = note?.ink ?? '#23344b';
  const accent = note?.stroke ?? item.stroke ?? colors[item.type] ?? '#49749f';
  const heading = note?.label;

  return (
    <Group id={item.id} x={item.x} y={item.y}>
      <Rect
        width={width}
        height={height}
        cornerRadius={9}
        fill={note?.fill ?? '#ffffff'}
        stroke={selected ? '#0879bd' : note?.stroke ?? '#bccbdc'}
        strokeWidth={selected ? 2.5 : 1}
        shadowColor="#23344b"
        shadowOpacity={selected ? 0.16 : 0.08}
        shadowBlur={selected ? 10 : 4}
        shadowOffsetY={2}
      />
      {heading ? (
        <Text x={12} y={10} width={width - 24} text={heading} fill={ink} fontSize={11} fontStyle="bold" listening={false} />
      ) : (
        <Rect x={9} y={11} width={4} height={height - 22} cornerRadius={2} fill={accent} listening={false} />
      )}
      {!editing && item.text && (
        <Text
          x={note ? 12 : 22}
          y={note ? 33 : 8}
          width={width - (note ? 24 : 32)}
          height={height - (note ? 43 : 16)}
          text={item.text}
          fontSize={item.fontSize ?? 14}
          fontStyle={note ? 'normal' : 'bold'}
          verticalAlign={note ? 'top' : 'middle'}
          fill={ink}
          ellipsis={!note}
          lineHeight={1.22}
          listening={false}
        />
      )}
    </Group>
  );
}
