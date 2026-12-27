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

const LABELS: Record<ItemName, string> = {
  compass: '指南针',
  elytra: '鞘翅',
  pickaxe: '钻石镐',
  bookshelf: '书架',
  anvil: '铁砧',
  beacon: '信标',
  command: '命令方块',
  chest: '箱子',
  redstone: '红石',
};

/** 原版 Minecraft 物品图标，取自 Minecraft Wiki 的物品栏渲染图（128px）。 */
export default function ItemIcon({item, className}: Props): ReactNode {
  const source = `/img/mc-icons/${item}.png`;
  return (
    <img
      className={className ? `${styles.icon} ${className}` : styles.icon}
      src={source}
      alt=""
      title={LABELS[item]}
      width={128}
      height={128}
      decoding="async"
      aria-hidden="true"
    />
  );
}
