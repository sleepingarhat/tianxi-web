import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Box3, Mesh, Vector3 } from "three";
import type { Group } from "three";
import model from "@/assets/tianxi_mascot_3d.glb.asset.json";
import { FRONT_YAW, mascotYaw } from "./mascot-motion";

const BOB_SPEED = 2.2;
const BOB_HEIGHT = 0.03;
const FOV = 35;
const DIST = 2.2;
// 可見半高（fov 35、距離 2.2）；留返約兩成邊位，蹄同尾都唔會出框。
const V = Math.tan((FOV / 2) * Math.PI / 180) * DIST;
const MARGIN = 0.82;

function Horse({ active }: { active: boolean }) {
  const { scene } = useGLTF(model.url);
  const ref = useRef<Group>(null);
  const elapsed = useRef(0);
  // 用模型實際頂點計水平半徑同半高，再按可見範圍縮放；轉動時都唔會切邊。
  const fit = useMemo(() => {
    const box = new Box3().setFromObject(scene);
    const center = box.getCenter(new Vector3());
    let radius = 0;
    let halfH = 0;
    const v = new Vector3();
    scene.updateWorldMatrix(true, true);
    scene.traverse((o) => {
      const pos = (o as Mesh).geometry?.attributes?.["position"];
      if (!pos) return;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4((o as Mesh).matrixWorld).sub(center);
        radius = Math.max(radius, Math.hypot(v.x, v.z));
        halfH = Math.max(halfH, Math.abs(v.y));
      }
    });
    const k = Math.min((V * MARGIN) / radius, (V * MARGIN) / halfH);
    return { k, x: -center.x * k, y: -center.y * k, z: -center.z * k };
  }, [scene]);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    elapsed.current += Math.min(delta, 0.05);
    const t = elapsed.current;
    g.position.y = Math.abs(Math.sin(t * BOB_SPEED)) * BOB_HEIGHT * (active ? 2 : 1);
    const target = mascotYaw(t, active);
    g.rotation.y += (target - g.rotation.y) * (1 - Math.exp(-8 * Math.min(delta, 0.05)));
    g.rotation.z = Math.sin(t * BOB_SPEED) * 0.04;
  });
  return (
    <group ref={ref} rotation={[0, FRONT_YAW, 0]}>
      <primitive object={scene} scale={fit.k} position={[fit.x, fit.y, fit.z]} />
    </group>
  );
}

/** 3D 天喜吉祥物（客戶端專用，延遲載入）。 */
export default function Mascot3D({ active }: { active: boolean }) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 0, DIST], fov: FOV }} gl={{ alpha: true, antialias: true }} style={{ pointerEvents: "none" }}>
      <ambientLight intensity={1.1} />
      <directionalLight position={[2, 3, 2]} intensity={1.6} />
      <directionalLight position={[-2, 1, -1]} intensity={0.6} color="#e8c77a" />
      <Suspense fallback={null}><Horse active={active} /></Suspense>
    </Canvas>
  );
}
