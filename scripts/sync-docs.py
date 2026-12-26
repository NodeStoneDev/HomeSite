#!/usr/bin/env python3
"""把同级目录下 Compass、NodeStoneSDK、MagneticFlux 等仓库的权威文档同步到 docs/。
用法：在 HomeSite 目录运行 `python3 scripts/sync-docs.py`。只加 frontmatter、改链接、加来源说明。"""
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]  # HomeSite 的上一级目录，各仓库并列
SITE = ROOT / 'HomeSite' / 'docs'

# (source repo dir, org/repo, source path, site path, 版本说明)
MIRROR = [
    ('Compass', 'NodeStoneDev/Compass', 'docs/OVERVIEW.md', 'compass/overview.md', 'v0.12.0'),
    ('Compass', 'NodeStoneDev/Compass', 'docs/PROTOCOL_SPECIFICATION.md', 'compass/protocol.md', 'v0.12.0'),
    ('Compass', 'NodeStoneDev/Compass', 'docs/minecraft/CLIENT_RECOMMENDED_IMPLEMENTATION.md', 'compass/client.md', 'v0.12.0'),
    ('Compass', 'NodeStoneDev/Compass', 'docs/minecraft/SERVER_RECOMMENDED_IMPLEMENTATION.md', 'compass/server.md', 'v0.12.0'),
    ('Compass', 'NodeStoneDev/Compass', 'docs/NAMESPACES.md', 'compass/namespaces.md', 'v0.12.0'),
    ('Compass', 'NodeStoneDev/Compass', 'docs/mirrors/RECOMMENDED_MIRRORS.md', 'compass/mirrors.md', 'v0.12.0'),
    ('Compass', 'NodeStoneDev/Compass', 'docs/DETERMINISTIC_PACKAGING.md', 'compass/deterministic-packaging.md', 'v0.12.0'),
    ('Compass', 'NodeStoneDev/Compass', 'docs/PENDING.md', 'compass/pending.md', 'v0.12.0'),
    ('Compass', 'NodeStoneDev/Compass', 'CHANGELOG.md', 'compass/changelog.md', 'v0.12.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/launcher-integration.md', 'sdk/integration.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/client-guide.md', 'sdk/client-guide.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/c-api-v0.md', 'sdk/c-api.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/async-api.md', 'sdk/async-api.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/seeding.md', 'sdk/seeding.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/architecture.md', 'sdk/architecture.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'bindings/java/README.md', 'sdk/java.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'bindings/dotnet/README.md', 'sdk/dotnet.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/building.md', 'sdk/internals/building.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/testing.md', 'sdk/internals/testing.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/release-playbook.md', 'sdk/internals/release-playbook.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/reproducible-build.md', 'sdk/internals/reproducible-build.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/roadmap.md', 'sdk/internals/roadmap.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/libtorrent-patch.md', 'sdk/internals/libtorrent-patch.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/openssl-minimal.md', 'sdk/internals/openssl-minimal.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/real-network-acceptance.md', 'sdk/internals/real-network-acceptance.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/design/download-scheduler.md', 'sdk/design/download-scheduler.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/design/http-stack.md', 'sdk/design/http-stack.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/design/manifest.md', 'sdk/design/manifest.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/design/multi-provider.md', 'sdk/design/multi-provider.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/design/protocol-mapping.md', 'sdk/design/protocol-mapping.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/design/resolution.md', 'sdk/design/resolution.md', 'SDK 0.5.0'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/design/webseed.md', 'sdk/design/webseed.md', 'SDK 0.5.0'),
    ('MagneticFlux', 'NodeStoneDev/MagneticFlux', 'README.md', 'providers/magneticflux.md', ''),
    ('MagneticFluxWorker', 'NodeStoneDev/MagneticFluxWorker', 'README.md', 'providers/magneticflux-worker.md', '0.1.0'),
    ('Tongstone', 'NodeStoneDev/Tongstone', 'README.md', 'providers/tongstone.md', '0.3.0，已归档'),
]

# 上游仓库内相对路径 -> (repo, site path)
LOOKUP = {}
for repo_dir, repo, src, site, _ in MIRROR:
    LOOKUP[(repo, src)] = f'/docs/{site[:-3]}'
# SDK README 本身也经常被引用
LOOKUP[('NodeStoneDev/NodeStoneSDK', 'README.md')] = '/docs/sdk'
LOOKUP[('NodeStoneDev/Compass', 'README.md')] = '/docs/compass'
LOOKUP[('NodeStoneDev/Compass', 'CHANGELOG.md')] = '/docs/compass/changelog'

LINK = re.compile(r'(\]\(<?)([^)\s>]+)(>?\))')


def git_head(repo_dir: Path) -> str:
    return subprocess.check_output(['git', '-C', str(repo_dir), 'rev-parse', '--short', 'HEAD'], text=True).strip()


def rewrite_links(text: str, repo_dir: Path, repo: str, src_rel: str, report: list) -> str:
    src_dir = os.path.dirname(src_rel)

    def repl(m):
        target = m.group(2)
        if re.match(r'^[a-z][a-z0-9+.-]*:', target, re.I) or target.startswith('#') or target.startswith('/'):
            return m.group(0)
        path, _, anchor = target.partition('#')
        if path == '':
            return m.group(0)
        resolved = os.path.normpath(os.path.join(src_dir, path)) if src_dir else os.path.normpath(path)
        if resolved.startswith('..'):
            report.append(f'  escapes repo: {target}')
            return m.group(0)
        site = LOOKUP.get((repo, resolved))
        if site:
            return f']({site}{"#" + anchor if anchor else ""})'
        if not (repo_dir / resolved).exists():
            report.append(f'  missing upstream file: {target} -> {resolved}')
        return f'](https://github.com/{repo}/blob/main/{resolved}{"#" + anchor if anchor else ""})'

    return LINK.sub(repl, text)


def escape_placeholders(text: str) -> str:
    # 在代码块和行内代码之外，把 <xxx> 占位符前面加反斜杠，免得被 MDX 当成标签
    out = []
    in_fence = False
    for line in text.split('\n'):
        if line.lstrip().startswith('```'):
            in_fence = not in_fence
            out.append(line)
            continue
        if in_fence:
            out.append(line)
            continue
        parts = re.split(r'(`[^`]*`)', line)
        for i, part in enumerate(parts):
            if i % 2 == 0:
                part = re.sub(r'<(?=[A-Za-z_][A-Za-z0-9_.-]*>)', r'\\<', part)
            out.append(part)
        out.append('\n')
    return ''.join(out)


def main() -> int:
    report = []
    for repo_dir, repo, src, site, version in MIRROR:
        src_path = ROOT / repo_dir / src
        text = src_path.read_text(encoding='utf-8')
        lines = text.split('\n')
        title = None
        for i, line in enumerate(lines):
            if line.startswith('# '):
                title = line[2:].strip()
                del lines[i]
                break
        if title is None:
            report.append(f'  NO TITLE: {repo}/{src}')
            title = Path(src).stem
        body = '\n'.join(lines).lstrip('\n')
        body = rewrite_links(body, ROOT / repo_dir, repo, src, report)
        body = escape_placeholders(body)
        head = git_head(ROOT / repo_dir)
        note = (f'> 这篇文章同步自 [{repo}](https://github.com/{repo}) 仓库的 [`{src}`]'
                f'(https://github.com/{repo}/blob/main/{src})'
                + (f'（{version}，' if version else '（')
                + f'提交 `{head}`）。站内只调整了链接，内容以仓库文件为准。')
        # 同步时间用上游提交日期，避免写“今天”
        date = subprocess.check_output(['git', '-C', str(ROOT / repo_dir), 'log', '-1', '--format=%cs', 'HEAD'], text=True).strip()
        out = SITE / site
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(
            '---\n'
            f'title: {title}\n'
            f'sidebar_position: 0\n'
            f'synced_from: https://github.com/{repo}/blob/main/{src}\n'
            f'synced_commit: {head}\n'
            f'synced_date: {date}\n'
            '---\n\n'
            f'{note}\n\n'
            f'{body}',
            encoding='utf-8',
        )
    print('\n'.join(report) if report else 'no link problems')
    return 0


if __name__ == '__main__':
    sys.exit(main())
