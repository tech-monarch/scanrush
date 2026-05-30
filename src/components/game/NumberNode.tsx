import { useCallback, useRef, useState, useEffect } from 'react';
import type { BoardNode, NodeStyle } from '../../types/game';

interface NumberNodeProps {
  node: BoardNode;
  style: NodeStyle;
  isTarget: boolean;
  isFound: boolean;
  isWrong: boolean;
  onTap: (num: number, clientTime: number) => void;
}

export function NumberNode({ node, style, isTarget, isFound, isWrong, onTap }: NumberNodeProps) {
  const [shaking, setShaking] = useState(false);
  const tappedRef = useRef(false);
  const elRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (isWrong) {
      setShaking(true);
      tappedRef.current = false;
      const t = setTimeout(() => setShaking(false), 380);
      return () => clearTimeout(t);
    }
  }, [isWrong]);

  // Use ref-based listener to avoid passive event conflict
  const handleTap = useCallback(() => {
    if (tappedRef.current || isFound) return;
    tappedRef.current = true;
    onTap(node.num, Date.now());
  }, [node.num, isFound, onTap]);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    const onTouch = (e: TouchEvent) => {
      e.stopPropagation(); // don't let board pan intercept
      handleTap();
    };
    // NOT passive — we don't need preventDefault, just stopPropagation
    el.addEventListener('touchstart', onTouch, { passive: true });
    el.addEventListener('mousedown', handleTap);
    return () => {
      el.removeEventListener('touchstart', onTouch);
      el.removeEventListener('mousedown', handleTap);
    };
  }, [handleTap]);

  const baseTransform = `rotate(${node.rotation}deg) scaleX(${style.scaleX}) scaleY(${style.scaleY})`;
  const pad = Math.max(0, (44 - node.size) / 2);

  if (isFound) {
    return (
      <span ref={elRef} style={{
        position: 'absolute', left: node.x, top: node.y,
        fontSize: node.size, fontFamily: style.fontFamily, fontWeight: style.fontWeight,
        color: '#4ADE80', textShadow: '0 0 20px #4ADE80, 0 0 50px #4ADE8060',
        letterSpacing: style.letterSpacing, lineHeight: 1, display: 'inline-block',
        transform: baseTransform, userSelect: 'none', pointerEvents: 'none', zIndex: 20,
        animation: 'foundPulse 0.75s ease forwards',
        padding: `${pad}px`, margin: `-${pad}px`,
      }}>{node.num}</span>
    );
  }

  return (
    <span ref={elRef} style={{
      position: 'absolute', left: node.x, top: node.y,
      fontSize: node.size, fontFamily: style.fontFamily, fontWeight: style.fontWeight,
      color: style.color, textShadow: style.textShadow, letterSpacing: style.letterSpacing,
      opacity: shaking ? node.opacity * 0.45 : node.opacity,
      transform: baseTransform, cursor: 'pointer',
      userSelect: 'none', WebkitUserSelect: 'none',
      touchAction: 'none', lineHeight: 1, display: 'inline-block',
      zIndex: isTarget ? 2 : 1,
      animation: shaking ? 'wrongShake 0.38s ease' : 'none',
      padding: `${pad}px`, margin: `-${pad}px`,
    }}>{node.num}</span>
  );
}