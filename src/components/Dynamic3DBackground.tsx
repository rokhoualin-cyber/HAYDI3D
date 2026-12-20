import React, {useEffect, useState} from 'react';
import {Background3DItem} from '../data/backgrounds3d';

interface Dynamic3DBackgroundProps {
  background: Background3DItem;
  className?: string;
}

const MOTION_CLASS: Record<Background3DItem['motion'], string> = {
  drift: 'bg3d-anim-drift',
  orbit: 'bg3d-anim-orbit',
  zoom: 'bg3d-anim-zoom',
  tilt: 'bg3d-anim-tilt',
  horizon: 'bg3d-anim-horizon',
};

const Layer: React.FC<{bg: Background3DItem; opacity: number}> = ({bg, opacity}) => (
  <div
    className="absolute inset-0 transition-opacity duration-[1800ms] ease-in-out"
    style={{opacity}}
  >
    <img
      src={bg.imageUrl}
      alt=""
      className={`absolute inset-0 w-full h-full object-cover object-center ${MOTION_CLASS[bg.motion]}`}
      style={{filter: bg.filter}}
    />
    <div
      className="absolute inset-0"
      style={{background: bg.overlayGradient}}
    />
    <div
      className="bg3d-orb-float absolute -top-24 -start-24 w-[520px] h-[520px] rounded-full blur-[120px]"
      style={{backgroundColor: bg.orbColorA}}
    />
    <div
      className="bg3d-orb-float absolute -bottom-24 -end-24 w-[480px] h-[480px] rounded-full blur-[130px]"
      style={{
        backgroundColor: bg.orbColorB,
        animationDelay: '-9s',
      }}
    />
  </div>
);

export const Dynamic3DBackground: React.FC<Dynamic3DBackgroundProps> = ({
  background,
  className = '',
}) => {
  const [layers, setLayers] = useState<{current: Background3DItem; prev: Background3DItem | null}>({
    current: background,
    prev: null,
  });

  useEffect(() => {
    setLayers((prev) => {
      if (prev.current.id === background.id) return prev;
      return {current: background, prev: prev.current};
    });
    const timer = window.setTimeout(() => {
      setLayers((prev) => ({current: prev.current, prev: null}));
    }, 1900);
    return () => window.clearTimeout(timer);
  }, [background]);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#070709] ${className}`}
    >
      {layers.prev && <Layer key={`prev-${layers.prev.id}`} bg={layers.prev} opacity={0} />}
      <Layer key={`curr-${layers.current.id}`} bg={layers.current} opacity={1} />
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/62" />
    </div>
  );
};
