import type {ReactNode} from 'react';
import FieldCanvas from '@site/src/components/FieldCanvas';

/**
 * 全局挂载点：FieldCanvas 是常驻的 l9 磁感线波场，跨路由不重建
 * （换页不会重播或闪断）。开场动画已移除，正文直接可见。
 */
export default function Root({children}: {children: ReactNode}): ReactNode {
  return (
    <>
      <FieldCanvas />
      {children}
    </>
  );
}
