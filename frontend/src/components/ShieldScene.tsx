import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ShieldCheck } from "lucide-react";

export default function ShieldScene() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      setFallback(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, host.clientWidth / host.clientHeight, 0.1, 100);
    camera.position.set(0, 0, 6);
    scene.add(new THREE.AmbientLight(0x9dbfff, 2.2));
    const keyLight = new THREE.PointLight(0x3de0df, 38, 15);
    keyLight.position.set(2, 2, 4);
    scene.add(keyLight);
    const violetLight = new THREE.PointLight(0x7457ff, 25, 12);
    violetLight.position.set(-2, -1, 2);
    scene.add(violetLight);

    const shape = new THREE.Shape();
    shape.moveTo(-1.05, 0.86);
    shape.lineTo(1.05, 0.86);
    shape.lineTo(0.9, -0.2);
    shape.quadraticCurveTo(0.68, -0.8, 0, -1.26);
    shape.quadraticCurveTo(-0.68, -0.8, -0.9, -0.2);
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.09,
      bevelThickness: 0.08,
    });
    geometry.center();
    const shield = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: 0x12283a,
        metalness: 0.64,
        roughness: 0.26,
        emissive: 0x07313a,
        emissiveIntensity: 0.8,
      }),
    );
    scene.add(shield);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry, 18),
      new THREE.LineBasicMaterial({ color: 0x68f1e7, transparent: true, opacity: 0.76 }),
    );
    shield.add(edges);

    const particleCount = 190;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 5.2;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 4.6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2.5;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particles = new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({ color: 0x77cfd7, size: 0.018, transparent: true, opacity: 0.55 }),
    );
    scene.add(particles);

    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;
    let currentX = 0;
    let currentY = 0;
    const onPointerMove = (event: PointerEvent) => {
      const bounds = host.getBoundingClientRect();
      pointerX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.44;
      pointerY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 0.3;
    };
    const render = () => {
      frame = requestAnimationFrame(render);
      currentX += (pointerX - currentX) * 0.035;
      currentY += (pointerY - currentY) * 0.035;
      if (!reducedMotion) {
        shield.rotation.y = Math.sin(performance.now() * 0.00036) * 0.13 + currentX;
        shield.rotation.x = currentY;
        particles.rotation.y += 0.00025;
      }
      renderer.render(scene, camera);
    };
    const resize = () => {
      if (!host.clientWidth || !host.clientHeight) return;
      camera.aspect = host.clientWidth / host.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
    };
    host.addEventListener("pointermove", onPointerMove);
    window.addEventListener("resize", resize);
    render();

    return () => {
      cancelAnimationFrame(frame);
      host.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", resize);
      geometry.dispose();
      particleGeometry.dispose();
      shield.material.dispose();
      edges.material.dispose();
      particles.material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div className="shield-scene" ref={hostRef} aria-hidden="true">
      {fallback && (
        <div className="shield-fallback">
          <ShieldCheck size={116} strokeWidth={1.2} />
        </div>
      )}
    </div>
  );
}

