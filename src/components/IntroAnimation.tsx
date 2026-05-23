import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';
import { useIsMobile } from '@/hooks/use-mobile';



const STORAGE_KEY = 'spendsmart_intro_seen_v1';
const DURATION = 5200; // ms — fan out + settle
const HOLD = 2200; // ms — keep text on screen after animation completes

type CardStyle = {
  body: string;
  accent: string;
  text: string;
  label: string;
  number: string;
  network: string;
};

// Editorial palette — warm sand, ink, gold (matches SpendSmart brand)
const CARD_STYLES: CardStyle[] = [
  {
    body: '#e8e0d1', // warm sand
    accent: '#c9a84c', // gold chip
    text: '#2d2d2d',
    label: 'EVERYDAY',
    number: '4521  ••••  ••••  1080',
    network: 'VISA',
  },
  {
    body: '#0d0d0d', // ink (winner)
    accent: '#c9a84c', // gold
    text: '#f5f3ee',
    label: 'BEST PICK',
    number: '5412  ••••  ••••  2240',
    network: 'INFINIA',
  },
  {
    body: '#3d3328', // deep espresso
    accent: '#a89070',
    text: '#f5f3ee',
    label: 'TRAVEL',
    number: '3782  ••••  ••••  9007',
    network: 'AMEX',
  },
];

type CardProps = {
  index: number;
  progress: number;
  highlight: boolean;
  isMobile?: boolean;
};

