import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import NodestoneLogo from '@site/src/components/NodestoneLogo';
import styles from './styles.module.css';

/** 开场动画阶段：性能探测 → 打字机 → 星图入场 → 飞到顶栏左上角 → 卸载 */
type Phase = 'boot' | 'typing' | 'logo' | 'fly' | 'done';

type IntroBootState = {
  show?: boolean;
  home?: boolean;
  allowed?: boolean;
  startedAt?: number;
  expired?: boolean;
  fallbackTimer?: number;
};

declare global {
  interface Window {
    __nsIntroBoot?: IntroBootState;
  }
}

const WORD_LENGTH = 9; // NODESTONE
const CHAR_MS = 90;
/** 探测帧率的时间窗；这段时间遮罩保持不透明，不够流畅就直接收掉 */
const BOOT_MS = 480;
/** 褪纸之后隔一小会儿再开始打字，保留「纸色先散、字再出现」的层次 */
const TYPE_DELAY_MS = 180;
const HOLD_MS = 300;
const LOGO_MS = 1350;
const FLY_MS = 900;
/** 组件自己的总兜底，比 <head> 里的 9 秒脚本更早触发 */
const SAFETY_MS = 7000;

// 性能门槛。放宽一点：只有明显低于 25~30fps，或连续卡顿，才判定为「播不流畅」。
const PROBE_WARMUP_FRAMES = 3;
const PROBE_MIN_FRAMES = 6;
const PROBE_AVG_LIMIT_MS = 38;
const PROBE_SLOW_FRAME_MS = 50;
const PROBE_SLOW_RATIO = 0.4;
const PROBE_MAX_CONSECUTIVE_SLOW = 4;
/** 播放过程中单帧超过这个间隔，说明页面已经明显卡住，立刻收尾而不是僵在半路 */
const PLAY_STALL_MS = 160;

/**
 * 开场期间要藏起来的外壳。它们是各自独立的兄弟节点，得一起藏、一起淡入，
 * 否则透明遮罩下面会露出顶栏、公告条和页脚。
 */
const APP_SELECTOR = '.navbar, .main-wrapper, .footer, [class*="announcementBar"]';

type SavedStyle = {el: HTMLElement; css: string};

