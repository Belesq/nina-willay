import { useEffect, useRef } from 'react';
import * as THREE from 'three';

function makeRidge(color, z, scale, seed) {
  const shape = new THREE.Shape();
  shape.moveTo(-8, -2.4);
  for (let i = 0; i <= 80; i += 1) {
    const x = -8 + (i / 80) * 16;
    const peaks = [
      [-5.2, 1.2, 1.1], [-2.7, 2.7, 1.25], [0.2, 1.45, 1.5],
      [2.5, 2.25, 1.05], [5.5, 1.2, 1.4],
    ];
    let y = -0.55;
    for (const [center, height, width] of peaks) {
      y += height * Math.exp(-((x - center - seed) ** 2) / (2 * width ** 2));
    }
    y += 0.1 * Math.sin(x * 1.1 + seed);
    shape.lineTo(x, y * scale - 1.1);
  }
  shape.lineTo(8, -2.4);
  shape.closePath();
  const geometry = new THREE.ShapeGeometry(shape, 48);
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.96, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.z = z;
  return mesh;
}

export default function ValleyScene() {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      return undefined;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 0.8, 15);
    camera.lookAt(0, 0.2, 0);
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);

    const ridges = [
      makeRidge('#a8ae83', -2.6, 0.82, -0.36),
      makeRidge('#758565', -1.8, 0.94, 0.18),
      makeRidge('#496b50', -1, 1.04, -0.12),
    ];
    ridges.forEach((ridge) => scene.add(ridge));

    const sunGeometry = new THREE.SphereGeometry(0.42, 24, 16);
    const sunMaterial = new THREE.MeshBasicMaterial({ color: '#d65a2d' });
    const sun = new THREE.Mesh(sunGeometry, sunMaterial);
    sun.position.set(4.1, 0.88, -0.7);
    scene.add(sun);

    const windGeometry = new THREE.BufferGeometry();
    const windPoints = [];
    for (let i = 0; i < 34; i += 1) {
      windPoints.push((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 3.8 + 0.1, -0.35 + Math.random() * 0.2);
    }
    windGeometry.setAttribute('position', new THREE.Float32BufferAttribute(windPoints, 3));
    const windMaterial = new THREE.PointsMaterial({ color: '#fff3d6', size: 0.035, transparent: true, opacity: 0.7, depthWrite: false });
    const wind = new THREE.Points(windGeometry, windMaterial);
    scene.add(wind);

    let width = 1;
    let height = 1;
    let inView = false;
    let pointerX = 0;
    let pointerY = 0;
    let lastFrame = 0;
    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const onPointerMove = (event) => {
      const rect = host.getBoundingClientRect();
      pointerX = (event.clientX - rect.left) / rect.width - 0.5;
      pointerY = (event.clientY - rect.top) / rect.height - 0.5;
    };
    let visibility;
    if (!reduceMotion) {
      host.addEventListener('pointermove', onPointerMove, { passive: true });
      visibility = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (!inView) renderer.setAnimationLoop(null);
        else renderer.setAnimationLoop(render);
      }, { threshold: 0.02 });
      visibility.observe(host);
    }

    function render(time) {
      if (time - lastFrame < 32) return;
      lastFrame = time;
      camera.position.x += (pointerX * 0.36 - camera.position.x) * 0.035;
      camera.position.y += (0.8 - pointerY * 0.18 - camera.position.y) * 0.035;
      camera.lookAt(0, 0.2, 0);
      sun.position.y = 0.88 + Math.sin(time * 0.00032) * 0.07;
      const positions = windGeometry.attributes.position;
      for (let i = 0; i < positions.count; i += 1) {
        const nextX = positions.getX(i) + 0.008;
        positions.setX(i, nextX > 7.2 ? -7.2 : nextX);
      }
      positions.needsUpdate = true;
      renderer.render(scene, camera);
    }
    renderer.render(scene, camera);

    return () => {
      visibility?.disconnect();
      observer.disconnect();
      host.removeEventListener('pointermove', onPointerMove);
      renderer.setAnimationLoop(null);
      renderer.dispose();
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => material.dispose());
      });
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="valley-scene" aria-hidden="true" />;
}
