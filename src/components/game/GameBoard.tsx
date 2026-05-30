import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { generateBoard } from '../../utils/generateBoard';
import { generateStyleMap } from '../../utils/randomStyle';
import { NumberNode } from './NumberNode';
import type { BoardNode } from '../../types/game';

interface GameBoardProps {
  targetNum: number | null;
  roundSeed: number;
  onCorrectTap: (num: number, clientTime: number) => void;
  onWrongTap: (num: number) => void;
  disabled?: boolean;
  foundNum?: number | null;
}

// Board canvas is larger than screen so there's room to pan
const CANVAS_W = 1200;
const CANVAS_H = 1600;

export function GameBoard({ targetNum, roundSeed, onCorrectTap, onWrongTap, disabled = false, foundNum = null }: GameBoardProps) {
  const [wrongNum, setWrongNum] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Pan state
  const panRef   = useRef({ x: 0, y: 0 });
  const scaleRef = useRef(1);
  const lastTouchRef = useRef<{ x: number; y: number; dist: number } | null>(null);
  const transformRef = useRef<HTMLDivElement>(null);

  const board: BoardNode[] = useMemo(() => generateBoard({
    count: 50, seed: roundSeed,
    screenW: CANVAS_W,
    // Use actual screen height for placement — numbers stay within the
    // initially visible viewport so they're never hidden behind HUDs.
    // The extra canvas height below is just empty pan space.
    screenH: window.innerHeight,
    topSafe: 110, bottomSafe: 160,
  }), [roundSeed]);

  const styleMap = useMemo(() => generateStyleMap(board.map(n => n.num), roundSeed), [board, roundSeed]);

  useEffect(() => { setWrongNum(null); }, [roundSeed]);

  const applyTransform = useCallback(() => {
    if (!transformRef.current) return;
    transformRef.current.style.transform =
      `translate(${panRef.current.x}px, ${panRef.current.y}px) scale(${scaleRef.current})`;
  }, []);

  // Clamp pan so board doesn't go fully off screen
  const clampPan = useCallback(() => {
    const sw = window.innerWidth, sh = window.innerHeight;
    const sc = scaleRef.current;
    const maxX = 0, minX = Math.min(0, sw - CANVAS_W * sc);
    const maxY = 0, minY = Math.min(0, sh - CANVAS_H * sc);
    panRef.current.x = Math.max(minX, Math.min(maxX, panRef.current.x));
    panRef.current.y = Math.max(minY, Math.min(maxY, panRef.current.y));
  }, []);

  // Touch handlers for pan + pinch zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        lastTouchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, dist: 0 };
      } else if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        lastTouchRef.current = {
          x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
          y: (e.touches[0].clientY + e.touches[1].clientY) / 2,
          dist: Math.hypot(dx, dy),
        };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!lastTouchRef.current) return;
      if (e.touches.length === 1) {
        const dx = e.touches[0].clientX - lastTouchRef.current.x;
        const dy = e.touches[0].clientY - lastTouchRef.current.y;
        panRef.current.x += dx;
        panRef.current.y += dy;
        lastTouchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, dist: 0 };
        clampPan();
        applyTransform();
      } else if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        const delta = dist / (lastTouchRef.current.dist || dist);
        scaleRef.current = Math.max(0.5, Math.min(2.5, scaleRef.current * delta));
        lastTouchRef.current = {
          x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
          y: (e.touches[0].clientY + e.touches[1].clientY) / 2,
          dist,
        };
        clampPan();
        applyTransform();
      }
    };

    const onTouchEnd = () => { lastTouchRef.current = null; };

    // Wheel zoom for desktop
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      scaleRef.current = Math.max(0.5, Math.min(2.5, scaleRef.current - e.deltaY * 0.001));
      clampPan();
      applyTransform();
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove',  onTouchMove,  { passive: true });
    el.addEventListener('touchend',   onTouchEnd,   { passive: true });
    el.addEventListener('wheel',      onWheel,      { passive: false });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove',  onTouchMove);
      el.removeEventListener('touchend',   onTouchEnd);
      el.removeEventListener('wheel',      onWheel);
    };
  }, [applyTransform, clampPan]);

  const handleTap = useCallback((num: number, clientTime: number) => {
    if (disabled || !targetNum) return;
    if (num === targetNum) {
      onCorrectTap(num, clientTime);
    } else {
      setWrongNum(num);
      onWrongTap(num);
      setTimeout(() => setWrongNum(null), 420);
    }
  }, [disabled, targetNum, onCorrectTap, onWrongTap]);

  return (
    <>
      {/* Outer container — fixed, covers screen, receives pan/zoom gestures */}
      <div ref={containerRef} style={{
        position: 'fixed', inset: 0, overflow: 'hidden',
        zIndex: 0, touchAction: 'none',
        pointerEvents: disabled ? 'none' : 'auto',
      }}>
        {/* Inner transform layer — this is what pans/zooms */}
        <div ref={transformRef} style={{
          position: 'absolute', top: 0, left: 0,
          width: CANVAS_W, height: CANVAS_H,
          transformOrigin: '0 0',
          willChange: 'transform',
        }}>
          {board.map((node) => {
            const style = styleMap[node.num];
            if (!style) return null;
            return (
              <NumberNode
                key={`${roundSeed}-${node.num}`}
                node={node} style={style}
                isTarget={node.num === targetNum}
                isFound={foundNum === node.num}
                isWrong={wrongNum === node.num}
                onTap={handleTap}
              />
            );
          })}
        </div>
      </div>

      <style>{`
        @keyframes wrongShake {
          0%,100% { transform: translateX(0); }
          25%      { transform: translateX(-9px); }
          75%      { transform: translateX(9px); }
        }
        @keyframes foundPulse {
          0%   { opacity:1; transform: scale(1); }
          40%  { opacity:1; transform: scale(2.4); filter: drop-shadow(0 0 30px #4ADE80); }
          100% { opacity:0; transform: scale(0.5); }
        }
      `}</style>
    </>
  );
}