export default function IntroSplash(): React.ReactNode {
  const [phase, setPhase] = useState<Phase>('boot');
  const [typed, setTyped] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [bootCleared, setBootCleared] = useState(false);
  const [flyTransform, setFlyTransform] = useState('');

  const boxRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const saved = useRef<SavedStyle[]>([]);
  const appNodes = useRef<HTMLElement[]>([]);
  const bodyOverflow = useRef<string | null>(null);
  const finishedRef = useRef(false);
  const hidAppRef = useRef(false);
  const listenersCleanupRef = useRef<(() => void) | null>(null);

  /** 把某个元素的 style 属性原样存下来，收尾时恢复 */
  const stash = useCallback((el: HTMLElement | null) => {
    if (el && !saved.current.some((s) => s.el === el)) {
      saved.current.push({el, css: el.getAttribute('style') || ''});
    }
  }, []);

  const restoreSaved = useCallback(() => {
    saved.current.forEach(({el, css}) => {
      if (css) {
        el.setAttribute('style', css);
      } else {
        el.removeAttribute('style');
      }
    });
    saved.current = [];

    if (bodyOverflow.current !== null) {
      if (bodyOverflow.current) {
        document.body.style.overflow = bodyOverflow.current;
      } else {
        document.body.style.removeProperty('overflow');
      }
      bodyOverflow.current = null;
    }
  }, []);

  /** 清掉本次播放留下的定时器、监听与内联样式；不碰 <head> 的兜底和样式标签 */
  const cleanupRun = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    listenersCleanupRef.current?.();
    listenersCleanupRef.current = null;
    restoreSaved();
  }, [restoreSaved]);

  /** 开场结束后把地址里的锚点重新对齐一次（#start 这种入口用） */
  const scrollToHash = useCallback(() => {
    if (!hidAppRef.current) {
      return;
    }
    const hash = window.location.hash;
    if (!hash || hash === '#') {
      return;
    }
    let id = hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      // 保留原样，让 getElementById 自己判断
    }
    window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView();
    });
  }, []);

  const finish = useCallback(() => {
    if (finishedRef.current) {
      return;
    }
    finishedRef.current = true;
    cleanupRun();

    const state = window.__nsIntroBoot;
    if (state && typeof state.fallbackTimer === 'number') {
      window.clearTimeout(state.fallbackTimer);
      state.fallbackTimer = undefined;
    }
    document.getElementById('ns-intro-boot')?.remove();

    setPhase('done');
    scrollToHash();
  }, [cleanupRun, scrollToHash]);

  const startFly = useCallback(() => {
    // 正文与波场此刻交叉淡入淡出：正文浮起来，波场退到「窗外」的浓度
    setRevealed(true);
    const nodes = appNodes.current;
    nodes.forEach((el) => {
      // 交回 CSS 里的过渡曲线，正文是「浮现」，不是瞬间出现
      el.style.transition = '';
      el.style.opacity = '1';
    });
    const main = nodes.find((el) => el.classList.contains('main-wrapper'));
    if (main) {
      main.style.transform = 'none';
    }

    const box = boxRef.current;
    const logos = Array.from(document.querySelectorAll<HTMLElement>('.navbar__logo'));
    const target = logos.find((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width > 1 && rect.height > 1;
    });

    if (!box || !target) {
      finish();
      return;
    }

    const from = box.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    if (from.width < 1 || from.height < 1 || to.width < 1 || to.height < 1) {
      finish();
      return;
    }

    const scale = to.height / from.height;
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const reachable =
      Number.isFinite(scale) &&
      Number.isFinite(dx) &&
      Number.isFinite(dy) &&
      scale > 0.02 &&
      scale <= 1.5 &&
      to.left >= -1 &&
      to.top >= -1 &&
      to.right <= window.innerWidth + 1 &&
      to.bottom <= window.innerHeight + 1 &&
      Math.abs(dx) <= window.innerWidth + from.width &&
      Math.abs(dy) <= window.innerHeight + from.height;
    if (!reachable) {
      finish();
      return;
    }

    setFlyTransform(
      `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${scale.toFixed(4)})`,
    );
    setPhase('fly');
    timers.current.push(window.setTimeout(finish, FLY_MS + 220));
  }, [finish]);

  // 遮罩就位 + 藏起外壳（遮罩此刻还是不透明的纸色，避免首屏闪出正文）；
  // 探测通过后再褪纸、打字、收尾。整段过程被性能监测、可见性、窗口变化和多重兜底包围。
  useLayoutEffect(() => {
    const state = window.__nsIntroBoot;
    const bootStyle = document.getElementById('ns-intro-boot');
    if (!state || !state.show || state.expired || !bootStyle || document.hidden) {
      finishedRef.current = true;
      setPhase('done');
      return;
    }

    finishedRef.current = false;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(APP_SELECTOR));
    appNodes.current = nodes;
    nodes.forEach((el) => {
      stash(el);
      // 藏起来这一步必须是瞬时的：否则遮罩下面能看见正文自己慢慢淡出
      el.style.transition = 'none';
      el.style.opacity = '0';
    });
    const main = nodes.find((el) => el.classList.contains('main-wrapper'));
    if (main) {
      main.style.transform = 'translateY(10px)';
    }
    const logo = document.querySelector<HTMLElement>('.navbar__logo');
    stash(logo);
    if (logo) {
      logo.style.opacity = '0';
    }
    if (document.body) {
      bodyOverflow.current = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    hidAppRef.current = true;

    const onVisibility = () => {
      if (document.hidden) {
        finish();
      }
    };
    // 开场过程中窗口大小改变、方向旋转、浏览器前进后退，都直接收尾，避免飞错位置
    const onResize = () => finish();
    const onPopState = () => finish();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.addEventListener('popstate', onPopState);
    listenersCleanupRef.current = () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.removeEventListener('popstate', onPopState);
    };

    const probeStart = window.performance.now();
    let lastFrame = probeStart;
    let frameCount = 0;
    let measuredFrames = 0;
    let totalMs = 0;
    let slowFrames = 0;
    let slowStreak = 0;
    let playing = false;

    const tick = (now: number) => {
      if (finishedRef.current) {
        return;
      }
      if (!state || state.expired || document.hidden) {
        finish();
        return;
      }

      const dt = now - lastFrame;
      lastFrame = now;

      if (!playing) {
        frameCount += 1;
        if (frameCount > PROBE_WARMUP_FRAMES && dt > 0) {
          measuredFrames += 1;
          totalMs += dt;
          if (dt > PROBE_SLOW_FRAME_MS) {
            slowFrames += 1;
            slowStreak += 1;
          } else {
            slowStreak = 0;
          }

          const avg = totalMs / measuredFrames;
          const slowRatio = slowFrames / measuredFrames;
          if (
            (measuredFrames >= 4 && avg > PROBE_AVG_LIMIT_MS) ||
            (measuredFrames >= 4 && slowRatio > PROBE_SLOW_RATIO) ||
            slowStreak >= PROBE_MAX_CONSECUTIVE_SLOW
          ) {
            finish();
            return;
          }
        }

        if (now - probeStart >= BOOT_MS && measuredFrames >= PROBE_MIN_FRAMES) {
          playing = true;
          slowStreak = 0;
          setBootCleared(true);
          const typingAt = TYPE_DELAY_MS;
          const typingEnd = typingAt + WORD_LENGTH * CHAR_MS + HOLD_MS;
          timers.current.push(window.setTimeout(() => setPhase('typing'), typingAt));
          timers.current.push(window.setTimeout(() => setPhase('logo'), typingEnd));
          timers.current.push(window.setTimeout(startFly, typingEnd + LOGO_MS));
        }
      } else {
        if (dt > PLAY_STALL_MS) {
          finish();
          return;
        }
        if (dt > PROBE_SLOW_FRAME_MS) {
          slowStreak += 1;
          if (slowStreak >= PROBE_MAX_CONSECUTIVE_SLOW) {
            finish();
            return;
          }
        } else {
          slowStreak = 0;
        }
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    timers.current.push(window.setTimeout(finish, SAFETY_MS));

    return () => {
      // 卸载时只还原，不删 <head> 的样式标签：开发模式下被复查挂载时还要接着用
      cleanupRun();
    };
  }, [cleanupRun, finish, startFly, stash]);

  // 打字机
  useEffect(() => {
    if (phase !== 'typing') {
      return;
    }
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setTyped(i);
      if (i >= WORD_LENGTH) {
        window.clearInterval(id);
      }
    }, CHAR_MS);
    return () => window.clearInterval(id);
  }, [phase]);

  if (phase === 'done') {
    return null;
  }

  const starShown = phase === 'logo' || phase === 'fly';

  return (
    <div
      className={styles.splash}
      data-ns-splash=""
      data-phase={phase}
      data-boot={bootCleared ? 'clear' : 'sealed'}
      data-reveal={revealed ? 'true' : 'false'}
      aria-hidden="true">
      <div className={styles.stage}>
        <div
          ref={boxRef}
          className={styles.lockup}
          style={flyTransform ? {transform: flyTransform} : undefined}
          onTransitionEnd={(e) => {
            if (e.propertyName === 'transform' && e.target === boxRef.current) {
              finish();
            }
          }}>
          <NodestoneLogo
            layout="header"
            mode={starShown ? 'intro' : 'static'}
            typed={typed}
            art={starShown}
            className={styles.art}
          />
        </div>
      </div>
    </div>
  );
}
