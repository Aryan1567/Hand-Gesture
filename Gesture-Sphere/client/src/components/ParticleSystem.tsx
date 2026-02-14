import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useParticlePlayground, ParticleTemplate } from "@/lib/stores/useParticlePlayground";

const vertexShader = `
  uniform float uTime;
  uniform float uSpread;
  uniform float uScale;
  uniform float uNoiseStrength;
  uniform float uEmissionIntensity;
  uniform float uParticleSize;
  
  attribute vec3 aBasePosition;
  attribute float aRandomOffset;
  attribute vec3 aVelocity;
  
  varying float vAlpha;
  varying float vDistance;
  
  void main() {
    vec3 pos = aBasePosition * uSpread * uScale;
    
    float noiseX = sin(uTime * 0.5 + aRandomOffset * 6.28) * uNoiseStrength;
    float noiseY = cos(uTime * 0.7 + aRandomOffset * 6.28) * uNoiseStrength;
    float noiseZ = sin(uTime * 0.3 + aRandomOffset * 3.14) * uNoiseStrength;
    
    pos += vec3(noiseX, noiseY, noiseZ) * 0.5;
    pos += aVelocity * sin(uTime + aRandomOffset * 10.0) * 0.1;
    
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    
    float sizeAttenuation = 300.0 / -mvPosition.z;
    gl_PointSize = uParticleSize * sizeAttenuation * (0.8 + uEmissionIntensity * 0.4);
    
    vDistance = length(pos);
    vAlpha = smoothstep(10.0, 0.0, vDistance) * (0.6 + uEmissionIntensity * 0.4);
  }
`;

const fragmentShader = `
  uniform vec3 uColor;
  uniform float uTime;
  uniform int uTemplate;
  
  varying float vAlpha;
  varying float vDistance;
  
  void main() {
    vec2 center = gl_PointCoord - vec2(0.5);
    float dist = length(center);
    
    float alpha = 0.0;
    vec3 color = uColor;
    
    if (uTemplate == 0) {
      vec2 p = center * 2.0;
      float heart = pow(p.x * p.x + p.y * p.y - 0.3, 3.0) - p.x * p.x * p.y * p.y * p.y;
      alpha = heart < 0.0 ? 1.0 : 0.0;
      alpha *= smoothstep(0.5, 0.3, dist);
    }
    else if (uTemplate == 1) {
      float angle = atan(center.y, center.x);
      float petals = 5.0;
      float r = 0.3 + 0.15 * cos(angle * petals);
      alpha = smoothstep(r, r - 0.1, dist);
    }
    else if (uTemplate == 2) {
      float ring = abs(dist - 0.3) < 0.08 ? 1.0 : 0.0;
      float planet = dist < 0.15 ? 1.0 : 0.0;
      alpha = max(ring * 0.7, planet);
    }
    else if (uTemplate == 3) {
      float body = smoothstep(0.4, 0.35, dist);
      float head = smoothstep(0.25, 0.2, length(center - vec2(0.0, 0.15)));
      alpha = max(body * 0.8, head);
    }
    else if (uTemplate == 4) {
      float spark = smoothstep(0.5, 0.0, dist);
      float glow = exp(-dist * 4.0);
      alpha = spark * glow * 2.0;
      float hue = fract(atan(center.y, center.x) / 6.28 + uTime * 0.1);
      color = mix(uColor, vec3(1.0, 0.8, 0.2), hue * 0.5);
    }
    else if (uTemplate == 5) {
      float spiral = smoothstep(0.5, 0.0, dist);
      float glow = exp(-dist * 3.0);
      alpha = spiral * glow * 1.5;
      float angle = atan(center.y, center.x);
      color = mix(uColor, vec3(0.5, 0.3, 1.0), fract(angle / 6.28 + uTime * 0.05) * 0.6);
    }
    else if (uTemplate == 6) {
      float helix = smoothstep(0.4, 0.0, dist);
      alpha = helix * 1.2;
      color = mix(uColor, vec3(0.2, 1.0, 0.6), sin(dist * 10.0 + uTime) * 0.5 + 0.5);
    }
    else if (uTemplate == 7) {
      float wave = smoothstep(0.5, 0.0, dist);
      float glow = exp(-dist * 2.5);
      alpha = wave * glow * 1.8;
      color = mix(uColor, vec3(0.3, 0.8, 1.0), sin(center.x * 8.0 + uTime * 2.0) * 0.3 + 0.5);
    }
    else {
      alpha = smoothstep(0.5, 0.0, dist);
    }
    
    alpha *= vAlpha;
    
    if (alpha < 0.01) discard;
    
    gl_FragColor = vec4(color, alpha);
  }
`;