const Card3D = ({ index, progress, highlight, isMobile = false }: CardProps) => {

  const group = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Mesh>(null);
  const style = CARD_STYLES[index];

  // Fanned-out target positions
  const spacing = isMobile ? 1.15 : 1.7;
  const targetX = (index - 1) * spacing;
  const targetRotZ = (index - 1) * (isMobile ? 0.2 : 0.16);
  const targetY = index === 1 ? 0.15 : -0.05;


  useFrame((state) => {
    if (!group.current) return;
    const p = Math.min(1, progress);
    const fanIn = Math.min(1, p / 0.55);
    const eased = 1 - Math.pow(1 - fanIn, 3);

    const startX = 0;
    const startRot = -0.55;
    group.current.position.x = startX + (targetX - startX) * eased;
    group.current.position.y = targetY * eased;
    group.current.position.z = -0.12 * index + (highlight ? 0.35 : 0) * Math.max(0, (p - 0.55) / 0.25);
    group.current.rotation.z = startRot + (targetRotZ - startRot) * eased;
    group.current.rotation.y = (1 - eased) * 0.7;

    if (highlight) {
      const liftP = Math.max(0, Math.min(1, (p - 0.55) / 0.25));
      group.current.position.y += liftP * 0.3;
      // subtle idle sway after settle
      const t = state.clock.elapsedTime;
      group.current.rotation.y += Math.sin(t * 1.4) * 0.04 * liftP;
      group.current.rotation.x = Math.sin(t * 1.1) * 0.03 * liftP;
      if (glow.current) {
        const m = glow.current.material as THREE.MeshBasicMaterial;
        m.opacity = liftP * 0.32;
      }
    }
  });

  // Credit card dimensions (85.6 × 53.98 mm ≈ 1.586:1)
  const W = 2.4;
  const H = 1.51;
  const D = 0.05;

  return (
    <group ref={group}>
      {highlight && (
        <mesh ref={glow} position={[0, 0, -0.06]}>
          <planeGeometry args={[W + 1.4, H + 1.4]} />
          <meshBasicMaterial color="#c9a84c" transparent opacity={0} />
        </mesh>
      )}

      {/* Card body with rounded corners */}
      <RoundedBox args={[W, H, D]} radius={0.09} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial
          color={style.body}
          metalness={highlight ? 0.85 : 0.55}
          roughness={highlight ? 0.22 : 0.4}
        />
      </RoundedBox>

      {/* Subtle diagonal sheen stripe */}
      <mesh position={[-W * 0.15, H * 0.05, D / 2 + 0.001]} rotation={[0, 0, -0.35]}>
        <planeGeometry args={[W * 1.4, 0.18]} />
        <meshBasicMaterial color={style.text} transparent opacity={0.04} />
      </mesh>

      {/* Chip */}
      <RoundedBox
        args={[0.32, 0.24, 0.02]}
        radius={0.04}
        smoothness={3}
        position={[-W / 2 + 0.32, H / 2 - 0.32, D / 2 + 0.01]}
      >
        <meshStandardMaterial color={style.accent} metalness={0.95} roughness={0.25} />
      </RoundedBox>

      {/* Chip inner lines */}
      {[-0.05, 0.05].map((y) => (
        <mesh
          key={y}
          position={[-W / 2 + 0.32, H / 2 - 0.32 + y, D / 2 + 0.022]}
        >
          <planeGeometry args={[0.22, 0.012]} />
          <meshBasicMaterial color={style.body} transparent opacity={0.35} />
        </mesh>
      ))}

      {/* Contactless icon (arcs simulated with thin rings) */}
      <mesh
        position={[-W / 2 + 0.78, H / 2 - 0.32, D / 2 + 0.012]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <ringGeometry args={[0.07, 0.085, 16, 1, 0, Math.PI * 0.6]} />
        <meshBasicMaterial color={style.accent} transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh
        position={[-W / 2 + 0.78, H / 2 - 0.32, D / 2 + 0.012]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <ringGeometry args={[0.11, 0.125, 16, 1, 0, Math.PI * 0.6]} />
        <meshBasicMaterial color={style.accent} transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>

      {/* Category label (top-right) */}
      <Text
        position={[W / 2 - 0.18, H / 2 - 0.22, D / 2 + 0.01]}
        fontSize={0.11}
        color={style.accent}
        anchorX="right"
        anchorY="middle"
        letterSpacing={0.12}
      >
        {style.label}
      </Text>

      {/* Card number */}
      <Text
        position={[0, -0.05, D / 2 + 0.01]}
        fontSize={0.16}
        color={style.text}
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.06}
      >
        {style.number}
      </Text>

      {/* Cardholder name */}
      <Text
        position={[-W / 2 + 0.18, -H / 2 + 0.22, D / 2 + 0.01]}
        fontSize={0.085}
        color={style.text}
        anchorX="left"
        anchorY="middle"
        letterSpacing={0.18}
      >
        SPENDSMART
      </Text>

      {/* Network logo (bottom-right) */}
      <Text
        position={[W / 2 - 0.18, -H / 2 + 0.22, D / 2 + 0.01]}
        fontSize={0.16}
        color={style.accent}
        anchorX="right"
        anchorY="middle"
        font={undefined}
        letterSpacing={0.04}
      >
        {style.network}
      </Text>
    </group>
  );
};

const Scene = ({ progress, isMobile }: { progress: number; isMobile: boolean }) => {
  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight position={[3, 4, 5]} intensity={1.1} />
      <directionalLight position={[-3, -2, 2]} intensity={0.35} color="#c9a84c" />
      <pointLight position={[0, 1.2, 2]} intensity={0.4} color="#fff5e0" />
      {[0, 1, 2].map((i) => (
        <Card3D key={i} index={i} progress={progress} highlight={i === 1} isMobile={isMobile} />
      ))}
    </>
  );
};


const IntroAnimation = () => {
  const isMobile = useIsMobile();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);
  const startRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);


  useEffect(() => {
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
      }
      // No auto-dismiss — user must scroll to continue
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
          camera={{ position: [0, 0, isMobile ? 7 : 5.5], fov: isMobile ? 42 : 38 }}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true }}
        >
          <Scene progress={progress} isMobile={isMobile} />
        </Canvas>
      </div>


      <div
        className="relative z-10 mt-[55vh] sm:mt-[30vh] text-center px-6 pointer-events-none"
        style={{ opacity: captionOpacity, transition: 'opacity 300ms ease' }}
      >
        <p className="section-label mb-3">SpendSmart</p>
        <h2 className="font-display text-2xl sm:text-4xl md:text-5xl text-foreground tracking-tight">
          We pick the <span className="italic text-muted-foreground">best card</span> for every spend.
        </h2>
      </div>


      {/* Scroll hint */}
      <div
        className="absolute bottom-10 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2 pointer-events-none"
        style={{ opacity: captionOpacity, transition: 'opacity 300ms ease' }}
      >
        <span className="section-label text-muted-foreground">Scroll down for more</span>
        <span className="text-foreground/60 animate-bounce text-lg leading-none">↓</span>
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
