import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const STORAGE_KEY = 'spendsmart_intro_seen_v1';
const DURATION = 3200; // ms

type CardProps = {
  index: number; // 0,1,2
  progress: number; // 0..1 overall
  highlight: boolean;
};

const COLORS = [
  '#8b7355', // sand
  '#0d0d0d', // ink (winner)
  '#c9a84c', // gold
];

const LABELS = ['Card A', 'Best Card', 'Card C'];

const Card3D = ({ index, progress, highlight }: CardProps) => {
  const mesh = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.Mesh>(null);

  // Target fan positions
  const targetX = (index - 1) * 1.6; // -1.6, 0, 1.6
  const targetRotZ = (index - 1) * 0.18;
  const targetY = index === 1 ? 0.15 : -0.05;

  useFrame(() => {
    if (!mesh.current) return;
    // Eased progress
    const p = Math.min(1, progress);
    const fanIn = Math.min(1, p / 0.55); // 0..0.55 → fan out
    const eased = 1 - Math.pow(1 - fanIn, 3);

    // Start stacked at center, rotated, hidden behind
    const startX = 0;
    const startRot = -0.6;
    mesh.current.position.x = startX + (targetX - startX) * eased;
    mesh.current.position.y = targetY * eased;
    mesh.current.position.z = -0.1 * index + (highlight ? 0.3 : 0) * Math.max(0, (p - 0.55) / 0.25);
    mesh.current.rotation.z = startRot + (targetRotZ - startRot) * eased;
    mesh.current.rotation.y = (1 - eased) * 0.8;

    // Lift winner after fan
    if (highlight) {
      const liftP = Math.max(0, Math.min(1, (p - 0.55) / 0.25));
      mesh.current.position.y += liftP * 0.25;
      mesh.current.rotation.y += Math.sin(p * Math.PI * 2) * 0.05 * liftP;
      if (glow.current) {
        const m = glow.current.material as THREE.MeshBasicMaterial;
        m.opacity = liftP * 0.35;
      }
    }

    // Fade in
    const mat = mesh.current.material as THREE.MeshStandardMaterial;
    mat.opacity = eased;
    mat.transparent = true;
  });

  return (
    <group>
      {highlight && (
        <mesh ref={glow} position={[0, 0, -0.05]}>
          <planeGeometry args={[3.2, 2.2]} />
          <meshBasicMaterial color="#c9a84c" transparent opacity={0} />
        </mesh>
      )}
      <mesh ref={mesh} castShadow>
        <boxGeometry args={[2.2, 1.4, 0.06]} />
        <meshStandardMaterial
          color={COLORS[index]}
          metalness={0.5}
          roughness={0.35}
        />
      </mesh>
    </group>
  );
};

const Scene = ({ progress }: { progress: number }) => {
  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 4, 5]} intensity={1.2} />
      <directionalLight position={[-3, -2, 2]} intensity={0.4} color="#c9a84c" />
      {[0, 1, 2].map((i) => (
        <Card3D key={i} index={i} progress={progress} highlight={i === 1} />
      ))}
    </>
  );
};

const IntroAnimation = () => {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);
  const startRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    // Guards
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    try {
      if (localStorage.getItem(STORAGE_KEY)) return;
    } catch { /* ignore */ }

    setVisible(true);
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch { /* ignore */ }

    const tick = (t: number) => {
      if (startRef.current == null) startRef.current = t;
      const elapsed = t - startRef.current;
      const p = Math.min(1, elapsed / DURATION);
      setProgress(p);
      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setFadingOut(true);
        setTimeout(() => setVisible(false), 500);
      }
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const skip = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setFadingOut(true);
    setTimeout(() => setVisible(false), 300);
  };

  useEffect(() => {
    if (!visible) return;
    const onScroll = () => skip();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onScroll, { passive: true });
    window.addEventListener('touchmove', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onScroll);
      window.removeEventListener('touchmove', onScroll);
    };
  }, [visible]);

  if (!visible) return null;

  const captionOpacity = Math.max(0, Math.min(1, (progress - 0.6) / 0.2));

  return (
    <div
      className="fixed inset-0 z-[200] bg-background flex flex-col items-center justify-center transition-opacity duration-500"
      style={{ opacity: fadingOut ? 0 : 1, pointerEvents: fadingOut ? 'none' : 'auto' }}
      aria-hidden={fadingOut}
      role="presentation"
    >
      <div className="absolute inset-0">
        <Canvas
          camera={{ position: [0, 0, 5.5], fov: 38 }}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true }}
        >
          <Scene progress={progress} />
        </Canvas>
      </div>

      <div
        className="relative z-10 mt-[28vh] text-center px-6 pointer-events-none"
        style={{ opacity: captionOpacity, transition: 'opacity 300ms ease' }}
      >
        <p className="section-label mb-3">SpendSmart</p>
        <h2 className="font-display text-3xl sm:text-4xl md:text-5xl text-foreground tracking-tight">
          We pick the <span className="italic text-muted-foreground">best card</span> for every spend.
        </h2>
      </div>

      <button
        type="button"
        onClick={skip}
        className="absolute bottom-6 right-6 text-xs text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-full border border-border bg-background/60 backdrop-blur"
      >
        Skip
      </button>
    </div>
  );
};

export default IntroAnimation;