function generateTemplatePositions(template: ParticleTemplate, count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  
  switch (template) {
    case "hearts": {
      for (let i = 0; i < count; i++) {
        const t = (i / count) * Math.PI * 2;
        const layer = Math.random() * 2 - 1;
        const x = 16 * Math.pow(Math.sin(t), 3) * 0.15;
        const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.15;
        const z = layer * 2;
        const noise = (Math.random() - 0.5) * 0.5;
        positions[i * 3] = x + noise;
        positions[i * 3 + 1] = y + noise;
        positions[i * 3 + 2] = z + noise;
      }
      break;
    }
    case "flowers": {
      for (let i = 0; i < count; i++) {
        const petals = 6;
        const angle = (i / count) * Math.PI * 2 * petals;
        const r = 1.5 + Math.sin(angle * petals) * 0.8;
        const phi = Math.acos(2 * Math.random() - 1);
        const theta = angle;
        const x = r * Math.sin(phi) * Math.cos(theta);
        const y = r * Math.sin(phi) * Math.sin(theta);
        const z = r * Math.cos(phi);
        const noise = (Math.random() - 0.5) * 0.3;
        positions[i * 3] = x + noise;
        positions[i * 3 + 1] = y + noise;
        positions[i * 3 + 2] = z + noise;
      }
      break;
    }
    case "saturn": {
      for (let i = 0; i < count; i++) {
        const isRing = Math.random() > 0.4;
        if (isRing) {
          const angle = Math.random() * Math.PI * 2;
          const r = 2.5 + Math.random() * 1.5;
          const x = r * Math.cos(angle);
          const y = (Math.random() - 0.5) * 0.3;
          const z = r * Math.sin(angle);
          positions[i * 3] = x;
          positions[i * 3 + 1] = y;
          positions[i * 3 + 2] = z;
        } else {
          const phi = Math.acos(2 * Math.random() - 1);
          const theta = Math.random() * Math.PI * 2;
          const r = 1.2 * Math.random();
          const x = r * Math.sin(phi) * Math.cos(theta);
          const y = r * Math.sin(phi) * Math.sin(theta);
          const z = r * Math.cos(phi);
          positions[i * 3] = x;
          positions[i * 3 + 1] = y;
          positions[i * 3 + 2] = z;
        }
      }
      break;
    }
    case "buddha": {
      for (let i = 0; i < count; i++) {
        const section = Math.random();
        let x, y, z;
        
        if (section < 0.3) {
          const phi = Math.acos(2 * Math.random() - 1);
          const theta = Math.random() * Math.PI * 2;
          const r = 0.8;
          x = r * Math.sin(phi) * Math.cos(theta);
          y = r * Math.sin(phi) * Math.sin(theta) + 2;
          z = r * Math.cos(phi);
        } else if (section < 0.7) {
          const angle = Math.random() * Math.PI * 2;
          const r = 1.2 + Math.random() * 0.3;
          const h = Math.random() * 2 - 1;
          x = r * Math.cos(angle);
          y = h;
          z = r * Math.sin(angle);
        } else {
          const angle = Math.random() * Math.PI * 2;
          const r = 1.8 * (1 - Math.abs(Math.random() - 0.5));
          x = r * Math.cos(angle);
          y = -1.5 + Math.random() * 0.5;
          z = r * Math.sin(angle);
        }
        
        const noise = (Math.random() - 0.5) * 0.2;
        positions[i * 3] = x + noise;
        positions[i * 3 + 1] = y + noise;
        positions[i * 3 + 2] = z + noise;
      }
      break;
    }
    case "fireworks": {
      for (let i = 0; i < count; i++) {
        const phi = Math.acos(2 * Math.random() - 1);
        const theta = Math.random() * Math.PI * 2;
        const r = 2 + Math.random() * 2;
        const x = r * Math.sin(phi) * Math.cos(theta);
        const y = r * Math.sin(phi) * Math.sin(theta);
        const z = r * Math.cos(phi);
        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;
      }
      break;
    }
    case "galaxy": {
      for (let i = 0; i < count; i++) {
        const armCount = 4;
        const arm = Math.floor(Math.random() * armCount);
        const armAngle = (arm / armCount) * Math.PI * 2;
        const distFromCenter = Math.random() * 4;
        const spiralAngle = distFromCenter * 1.5;
        const angle = armAngle + spiralAngle;
        const spread = 0.3 * distFromCenter;
        const x = distFromCenter * Math.cos(angle) + (Math.random() - 0.5) * spread;
        const y = (Math.random() - 0.5) * 0.3 * (1 - distFromCenter / 4);
        const z = distFromCenter * Math.sin(angle) + (Math.random() - 0.5) * spread;
        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;
      }
      break;
    }
    case "dna": {
      for (let i = 0; i < count; i++) {
        const t = (i / count) * Math.PI * 8;
        const y = (i / count) * 8 - 4;
        const strand = Math.random() > 0.5 ? 1 : -1;
        const r = 1.2;
        
        if (Math.random() > 0.7) {
          const bridgeT = t + (strand > 0 ? 0 : Math.PI);
          const bridgeR = r * Math.random();
          const x = bridgeR * Math.cos(bridgeT);
          const z = bridgeR * Math.sin(bridgeT);
          positions[i * 3] = x;
          positions[i * 3 + 1] = y;
          positions[i * 3 + 2] = z;
        } else {
          const offset = strand * Math.PI;
          const x = r * Math.cos(t + offset) + (Math.random() - 0.5) * 0.2;
          const z = r * Math.sin(t + offset) + (Math.random() - 0.5) * 0.2;
          positions[i * 3] = x;
          positions[i * 3 + 1] = y + (Math.random() - 0.5) * 0.1;
          positions[i * 3 + 2] = z;
        }
      }
      break;
    }
    case "wave": {
      for (let i = 0; i < count; i++) {
        const x = (Math.random() - 0.5) * 8;
        const z = (Math.random() - 0.5) * 8;
        const dist = Math.sqrt(x * x + z * z);
        const y = Math.sin(dist * 2) * Math.exp(-dist * 0.3) * 2;
        const noise = (Math.random() - 0.5) * 0.3;
        positions[i * 3] = x;
        positions[i * 3 + 1] = y + noise;
        positions[i * 3 + 2] = z;
      }
      break;
    }
  }
  
  return positions;
}

