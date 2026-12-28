import { Circle, Ellipse, Line, Path, Rect, Text } from 'react-konva';
import { noteCategories } from '@/data/noteCategories';
import type { DesignElement } from '@/types';
import { itemSize } from './boardGeometry';

const colors: Partial<Record<DesignElement['type'], { fill: string; accent: string }>> = {
  circle: { fill: '#eef2ff', accent: '#594ca8' },
  database: { fill: '#e5f8f2', accent: '#08766a' },
  cylinder: { fill: '#e5f8f2', accent: '#08766a' },
  cloud: { fill: '#eef2ff', accent: '#5546a6' },
  'server-stack': { fill: '#e8f1ff', accent: '#2b5f9e' },
  hexagon: { fill: '#e9f3fb', accent: '#295da2' },
  diamond: { fill: '#fff2df', accent: '#985823' },
  cube: { fill: '#f1ebff', accent: '#6949a1' },
};

export function BoardItem({ item, selected }: { item: DesignElement; selected: boolean }) {
  const { width, height } = itemSize(item);
  const note = item.type === 'sticky-note' ? noteCategories[item.category ?? 'general'] : undefined;
  const color = colors[item.type];
  const accent = note?.stroke ?? item.stroke ?? color?.accent ?? '#49749f';
  const paint = {
    fill: note?.fill ?? color?.fill ?? '#ffffff',
    stroke: selected ? '#0879bd' : accent,
    strokeWidth: selected ? 2.5 : 1.5,
    listening: false,
  };

  function drawBody() {
    switch (item.type) {
      case 'circle':
        return <Ellipse {...paint} x={width / 2} y={height / 2} radiusX={width / 2 - 1} radiusY={height / 2 - 1} />;
      case 'database':
      case 'cylinder': {
        const cap = Math.min(14, height * 0.16);
        return <>
          <Path {...paint} data={`M 1 ${cap} L 1 ${height - cap} A ${width / 2 - 1} ${cap - 1} 0 0 0 ${width - 1} ${height - cap} L ${width - 1} ${cap} Z`} />
          <Ellipse {...paint} fill="#f6fffb" x={width / 2} y={cap} radiusX={width / 2 - 1} radiusY={cap - 1} />
        </>;
      }
      case 'cloud':
        return <Path {...paint} strokeScaleEnabled={false} scaleX={width / 100} scaleY={height / 64}
          data="M 21 61 C 9 61 2 54 2 44 C 2 34 9 27 18 25 C 20 13 29 7 39 8 C 44 8 47 9 50 11 C 55 4 61 2 68 3 C 81 4 88 14 89 27 C 95 30 98 37 98 44 C 98 54 91 61 81 61 Z" />;
      case 'server-stack':
        return <>
          <Rect {...paint} x={7} y={1} width={width - 8} height={height - 11} cornerRadius={8} />
          <Rect {...paint} x={1} y={9} width={width - 8} height={height - 10} cornerRadius={8} />
          <Circle x={14} y={height / 2 + 4} radius={3} fill={accent} listening={false} />
        </>;
      case 'hexagon':
        return <Line {...paint} points={[width * 0.17, 1, width * 0.83, 1, width - 1, height / 2, width * 0.83, height - 1, width * 0.17, height - 1, 1, height / 2]}
          closed lineJoin="round" />;
      case 'diamond':
        return <Line {...paint} points={[width / 2, 1, width - 1, height / 2, width / 2, height - 1, 1, height / 2]}
          closed lineJoin="round" />;
      case 'cube':
        return <>
          <Line {...paint} points={[1, 15, 15, 1, width - 1, 1, width - 1, height - 15, width - 15, height - 1, 1, height - 1]}
            closed lineJoin="round" />
          <Line points={[1, 15, width - 15, 15, width - 1, 1, width - 15, 15, width - 15, height - 1]}
            stroke={accent} strokeWidth={1} opacity={0.45} listening={false} />
        </>;
      default:
        return <>
          <Rect {...paint} width={width} height={height} cornerRadius={9} shadowColor="#23344b"
            shadowOpacity={0.1} shadowBlur={4} shadowOffsetY={2} />
          {!note && <Rect x={9} y={11} width={4} height={height - 22} cornerRadius={2} fill={accent} listening={false} />}
        </>;
    }
  }

  const inset = item.type === 'diamond' ? width * 0.26
    : item.type === 'hexagon' || item.type === 'circle' || item.type === 'cloud' ? width * 0.17
    : 21;
  const textTop = note ? 33 : item.type === 'cloud' ? height * 0.31 : item.type === 'diamond' ? height * 0.29 : 14;
  const textHeight = note ? height - 43
    : item.type === 'diamond' ? height * 0.42
    : height - textTop - 9;

  return (
    <>
      <Rect width={width} height={height} fill="transparent" />
      {drawBody()}
      {note && (
        <Text x={12} y={10} width={width - 24} height={17} text={item.title || note.label} fill={note.ink}
          fontSize={12} fontStyle="bold" wrap="none" ellipsis listening={false} />
      )}
      {item.text && (
        <Text
          x={note ? 12 : inset}
          y={textTop}
          width={width - (note ? 24 : 2 * inset)}
          height={textHeight}
          text={item.text}
          fontSize={item.fontSize ?? (item.type === 'diamond' ? 12 : 14)}
          fontStyle={note ? 'normal' : 'bold'}
          align={note ? 'left' : 'center'}
          verticalAlign={note ? 'top' : 'middle'}
          fill={note?.ink ?? '#23344b'}
          ellipsis={!note}
          lineHeight={1.13}
          listening={false}
        />
      )}
    </>
  );
}
