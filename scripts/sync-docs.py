#!/usr/bin/env python3
"""把 NodeStoneSDK、MagneticFlux 的权威文档同步到 docs/。
在网站仓库根目录运行；源仓库默认取同级目录，也可用 NODESTONE_SDK_DIR、
MAGNETICFLUX_DIR 指向其他检出。只加 frontmatter、改链接、加来源说明。
"""
import datetime
import os
import posixpath
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'docs'

# 发布/CI 可用固定日期复现同步结果；日常同步使用当天日期
SYNC_DATE = os.environ.get('NODESTONE_SYNC_DATE') or datetime.date.today().isoformat()

SOURCE_DIRS = {
    'NodeStoneSDK': os.environ.get('NODESTONE_SDK_DIR'),
    'MagneticFlux': os.environ.get('MAGNETICFLUX_DIR'),
}

# (source repo dir, org/repo, source path, site path, 版本说明)
MIRROR = [
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/quickstart.md', 'sdk/quickstart.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/launcher-integration.md', 'sdk/integration.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/client-guide.md', 'sdk/client-guide.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/c-api-v0.md', 'sdk/c-api.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/async-api.md', 'sdk/async-api.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/seeding.md', 'sdk/seeding.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/architecture.md', 'sdk/architecture.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'bindings/java/README.md', 'sdk/java.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'bindings/dotnet/README.md', 'sdk/dotnet.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/building.md', 'sdk/internals/building.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/testing.md', 'sdk/internals/testing.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/release-playbook.md', 'sdk/internals/release-playbook.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/reproducible-build.md', 'sdk/internals/reproducible-build.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/roadmap.md', 'sdk/internals/roadmap.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/libtorrent-patch.md', 'sdk/internals/libtorrent-patch.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/openssl-minimal.md', 'sdk/internals/openssl-minimal.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/real-network-acceptance.md', 'sdk/internals/real-network-acceptance.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/design/download-scheduler.md', 'sdk/design/download-scheduler.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/design/http-stack.md', 'sdk/design/http-stack.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/design/manifest.md', 'sdk/design/manifest.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/design/multi-provider.md', 'sdk/design/multi-provider.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/design/protocol-mapping.md', 'sdk/design/protocol-mapping.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/design/resolution.md', 'sdk/design/resolution.md'),
    ('NodeStoneSDK', 'NodeStoneDev/NodeStoneSDK', 'docs/design/webseed.md', 'sdk/design/webseed.md'),
    ('MagneticFlux', 'NodeStoneDev/MagneticFlux', 'README.md', 'providers/magneticflux.md'),
]

# 上游仓库内相对路径 -> (repo, site path)
LOOKUP = {}
for repo_dir, repo, src, site in MIRROR:
    LOOKUP[(repo, src)] = f'/docs/{site[:-3]}'
# SDK README 本身也经常被引用
LOOKUP[('NodeStoneDev/NodeStoneSDK', 'README.md')] = '/docs/sdk'

# 标题统一：去掉产品名前缀和英文，保持「主题 + 文体」的写法
TITLE_MAP = {
    'docs/async-api.md': '异步任务（C ABI）',
    'bindings/java/README.md': 'Java 绑定',
    'bindings/dotnet/README.md': '.NET 绑定',
    'docs/testing.md': '测试',
    'docs/building.md': '构建指南',
    'docs/release-playbook.md': '发布手册',
    'docs/architecture.md': '架构',
    'docs/roadmap.md': '路线图',
    'docs/real-network-acceptance.md': '真实网络与安装验收',
    'docs/libtorrent-patch.md': 'libtorrent 固定提交与补丁',
    'docs/openssl-minimal.md': 'Windows x64 的最小静态 OpenSSL',
    'README.md': 'MagneticFlux 使用说明',
}

LINK = re.compile(r'(\]\(<?)([^)\s>]+)(>?\))')