function getTemplateIndex(template: ParticleTemplate): number {
  const templateMap: Record<ParticleTemplate, number> = {
    hearts: 0,
    flowers: 1,
    saturn: 2,
    buddha: 3,
    fireworks: 4,
    galaxy: 5,
    dna: 6,
    wave: 7,
  };
  return templateMap[template];
}

function hexToRgb(hex: string): THREE.Vector3 {
  if (hex.startsWith("hsl")) {
    const match = hex.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
    if (match) {
      const h = parseInt(match[1]) / 360;
      const s = parseInt(match[2]) / 100;
      const l = parseInt(match[3]) / 100;
      const color = new THREE.Color();
      color.setHSL(h, s, l);
      return new THREE.Vector3(color.r, color.g, color.b);
    }
  }
  
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (result) {
    return new THREE.Vector3(
      parseInt(result[1], 16) / 255,
      parseInt(result[2], 16) / 255,
      parseInt(result[3], 16) / 255
    );
  }
  return new THREE.Vector3(1, 0.4, 0.6);
}

export function ParticleSystem() {
  const meshRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  
  const { settings, targetSpread, targetScale, gesture, cameraEnabled } = useParticlePlayground();
  
  const currentSpread = useRef(1);
  const currentScale = useRef(1);
  
  const { geometry } = useMemo(() => {
    const count = settings.particleCount;
    const positions = generateTemplatePositions(settings.template, count);
    const offsets = new Float32Array(count);
    const vels = new Float32Array(count * 3);
    
    for (let i = 0; i < count; i++) {
      offsets[i] = Math.random();
      vels[i * 3] = (Math.random() - 0.5) * 0.5;
      vels[i * 3 + 1] = (Math.random() - 0.5) * 0.5;
      vels[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
    }
    
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions.slice(), 3));
    geo.setAttribute("aBasePosition", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aRandomOffset", new THREE.BufferAttribute(offsets, 1));
    geo.setAttribute("aVelocity", new THREE.BufferAttribute(vels, 3));
    
    return { geometry: geo };
  }, [settings.particleCount, settings.template]);
  
  useEffect(() => {
    if (geometry) {
      const newPositions = generateTemplatePositions(settings.template, settings.particleCount);
      geometry.setAttribute("aBasePosition", new THREE.BufferAttribute(newPositions, 3));
      geometry.setAttribute("position", new THREE.BufferAttribute(newPositions.slice(), 3));
    }
  }, [settings.template, geometry, settings.particleCount]);
  
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSpread: { value: 1 },
      uScale: { value: 1 },
      uNoiseStrength: { value: settings.noiseStrength },
      uEmissionIntensity: { value: 1 },
      uParticleSize: { value: settings.particleSize },
      uColor: { value: hexToRgb(settings.color) },
      uTemplate: { value: getTemplateIndex(settings.template) },
    }),
    []
  );
  
  useFrame((state, delta) => {
    if (!materialRef.current) return;
    
    materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    
    const lerpFactor = 1 - Math.exp(-8 * delta);
    
    if (cameraEnabled && gesture.isTracking) {
      currentSpread.current += (targetSpread - currentSpread.current) * lerpFactor;
      currentScale.current += (targetScale - currentScale.current) * lerpFactor;
    } else {
      currentSpread.current += (settings.spread - currentSpread.current) * lerpFactor * 0.5;
      currentScale.current += (settings.scale - currentScale.current) * lerpFactor * 0.5;
    }
    
    materialRef.current.uniforms.uSpread.value = currentSpread.current;
    materialRef.current.uniforms.uScale.value = currentScale.current;
    materialRef.current.uniforms.uNoiseStrength.value = settings.noiseStrength;
    materialRef.current.uniforms.uEmissionIntensity.value = settings.emissionIntensity;
    materialRef.current.uniforms.uParticleSize.value = settings.particleSize;
    materialRef.current.uniforms.uColor.value = hexToRgb(settings.color);
    materialRef.current.uniforms.uTemplate.value = getTemplateIndex(settings.template);
    
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * settings.rotationSpeed;
    }
  });
  
  return (
    <points ref={meshRef} geometry={geometry}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
