import React from 'react';
import Link from '@docusaurus/Link';
import NodestoneLogo from '@site/src/components/NodestoneLogo';

/**
 * 覆写主题自带的 Logo：不再渲染位图 `.svg`，直接用品牌矢量组件。
 */

type LogoProps = {
  className?: string;
  imageClassName?: string;
  titleClassName?: string;
};

export default function Logo({
  className,
  imageClassName,
}: LogoProps): React.ReactNode {
  return (
    <Link to="/" className={className}>
      <span className={imageClassName}>
        <NodestoneLogo layout="header" mode="idle" title="NodeStone" />
      </span>
    </Link>
  );
}