def source_root(repo_dir: str) -> Path:
    override = SOURCE_DIRS.get(repo_dir)
    return Path(override).resolve() if override else ROOT.parent / repo_dir


def sdk_version(root: Path) -> str:
    cargo = (root / 'Cargo.toml').read_text(encoding='utf-8')
    match = re.search(r'(?m)^version\s*=\s*"([^"]+)"', cargo)
    if not match:
        raise RuntimeError(f'无法从 {root / "Cargo.toml"} 读取 SDK 版本')
    return match.group(1)


def rewrite_links(text: str, repo_dir: Path, repo: str, src_rel: str, report: list) -> str:
    src_dir = posixpath.dirname(src_rel)

    def repl(m):
        target = m.group(2)
        if re.match(r'^[a-z][a-z0-9+.-]*:', target, re.I) or target.startswith('#') or target.startswith('/'):
            return m.group(0)
        path, _, anchor = target.partition('#')
        if path == '':
            return m.group(0)
        resolved = posixpath.normpath(posixpath.join(src_dir, path)) if src_dir else posixpath.normpath(path)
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
            out.append('\n')
            continue
        if in_fence:
            out.append(line)
            out.append('\n')
            continue
        parts = re.split(r'(`[^`]*`)', line)
        for i, part in enumerate(parts):
            if i % 2 == 0:
                part = re.sub(r'<(?=[A-Za-z_][A-Za-z0-9_.-]*>)', r'\\<', part)
            out.append(part)
        out.append('\n')
    return ''.join(out)


def validate_code_fences(text: str, source: str) -> None:
    """拒绝被压成单行的代码围栏，避免把整段代码渲染成行内代码。"""
    in_fence = False
    for lineno, line in enumerate(text.split('\n'), 1):
        stripped = line.lstrip()
        if not stripped.startswith('```'):
            continue
        if not in_fence and not re.fullmatch(r'```[A-Za-z0-9_+-]*', stripped):
            raise RuntimeError(f'{source}:{lineno}: 代码围栏起始行异常：{stripped[:80]}')
        in_fence = not in_fence
    if in_fence:
        raise RuntimeError(f'{source}: 代码围栏未闭合')


def main() -> int:
    report = []
    versions = {'NodeStoneSDK': sdk_version(source_root('NodeStoneSDK'))}
    for repo_dir, repo, src, site in MIRROR:
        repo_path = source_root(repo_dir)
        src_path = repo_path / src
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
        title = TITLE_MAP.get(src, title)
        body = '\n'.join(lines).lstrip('\n')
        # 标题层级统一：正文里最高的一级变成 ##，往下顺延
        levels = [len(m.group(1)) for m in re.finditer(r'^(#{1,6}) ', body, re.M)]
        if levels:
            shift = min(levels) - 2
            if shift != 0:
                body = re.sub(r'^(#{1,6}) ', lambda m: '#' * max(2, len(m.group(1)) - shift) + ' ', body, flags=re.M)
        body = rewrite_links(body, repo_path, repo, src, report)
        body = escape_placeholders(body)
        validate_code_fences(body, f'{repo}/{src}')
        version = versions.get(repo_dir)
        version_text = f'适用 SDK {version}，' if version else ''
        version_meta = f'synced_version: {version}\n' if version else ''
        tail = (f'---\n\n原文：[{src}](https://github.com/{repo}/blob/main/{src})，{version_text}同步于 {SYNC_DATE}。'
                '站内只调整了链接。')
        out = SITE / site
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(
            '---\n'
            f'title: {title}\n'
            f'synced_from: https://github.com/{repo}/blob/main/{src}\n'
            f'synced_date: {SYNC_DATE}\n'
            f'{version_meta}'
            '---\n\n'
            f'{body.rstrip()}\n\n'
            f'{tail}',
            encoding='utf-8',
            newline='\n',
        )
    print('\n'.join(report) if report else 'no link problems')
    return 0


if __name__ == '__main__':
    sys.exit(main())
