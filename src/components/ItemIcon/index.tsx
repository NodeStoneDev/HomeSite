import type {ReactNode} from 'react';
import styles from './ItemIcon.module.css';

export type ItemName =
  | 'compass'
  | 'elytra'
  | 'pickaxe'
  | 'bookshelf'
  | 'anvil'
  | 'beacon'
  | 'command'
  | 'chest'
  | 'redstone';

type Props = {
  item: ItemName;
  className?: string;
};

/** 16x16 像素网格，按 Minecraft 物品轮廓逐格绘制，无描边和渐层。 */
const PIXELS: Record<ItemName, {colors: Record<string, string>; rows: string[]}> = {
  compass: {
    colors: {o: '#5b4636', s: '#c6c6c6', w: '#f2f2f2', r: '#c93c3c', d: '#8a8a8a'},
    rows: [
      '....oooo....',
      '...osssso...',
      '..oswrrwso..',
      '.oswrrrrwso.',
      '.oswrrrwddo.',
      '.oswrrwddso.',
      '.oswrwddwso.',
      '.oswwddwwso.',
      '..osdddso...',
      '...osssso...',
      '....oooo....',
    ],
  },
  elytra: {
    colors: {o: '#4a3527', b: '#7d5f46', l: '#a98460', h: '#d4b48c'},
    rows: [
      '..oo....oo..',
      '.oblo..olbo.',
      '.obllooollbo',
      '..obllhllbo.',
      '...obllhlo..',
      '....obhlbo..',
      '.....oblo...',
      '......oo....',
    ],
  },
  pickaxe: {
    colors: {o: '#4a3527', w: '#8b6a48', s: '#c6c6c6', l: '#e8e8e8'},
    rows: [
      '..llllll....',
      '.llssssll...',
      'lls....sll..',
      'oo......oo..',
      '...ww.......',
      '...ow.......',
      '...ow.......',
      '...ow.......',
      '...ow.......',
      '...ow.......',
      '...oo.......',
    ],
  },
  bookshelf: {
    colors: {o: '#5b4636', w: '#a98258', r: '#b54848', b: '#4b6ba8', g: '#5c8a52', y: '#d8b862'},
    rows: [
      'oooooooooooo',
      'owrwbwgwywwo',
      'owrwbwgwywwo',
      'owrwbwgwywwo',
      'oooooooooooo',
      'owgwrbwrwywo',
      'owgwrbwrwywo',
      'owgwrbwrwywo',
      'oooooooooooo',
    ],
  },
  anvil: {
    colors: {o: '#1f2328', s: '#4d525a', l: '#7c828c'},
    rows: [
      '.oooooooooo.',
      'oslllllllso.',
      'ossssssssso.',
      '..osssssso..',
      '...osssso...',
      '...osssso...',
      '..osssssso..',
      '.osllllllso.',
      'oooooooooooo',
    ],
  },
  beacon: {
    colors: {o: '#4a3527', g: '#8fd8d8', w: '#e8f8f8', s: '#c6c6c6', d: '#64748c'},
    rows: [
      '.....gg.....',
      '....gwwg....',
      '....gwwg....',
      '.....gg.....',
      '...osssso...',
      '...osddso...',
      '...osssso...',
      '..oo....oo..',
      '..oooooooo..',
    ],
  },
  command: {
    colors: {o: '#4a3527', s: '#c6c6c6', l: '#e8e8e8', d: '#8a8a8a'},
    rows: [
      '....oooo....',
      '...osllso...',
      '...osdoso...',
      '...osllso...',
      '...osssso...',
      '....oooo....',
      '....osso....',
      '...osssso...',
      '...osddso...',
      '...osssso...',
      '....oooo....',
    ],
  },
  chest: {
    colors: {o: '#4a3527', w: '#a98258', l: '#c8a06e', y: '#d8b862', d: '#6b5038'},
    rows: [
      'oooooooooooo',
      'owlllllllwwo',
      'owlyyyyyylwo',
      'owlllllllwwo',
      'oooooooooooo',
      'owlddddddlwo',
      'owlddyyddlwo',
      'owlddddddlwo',
      'oooooooooooo',
    ],
  },
  redstone: {
    colors: {o: '#3a1c1c', r: '#c93030', l: '#f05a5a', d: '#8a2020'},
    rows: [
      '....orr.....',
      '...orlro....',
      '..orlllrro..',
      '..orlllrro..',
      '.orllrrllro.',
      '.orrdrdrrro.',
      '..odddddo...',
      '...oooo.....',
    ],
  },
};

export default function ItemIcon({item, className}: Props): ReactNode {
  const {colors, rows} = PIXELS[item];
  const height = rows.length;
  const width = Math.max(...rows.map((r) => r.length));
  const rects: ReactNode[] = [];

  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const color = colors[row[x]];
      if (color) {
        rects.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={color} />);
      }
    }
  });

  return (
    <svg
      className={className ? `${styles.icon} ${className}` : styles.icon}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`${item} 像素图标`}
      focusable="false">
      {rects}
    </svg>
  );
}
