import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { CampusConfig, Block, Room, BuildingPalette } from '../types/index.ts';
import {
  Layers, Wind, RotateCcw, Palette, Lightbulb, Sun, Moon, Sunset,
  Sparkles, Sliders, Check, ArrowLeftRight, Save, Radio, Eye, ChevronDown, ChevronUp
} from 'lucide-react';

interface DigitalTwin3DProps {
  campus: CampusConfig;
  onSelectRoom: (room: Room, block: Block) => void;
  onUpdateCampus?: (newCampus: CampusConfig) => void;
}

// Curated 2-Color Architectural Palettes (Primary Facade + Secondary Accent Trim)
export const PALETTE_PRESETS: Array<{ id: string; name: string; primary: string; accent: string; description: string }> = [
  {
    id: 'cyber_azure_amber',
    name: 'Cyber Azure & Amber Glow',
    primary: '#1e293b',
    accent: '#f59e0b',
    description: 'Deep slate monolithic facade with warm glowing golden amber trims',
  },
  {
    id: 'campus_navy_brass',
    name: 'Heritage Navy & Warm Brass',
    primary: '#0f2744',
    accent: '#eab308',
    description: 'Prestigious academic navy blue with polished metallic brass highlights',
  },
  {
    id: 'cyberpunk_cyan',
    name: 'Midnight & Electric Cyan',
    primary: '#111827',
    accent: '#06b6d4',
    description: 'High-tech dark obsidian body paired with vibrant neon cyan accent bands',
  },
  {
    id: 'alpine_crimson',
    name: 'Granite Slate & Crimson Edge',
    primary: '#334155',
    accent: '#ef4444',
    description: 'Modern alpine stone panels crowned with bold racing crimson cornices',
  },
  {
    id: 'emerald_gold',
    name: 'Emerald Campus & Champagne',
    primary: '#064e3b',
    accent: '#fbbf24',
    description: 'Lush eco-residence emerald green balanced with champagne gold balustrades',
  },
  {
    id: 'deep_violet',
    name: 'Nocturne Charcoal & Neon Violet',
    primary: '#181824',
    accent: '#a855f7',
    description: 'Sleek nocturnal charcoal with futuristic electric ultraviolet trim rings',
  },
  {
    id: 'terracotta_sand',
    name: 'Warm Terracotta & Sandstone',
    primary: '#7c2d12',
    accent: '#fdba74',
    description: 'Warm architectural baked terracotta with desert sandstone ledges',
  },
  {
    id: 'charcoal_rose',
    name: 'Industrial Iron & Neon Rose',
    primary: '#18181b',
    accent: '#f43f5e',
    description: 'Matte dark carbon facade energised by neon rose accents and canopies',
  },
];

type AtmosphereMode = 'night' | 'sunset' | 'day';

interface BlockMaterials {
  blockId: string;
  facadeMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  railPanelMat: THREE.MeshStandardMaterial;
  beaconMat?: THREE.MeshBasicMaterial;
  beaconLight?: THREE.PointLight;
}

export const DigitalTwin3D: React.FC<DigitalTwin3DProps> = ({ campus, onSelectRoom, onUpdateCampus }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string>('all');
  const [selectedFloor, setSelectedFloor] = useState<number | 'all'>('all');
  const [filterAC, setFilterAC] = useState<'all' | 'ac' | 'non-ac'>('all');

  // Palette State (2 Colors: Primary Facade and Secondary Trim)
  const initialPalette = useMemo<BuildingPalette>(() => {
    return campus.defaultPalette || {
      name: PALETTE_PRESETS[0].name,
      primaryColor: PALETTE_PRESETS[0].primary,
      accentColor: PALETTE_PRESETS[0].accent,
    };
  }, [campus.defaultPalette]);

  const [activePrimaryColor, setActivePrimaryColor] = useState<string>(initialPalette.primaryColor);
  const [activeAccentColor, setActiveAccentColor] = useState<string>(initialPalette.accentColor);
  const [activePresetId, setActivePresetId] = useState<string>('cyber_azure_amber');
  const [paletteTargetBlock, setPaletteTargetBlock] = useState<string>('all');
  const [saveSuccessNotice, setSaveSuccessNotice] = useState<string | null>(null);

  // Fancy Decorative Lighting State
  const [lightingEnabled, setLightingEnabled] = useState<boolean>(true);
  const [walkwayBulbs, setWalkwayBulbs] = useState<boolean>(true);
  const [roofBulbs, setRoofBulbs] = useState<boolean>(true);
  const [fairyLights, setFairyLights] = useState<boolean>(true);
  const [cyberBeacons, setCyberBeacons] = useState<boolean>(true);
  const [bulbIntensity, setBulbIntensity] = useState<number>(1.4);
  const [atmosphere, setAtmosphere] = useState<AtmosphereMode>('night');

  // UI Drawer State
  const [isStylePanelOpen, setIsStylePanelOpen] = useState<boolean>(true);
  const [activePanelTab, setActivePanelTab] = useState<'colors' | 'lighting'>('colors');

  const [hoveredRoomInfo, setHoveredRoomInfo] = useState<{
    roomNumber: string;
    blockName: string;
    hasAC: boolean;
    occupancy: string;
    healthScore: number;
    status: string;
  } | null>(null);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const roomMeshesRef = useRef<Array<{ mesh: THREE.Mesh; room: Room; block: Block }>>([]);
  const fairyLightsRef = useRef<Array<{ mesh: THREE.Mesh; baseIntensity: number; phase: number }>>([]);
  const beaconLightsRef = useRef<Array<{ mesh: THREE.Mesh; light?: THREE.PointLight; rotMesh?: THREE.Object3D }>>([]);
  const pointLightsRef = useRef<THREE.PointLight[]>([]);
  const buildingMaterialsMapRef = useRef<Map<string, BlockMaterials>>(new Map());

  // Dynamic color refs for initial scene assembly without triggering scene teardown
  const activePrimaryColorRef = useRef(activePrimaryColor);
  const activeAccentColorRef = useRef(activeAccentColor);
  activePrimaryColorRef.current = activePrimaryColor;
  activeAccentColorRef.current = activeAccentColor;

  // Lighting parameters ref for 60fps animation loop decoupling
  const animParamsRef = useRef({
    lightingEnabled,
    fairyLights,
    cyberBeacons,
    bulbIntensity,
  });
  animParamsRef.current = {
    lightingEnabled,
    fairyLights,
    cyberBeacons,
    bulbIntensity,
  };

  // Orbit controls state
  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });
  const cameraAngleRef = useRef({ theta: Math.PI / 4, phi: Math.PI / 3, radius: 46 });

  const updateCameraPosition = () => {
    if (!cameraRef.current) return;
    const { theta, phi, radius } = cameraAngleRef.current;
    const x = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);
    const z = radius * Math.sin(phi) * Math.cos(theta);
    cameraRef.current.position.set(x, Math.max(10, y), z);
    cameraRef.current.lookAt(0, 5, 0);
  };

  const resetCamera = () => {
    cameraAngleRef.current = { theta: Math.PI / 4, phi: Math.PI / 3, radius: 46 };
    updateCameraPosition();
  };

  // Atmosphere lighting update helper
  const updateAtmosphereLighting = (mode: AtmosphereMode, scene: THREE.Scene) => {
    const amb = scene.getObjectByName('ambient_light') as THREE.AmbientLight;
    const dir = scene.getObjectByName('main_sun') as THREE.DirectionalLight;
    const rim = scene.getObjectByName('rim_light') as THREE.DirectionalLight;
    const grid = scene.getObjectByName('ground_grid') as THREE.GridHelper;

    if (mode === 'night') {
      scene.background = new THREE.Color(0x070b16);
      scene.fog = new THREE.FogExp2(0x070b16, 0.014);
      if (amb) {
        amb.color.setHex(0x1e293b);
        amb.intensity = 0.35;
      }
      if (dir) {
        dir.color.setHex(0x38bdf8);
        dir.intensity = 0.5;
        dir.position.set(-20, 35, -20);
      }
      if (rim) {
        rim.color.setHex(0x6366f1);
        rim.intensity = 0.3;
      }
      if (grid) {
        (grid.material as THREE.Material).opacity = 0.35;
      }
    } else if (mode === 'sunset') {
      scene.background = new THREE.Color(0x1c1228);
      scene.fog = new THREE.FogExp2(0x1c1228, 0.012);
      if (amb) {
        amb.color.setHex(0xffedd5);
        amb.intensity = 0.6;
      }
      if (dir) {
        dir.color.setHex(0xf97316);
        dir.intensity = 1.3;
        dir.position.set(30, 18, 25);
      }
      if (rim) {
        rim.color.setHex(0xa855f7);
        rim.intensity = 0.5;
      }
      if (grid) {
        (grid.material as THREE.Material).opacity = 0.25;
      }
    } else {
      // Day
      scene.background = new THREE.Color(0x0f172a);
      scene.fog = new THREE.FogExp2(0x0f172a, 0.01);
      if (amb) {
        amb.color.setHex(0xffffff);
        amb.intensity = 0.85;
      }
      if (dir) {
        dir.color.setHex(0xfffaed);
        dir.intensity = 1.4;
        dir.position.set(25, 45, 25);
      }
      if (rim) {
        rim.color.setHex(0x93c5fd);
        rim.intensity = 0.4;
      }
      if (grid) {
        (grid.material as THREE.Material).opacity = 0.4;
      }
    }
  };

  // 1. Initial Scene Setup
  useEffect(() => {
    if (!mountRef.current) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const width = mountRef.current.clientWidth || 800;
    const height = mountRef.current.clientHeight || 580;
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    cameraRef.current = camera;
    updateCameraPosition();

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    rendererRef.current = renderer;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    mountRef.current.replaceChildren(renderer.domElement);

    // Baseline scene lights
    const ambientLight = new THREE.AmbientLight(0x1e293b, 0.35);
    ambientLight.name = 'ambient_light';
    scene.add(ambientLight);

    const mainSun = new THREE.DirectionalLight(0x38bdf8, 0.5);
    mainSun.name = 'main_sun';
    mainSun.position.set(-20, 35, -20);
    mainSun.castShadow = true;
    mainSun.shadow.mapSize.width = 1024;
    mainSun.shadow.mapSize.height = 1024;
    scene.add(mainSun);

    const rimLight = new THREE.DirectionalLight(0x6366f1, 0.3);
    rimLight.name = 'rim_light';
    rimLight.position.set(25, 25, 25);
    scene.add(rimLight);

    // Ground Grid
    const gridHelper = new THREE.GridHelper(90, 45, 0x334155, 0x1e293b);
    gridHelper.name = 'ground_grid';
    gridHelper.position.y = -0.05;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.35;
    scene.add(gridHelper);

    // Initial Atmosphere setup
    updateAtmosphereLighting(atmosphere, scene);

    // Raycaster
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onPointerMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const meshes = roomMeshesRef.current.map(rm => rm.mesh);
      const intersects = raycaster.intersectObjects(meshes);

      if (intersects.length > 0) {
        const hit = roomMeshesRef.current.find(rm => rm.mesh === intersects[0].object);
        if (hit) {
          const occupiedCount = hit.room.beds.filter(b => b.isOccupied).length;
          setHoveredRoomInfo({
            roomNumber: hit.room.roomNumber,
            blockName: hit.block.name,
            hasAC: hit.room.hasAC,
            occupancy: `${occupiedCount}/${hit.room.capacity} beds occupied`,
            healthScore: hit.room.healthScore,
            status: hit.room.status,
          });
          document.body.style.cursor = 'pointer';
          return;
        }
      }
      setHoveredRoomInfo(null);
      document.body.style.cursor = 'default';
    };

    const onClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const meshes = roomMeshesRef.current.map(rm => rm.mesh);
      const intersects = raycaster.intersectObjects(meshes);

      if (intersects.length > 0) {
        const hit = roomMeshesRef.current.find(rm => rm.mesh === intersects[0].object);
        if (hit) {
          onSelectRoom(hit.room, hit.block);
        }
      }
    };

    // Orbit controls
    const onMouseDown = (e: MouseEvent) => {
      isDraggingRef.current = true;
      previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
    };

    const onMouseDrag = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const deltaX = e.clientX - previousMousePositionRef.current.x;
      const deltaY = e.clientY - previousMousePositionRef.current.y;

      cameraAngleRef.current.theta -= deltaX * 0.008;
      cameraAngleRef.current.phi = Math.max(0.12, Math.min(Math.PI / 2.1, cameraAngleRef.current.phi - deltaY * 0.008));

      updateCameraPosition();
      previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
    };

    const onMouseUp = () => {
      isDraggingRef.current = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cameraAngleRef.current.radius = Math.max(14, Math.min(95, cameraAngleRef.current.radius + e.deltaY * 0.05));
      updateCameraPosition();
    };

    const dom = renderer.domElement;
    dom.addEventListener('mousemove', onPointerMove);
    dom.addEventListener('click', onClick);
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseDrag);
    window.addEventListener('mouseup', onMouseUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    // Animation Loop with Fairy Light twinkle and Beacon pulse
    let animId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();
      const { lightingEnabled: litOn, fairyLights: fairyOn, cyberBeacons: beaconOn, bulbIntensity: curIntensity } = animParamsRef.current;

      // Twinkle fairy lights gently
      if (fairyLightsRef.current.length > 0 && litOn && fairyOn) {
        for (let i = 0; i < fairyLightsRef.current.length; i++) {
          const fl = fairyLightsRef.current[i];
          const mat = fl.mesh.material as THREE.MeshBasicMaterial;
          const shimmer = 0.8 + 0.35 * Math.sin(elapsedTime * 3.5 + fl.phase);
          mat.opacity = Math.min(1.0, shimmer);
        }
      }

      // Pulse and rotate cyber beacons
      if (beaconLightsRef.current.length > 0) {
        for (let i = 0; i < beaconLightsRef.current.length; i++) {
          const item = beaconLightsRef.current[i];
          if (item.rotMesh) {
            item.rotMesh.rotation.y = elapsedTime * 1.2;
          }
          if (item.light && litOn && beaconOn) {
            const pulse = 1.0 + 0.45 * Math.sin(elapsedTime * 4.0 + i);
            item.light.intensity = curIntensity * pulse * 1.5;
          }
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!mountRef.current || !renderer || !camera) return;
      const w = mountRef.current.clientWidth;
      const h = mountRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('mousemove', onPointerMove);
      dom.removeEventListener('click', onClick);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseDrag);
      window.removeEventListener('mouseup', onMouseUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  // Update atmosphere whenever mode changes
  useEffect(() => {
    if (sceneRef.current) {
      updateAtmosphereLighting(atmosphere, sceneRef.current);
    }
  }, [atmosphere]);

  // Handle Palette Preset Selection
  const handleSelectPreset = (preset: typeof PALETTE_PRESETS[0]) => {
    setActivePresetId(preset.id);
    setActivePrimaryColor(preset.primary);
    setActiveAccentColor(preset.accent);
  };

  // Swap Colors (Primary <-> Accent)
  const handleSwapColors = () => {
    const temp = activePrimaryColor;
    setActivePrimaryColor(activeAccentColor);
    setActiveAccentColor(temp);
    setActivePresetId('custom');
  };

  // Save current palette to server
  const handleSavePalette = async () => {
    try {
      const res = await fetch('/api/v1/campus/palette', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          primaryColor: activePrimaryColor,
          accentColor: activeAccentColor,
          name: activePresetId !== 'custom' ? PALETTE_PRESETS.find(p => p.id === activePresetId)?.name : 'Custom Architectural Palette',
          blockId: paletteTargetBlock,
        }),
      });
      const data = await res.json();
      if (res.ok && data.campus) {
        if (onUpdateCampus) {
          onUpdateCampus(data.campus);
        }
        setSaveSuccessNotice('Architectural palette saved and synced to campus blueprint!');
        setTimeout(() => setSaveSuccessNotice(null), 3500);
      }
    } catch (err: any) {
      console.error('Failed to save palette:', err);
    }
  };

  // Helper to deep dispose Three.js hierarchies cleanly
  const disposeHierarchy = (obj: THREE.Object3D) => {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else if (mesh.material) {
          mesh.material.dispose();
        }
      }
    });
  };

  // Re-build 3D structural geometry ONLY when layout, floors, or channel toggles change
  // (Zero scene rebuilds on color changes or intensity changes!)
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Clean and dispose previous building objects and point lights
    const toRemove = scene.children.filter(c =>
      c.name.startsWith('building_') ||
      c.name.startsWith('bulb_light_') ||
      c.name.startsWith('lamp_post_')
    );
    for (const obj of toRemove) {
      disposeHierarchy(obj);
      scene.remove(obj);
    }
    roomMeshesRef.current = [];
    fairyLightsRef.current = [];
    beaconLightsRef.current = [];
    pointLightsRef.current = [];
    buildingMaterialsMapRef.current.clear();

    const blocksToRender = selectedBlockId === 'all'
      ? campus.blocks
      : campus.blocks.filter(b => b.id === selectedBlockId);

    const totalBlocks = blocksToRender.length;
    const blockSpacing = 24;
    const startX = -((totalBlocks - 1) * blockSpacing) / 2;

    blocksToRender.forEach((block, bIdx) => {
      const blockX = startX + bIdx * blockSpacing;
      const blockGroup = new THREE.Group();
      blockGroup.name = `building_${block.id}`;
      blockGroup.position.x = blockX;

      // Determine initial palette for this block
      const curPrimary = activePrimaryColorRef.current;
      const curAccent = activeAccentColorRef.current;
      const primaryHex = (paletteTargetBlock === block.id || paletteTargetBlock === 'all')
        ? curPrimary
        : (block.palette?.primaryColor || curPrimary);

      const accentHex = (paletteTargetBlock === block.id || paletteTargetBlock === 'all')
        ? curAccent
        : (block.palette?.accentColor || curAccent);

      // Reusable Architectural Materials for this block
      const facadeMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(primaryHex),
        roughness: 0.62,
        metalness: 0.15,
      });

      const trimMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(accentHex),
        roughness: 0.32,
        metalness: 0.45,
      });

      const railPanelMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(accentHex),
        roughness: 0.4,
        transparent: true,
        opacity: 0.65,
      });

      const beaconMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(accentHex),
      });

      const darkBaseMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.85,
      });

      const slabMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.8,
      });

      // 1. Foundation Slab (Plinth)
      const foundationGeo = new THREE.BoxGeometry(17.6, 0.6, 13.6);
      const foundation = new THREE.Mesh(foundationGeo, darkBaseMat);
      foundation.position.y = 0.3;
      foundation.receiveShadow = true;
      blockGroup.add(foundation);

      // Foundation Plinth Banding in Accent Trim
      const plinthTrimGeo = new THREE.BoxGeometry(17.8, 0.12, 13.8);
      const plinthTrim = new THREE.Mesh(plinthTrimGeo, trimMat);
      plinthTrim.position.y = 0.55;
      blockGroup.add(plinthTrim);

      // 2. Entrance Approach Walkway Pavement
      const walkwayGeo = new THREE.BoxGeometry(4.8, 0.1, 10);
      const walkwayMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
      const walkway = new THREE.Mesh(walkwayGeo, walkwayMat);
      walkway.position.set(0, 0.05, 11.2);
      walkway.receiveShadow = true;
      blockGroup.add(walkway);

      // Walkway Curb Trims in Accent Color
      const curbGeo = new THREE.BoxGeometry(0.2, 0.15, 10);
      const curbLeft = new THREE.Mesh(curbGeo, trimMat);
      curbLeft.position.set(-2.4, 0.08, 11.2);
      const curbRight = new THREE.Mesh(curbGeo, trimMat);
      curbRight.position.set(2.4, 0.08, 11.2);
      blockGroup.add(curbLeft);
      blockGroup.add(curbRight);

      // 3. Walkway Decorative Lamp Posts with Warm Glowing Bulbs
      if (lightingEnabled && walkwayBulbs) {
        const lampZPositions = [7.5, 10.5, 13.5];
        lampZPositions.forEach((lz, lIdx) => {
          [-3.0, 3.0].forEach((lx, sideIdx) => {
            const lampGroup = new THREE.Group();
            lampGroup.name = `lamp_post_${block.id}_${lIdx}_${sideIdx}`;
            lampGroup.position.set(lx, 0, lz);

            // Pole
            const poleGeo = new THREE.CylinderGeometry(0.06, 0.09, 2.2, 12);
            const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 });
            const pole = new THREE.Mesh(poleGeo, poleMat);
            pole.position.y = 1.1;
            lampGroup.add(pole);

            // Lantern Head Bracket
            const headGeo = new THREE.CylinderGeometry(0.18, 0.12, 0.16, 6);
            const head = new THREE.Mesh(headGeo, trimMat);
            head.position.y = 2.28;
            lampGroup.add(head);

            // Glowing Light Bulb (Self-illuminating Sphere)
            const bulbGeo = new THREE.SphereGeometry(0.16, 16, 16);
            const bulbMat = new THREE.MeshBasicMaterial({
              color: 0xfef08a, // Warm 3000K Amber glow
            });
            const bulbMesh = new THREE.Mesh(bulbGeo, bulbMat);
            bulbMesh.position.y = 2.16;
            lampGroup.add(bulbMesh);

            // Paired PointLight for realistic environmental illumination
            const lampPointLight = new THREE.PointLight(0xffeedd, bulbIntensity * 1.3, 9, 2);
            lampPointLight.userData = { baseIntensity: 1.3 };
            lampPointLight.name = `bulb_light_${block.id}_${lIdx}_${sideIdx}`;
            lampPointLight.position.set(lx + blockX, 2.16, lz);
            scene.add(lampPointLight);
            pointLightsRef.current.push(lampPointLight);

            blockGroup.add(lampGroup);
          });
        });
      }

      // 4. Ground Floor Grand Entrance Portico
      const porticoGroup = new THREE.Group();
      porticoGroup.position.set(0, 0.6, 6.4);

      // Portico Support Columns in Facade Primary Color
      const colGeo = new THREE.BoxGeometry(0.6, 2.8, 0.6);
      const col1 = new THREE.Mesh(colGeo, facadeMat);
      col1.position.set(-2.0, 1.4, 0);
      const col2 = new THREE.Mesh(colGeo, facadeMat);
      col2.position.set(2.0, 1.4, 0);
      porticoGroup.add(col1);
      porticoGroup.add(col2);

      // Portico Column Base & Capital in Accent Trim
      const capGeo = new THREE.BoxGeometry(0.8, 0.15, 0.8);
      [-2.0, 2.0].forEach(cx => {
        const baseCap = new THREE.Mesh(capGeo, trimMat);
        baseCap.position.set(cx, 0.08, 0);
        const topCap = new THREE.Mesh(capGeo, trimMat);
        topCap.position.set(cx, 2.8, 0);
        porticoGroup.add(baseCap);
        porticoGroup.add(topCap);
      });

      // Portico Roof Canopy Slab in Accent Color
      const canopyGeo = new THREE.BoxGeometry(5.2, 0.35, 1.8);
      const canopy = new THREE.Mesh(canopyGeo, trimMat);
      canopy.position.set(0, 2.98, 0);
      porticoGroup.add(canopy);

      // Entrance Pediment Accent Crest
      const pedimentGeo = new THREE.BoxGeometry(3.2, 0.45, 0.15);
      const pediment = new THREE.Mesh(pedimentGeo, trimMat);
      pediment.position.set(0, 3.3, 0.8);
      porticoGroup.add(pediment);

      // Twin Entrance Lanterns with Glowing Bulbs
      if (lightingEnabled && walkwayBulbs) {
        [-1.6, 1.6].forEach(lx => {
          const lanternArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.35), trimMat);
          lanternArm.position.set(lx, 2.3, 0.5);
          porticoGroup.add(lanternArm);

          const lanternBulb = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 12, 12),
            new THREE.MeshBasicMaterial({ color: 0xfde047 })
          );
          lanternBulb.position.set(lx, 2.15, 0.65);
          porticoGroup.add(lanternBulb);

          const lanternLight = new THREE.PointLight(0xfef08a, bulbIntensity * 1.5, 7, 2);
          lanternLight.userData = { baseIntensity: 1.5 };
          lanternLight.position.set(blockX + lx, 2.75, 7.05);
          scene.add(lanternLight);
          pointLightsRef.current.push(lanternLight);
        });
      }

      blockGroup.add(porticoGroup);

      // 5. Structural End Walls (East & West wings) in Primary Facade Color
      const totalBuildingHeight = block.floorsCount * 2.6 + 0.4;
      const endWallGeo = new THREE.BoxGeometry(0.65, totalBuildingHeight, 12.2);

      const westWall = new THREE.Mesh(endWallGeo, facadeMat);
      westWall.position.set(-8.1, totalBuildingHeight / 2 + 0.6, 0);
      westWall.castShadow = true;
      westWall.receiveShadow = true;
      blockGroup.add(westWall);

      const eastWall = new THREE.Mesh(endWallGeo, facadeMat);
      eastWall.position.set(8.1, totalBuildingHeight / 2 + 0.6, 0);
      eastWall.castShadow = true;
      eastWall.receiveShadow = true;
      blockGroup.add(eastWall);

      // End Wall Vertical Architectural Accent Trim Fins
      const finGeo = new THREE.BoxGeometry(0.25, totalBuildingHeight, 0.35);
      [-4.0, 0, 4.0].forEach(fz => {
        const finWest = new THREE.Mesh(finGeo, trimMat);
        finWest.position.set(-8.45, totalBuildingHeight / 2 + 0.6, fz);
        blockGroup.add(finWest);

        const finEast = new THREE.Mesh(finGeo, trimMat);
        finEast.position.set(8.45, totalBuildingHeight / 2 + 0.6, fz);
        blockGroup.add(finEast);
      });

      // 6. Floors & Rooms Construction
      const roomSize = 2.4;
      const roomHeight = 2.0;
      const corridorWidth = 1.6;

      for (let f = 1; f <= block.floorsCount; f++) {
        if (selectedFloor !== 'all' && f !== selectedFloor) continue;

        const floorY = 0.6 + (f - 1) * 2.6;

        // Floor Concrete Slab
        const floorSlabGeo = new THREE.BoxGeometry(16.0, 0.25, 12.0);
        const floorSlab = new THREE.Mesh(floorSlabGeo, slabMat);
        floorSlab.position.y = floorY;
        floorSlab.receiveShadow = true;
        blockGroup.add(floorSlab);

        // Horizontal Cornice Trim Banding between floors in Accent Color
        const floorBandingGeo = new THREE.BoxGeometry(16.5, 0.16, 12.5);
        const floorBanding = new THREE.Mesh(floorBandingGeo, trimMat);
        floorBanding.position.y = floorY + 0.12;
        blockGroup.add(floorBanding);

        // Exterior Corridor Balcony Ledge & Railing along the front
        const balconyGeo = new THREE.BoxGeometry(15.2, 0.12, 1.1);
        const balcony = new THREE.Mesh(balconyGeo, slabMat);
        balcony.position.set(0, floorY + 0.06, 5.9);
        blockGroup.add(balcony);

        // Balcony Protective Railing in Accent Trim
        const railTopGeo = new THREE.BoxGeometry(15.2, 0.08, 0.08);
        const railTop = new THREE.Mesh(railTopGeo, trimMat);
        railTop.position.set(0, floorY + 0.85, 6.4);
        blockGroup.add(railTop);

        const railPanelGeo = new THREE.BoxGeometry(15.0, 0.55, 0.04);
        const railPanel = new THREE.Mesh(railPanelGeo, railPanelMat);
        railPanel.position.set(0, floorY + 0.45, 6.4);
        blockGroup.add(railPanel);

        // 7. Balcony & Corridor Fairy Lights (String of gentle glowing bulbs)
        if (lightingEnabled && fairyLights) {
          const fairyBulbCount = 12;
          const fairySpacing = 14.4 / (fairyBulbCount - 1);
          for (let fi = 0; fi < fairyBulbCount; fi++) {
            const fx = -7.2 + fi * fairySpacing;
            const fairyGeo = new THREE.SphereGeometry(0.08, 8, 8);
            const fairyColors = [0xfef08a, 0xfde047, 0xfef9c3, 0xfed7aa];
            const fairyMat = new THREE.MeshBasicMaterial({
              color: fairyColors[fi % fairyColors.length],
              transparent: true,
              opacity: 0.95,
            });
            const fairyMesh = new THREE.Mesh(fairyGeo, fairyMat);
            fairyMesh.position.set(fx, floorY + 0.86, 6.44);
            blockGroup.add(fairyMesh);

            fairyLightsRef.current.push({
              mesh: fairyMesh,
              baseIntensity: bulbIntensity,
              phase: fi * 0.7 + f * 1.5,
            });
          }
        }

        // Structural Facade Columns Spaced along the front corridor
        [-6.5, -3.5, 3.5, 6.5].forEach(colX => {
          const colPostGeo = new THREE.BoxGeometry(0.35, roomHeight + 0.4, 0.35);
          const colPost = new THREE.Mesh(colPostGeo, facadeMat);
          colPost.position.set(colX, floorY + (roomHeight + 0.4) / 2, 6.2);
          blockGroup.add(colPost);
        });

        // Rooms on this floor
        const floorRooms = block.rooms.filter(r => r.floor === f);

        floorRooms.forEach((room, rIdx) => {
          if (filterAC === 'ac' && !room.hasAC) return;
          if (filterAC === 'non-ac' && room.hasAC) return;

          const row = rIdx % 2; // 0 for north row, 1 for south row
          const col = Math.floor(rIdx / 2); // 0 to 4

          const posX = -5.0 + col * 2.6;
          const posZ = row === 0 ? -(corridorWidth / 2 + roomSize / 2) : (corridorWidth / 2 + roomSize / 2);
          const posY = floorY + roomHeight / 2 + 0.15;

          // Determine occupancy color
          const occupiedCount = room.beds.filter(b => b.isOccupied).length;
          let roomColor = 0x10b981; // Vacant Emerald
          if (room.status === 'maintenance') {
            roomColor = 0xef4444; // Crimson
          } else if (occupiedCount >= room.capacity) {
            roomColor = 0x475569; // Occupied Slate
          } else if (occupiedCount > 0) {
            roomColor = 0xf59e0b; // Partial Amber
          }

          // Room Mesh
          const roomGeo = new THREE.BoxGeometry(roomSize, roomHeight, roomSize);
          const roomMat = new THREE.MeshStandardMaterial({
            color: roomColor,
            roughness: 0.45,
            metalness: 0.15,
            transparent: true,
            opacity: 0.85,
          });

          const roomMesh = new THREE.Mesh(roomGeo, roomMat);
          roomMesh.name = `room_${room.id}`;
          roomMesh.position.set(posX, posY, posZ);
          roomMesh.castShadow = true;
          roomMesh.receiveShadow = true;

          // Architectural Window Frame in Accent Color
          const windowFrameGeo = new THREE.BoxGeometry(1.6, 1.2, 0.1);
          const windowFrame = new THREE.Mesh(windowFrameGeo, trimMat);
          const frameZ = row === 0 ? posZ - roomSize / 2 - 0.05 : posZ + roomSize / 2 + 0.05;
          windowFrame.position.set(posX, posY + 0.1, frameZ);
          blockGroup.add(windowFrame);

          // Tinted Glass Pane with soft warm room glow
          const glassGeo = new THREE.BoxGeometry(1.4, 1.0, 0.06);
          const glassMat = new THREE.MeshStandardMaterial({
            color: 0x93c5fd,
            roughness: 0.1,
            metalness: 0.8,
            transparent: true,
            opacity: 0.45,
          });
          const glassPane = new THREE.Mesh(glassGeo, glassMat);
          glassPane.position.set(posX, posY + 0.1, frameZ);
          blockGroup.add(glassPane);

          // AC Unit Glyph
          if (room.hasAC) {
            const acGeo = new THREE.BoxGeometry(0.8, 0.22, 0.4);
            const acMat = new THREE.MeshStandardMaterial({
              color: 0x06b6d4,
              emissive: 0x06b6d4,
              emissiveIntensity: 0.5,
            });
            const acMesh = new THREE.Mesh(acGeo, acMat);
            acMesh.position.set(posX, posY + roomHeight / 2 + 0.14, posZ);
            blockGroup.add(acMesh);
          }

          blockGroup.add(roomMesh);
          roomMeshesRef.current.push({ mesh: roomMesh, room, block });
        });

        // Restroom Core on the wing edge
        const restroomGeo = new THREE.BoxGeometry(2.2, roomHeight, 4.2);
        const restroomMat = new THREE.MeshStandardMaterial({
          color: 0x4338ca,
          roughness: 0.5,
        });
        const restroomMesh = new THREE.Mesh(restroomGeo, restroomMat);
        restroomMesh.position.set(6.8, floorY + roomHeight / 2 + 0.15, 0);
        blockGroup.add(restroomMesh);

        // Restroom vertical accent trim stripe
        const rTrimGeo = new THREE.BoxGeometry(0.12, roomHeight, 4.3);
        const rTrim = new THREE.Mesh(rTrimGeo, trimMat);
        rTrim.position.set(7.92, floorY + roomHeight / 2 + 0.15, 0);
        blockGroup.add(rTrim);
      }

      // 8. Rooftop Slab, Parapet & Cornice Capping in Secondary Accent Color
      const roofY = 0.6 + block.floorsCount * 2.6;

      const roofSlabGeo = new THREE.BoxGeometry(16.4, 0.35, 12.4);
      const roofSlab = new THREE.Mesh(roofSlabGeo, slabMat);
      roofSlab.position.y = roofY;
      blockGroup.add(roofSlab);

      // Roof Parapet Base Wall in Primary Facade Color
      const parapetGeo = new THREE.BoxGeometry(16.2, 0.8, 12.2);
      const parapet = new THREE.Mesh(parapetGeo, facadeMat);
      parapet.position.y = roofY + 0.45;
      blockGroup.add(parapet);

      // Roof Parapet Coping Trim in Accent Color
      const copingGeo = new THREE.BoxGeometry(16.5, 0.16, 12.5);
      const coping = new THREE.Mesh(copingGeo, trimMat);
      coping.position.y = roofY + 0.9;
      blockGroup.add(coping);

      // 9. Roof Cornice Perimeter Bulbs (Fancy glowing bulbs outlining the rooftop)
      if (lightingEnabled && roofBulbs) {
        const roofBulbMat = new THREE.MeshBasicMaterial({
          color: 0xfef08a,
        });

        // Front edge bulbs
        const bulbCountX = 11;
        const spacingX = 15.6 / (bulbCountX - 1);
        for (let i = 0; i < bulbCountX; i++) {
          const bx = -7.8 + i * spacingX;
          const rBulbGeo = new THREE.SphereGeometry(0.12, 12, 12);
          const rBulb = new THREE.Mesh(rBulbGeo, roofBulbMat);
          rBulb.position.set(bx, roofY + 1.02, 6.25);
          blockGroup.add(rBulb);
        }

        // Back edge bulbs
        for (let i = 0; i < bulbCountX; i++) {
          const bx = -7.8 + i * spacingX;
          const rBulbGeo = new THREE.SphereGeometry(0.12, 12, 12);
          const rBulb = new THREE.Mesh(rBulbGeo, roofBulbMat);
          rBulb.position.set(bx, roofY + 1.02, -6.25);
          blockGroup.add(rBulb);
        }

        // Side edge bulbs
        const bulbCountZ = 7;
        const spacingZ = 12.0 / (bulbCountZ - 1);
        for (let i = 1; i < bulbCountZ - 1; i++) {
          const bz = -6.0 + i * spacingZ;
          const rBulbWest = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), roofBulbMat);
          rBulbWest.position.set(-8.25, roofY + 1.02, bz);
          blockGroup.add(rBulbWest);

          const rBulbEast = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), roofBulbMat);
          rBulbEast.position.set(8.25, roofY + 1.02, bz);
          blockGroup.add(rBulbEast);
        }

        // 4 Corner Roof Accent Point Lights for Crown Illumination
        const cornerOffsets = [
          [-7.8, 5.8],
          [7.8, 5.8],
          [-7.8, -5.8],
          [7.8, -5.8],
        ];
        cornerOffsets.forEach(([cx, cz], cIdx) => {
          const roofLight = new THREE.PointLight(0xfef08a, bulbIntensity * 0.9, 8, 2);
          roofLight.userData = { baseIntensity: 0.9 };
          roofLight.position.set(blockX + cx, roofY + 1.2, cz);
          scene.add(roofLight);
          pointLightsRef.current.push(roofLight);
        });
      }

      // 10. Rooftop Neon Cyber Beacon (Pulsing Tower with glowing rings)
      let beaconPointLight: THREE.PointLight | undefined;
      if (cyberBeacons) {
        const beaconGroup = new THREE.Group();
        beaconGroup.position.set(0, roofY + 0.9, 0);

        // Mast pole
        const mastGeo = new THREE.CylinderGeometry(0.1, 0.16, 4.2, 12);
        const mastMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.2 });
        const mast = new THREE.Mesh(mastGeo, mastMat);
        mast.position.y = 2.1;
        beaconGroup.add(mast);

        // Rotating Neon Accent Rings
        const rotRingGroup = new THREE.Group();
        rotRingGroup.position.y = 2.8;

        const ringGeo1 = new THREE.TorusGeometry(0.7, 0.05, 8, 24);
        const ring1 = new THREE.Mesh(ringGeo1, beaconMat);
        ring1.rotation.x = Math.PI / 2;
        rotRingGroup.add(ring1);

        const ringGeo2 = new THREE.TorusGeometry(0.45, 0.04, 8, 24);
        const ring2 = new THREE.Mesh(ringGeo2, beaconMat);
        ring2.rotation.x = Math.PI / 2;
        ring2.position.y = 0.5;
        rotRingGroup.add(ring2);

        beaconGroup.add(rotRingGroup);

        // Apex Pulsing Beacon Orb
        const beaconOrbGeo = new THREE.SphereGeometry(0.32, 16, 16);
        const beaconOrb = new THREE.Mesh(beaconOrbGeo, beaconMat);
        beaconOrb.position.y = 4.3;
        beaconGroup.add(beaconOrb);

        // Apex Neon PointLight
        if (lightingEnabled) {
          beaconPointLight = new THREE.PointLight(new THREE.Color(accentHex), bulbIntensity * 1.8, 16, 2);
          beaconPointLight.userData = { baseIntensity: 1.8 };
          beaconPointLight.position.set(blockX, roofY + 5.2, 0);
          scene.add(beaconPointLight);
          pointLightsRef.current.push(beaconPointLight);
        }

        beaconLightsRef.current.push({
          mesh: beaconOrb,
          light: beaconPointLight,
          rotMesh: rotRingGroup,
        });

        blockGroup.add(beaconGroup);
      }

      // Register block materials for instantaneous zero-latency updates
      buildingMaterialsMapRef.current.set(block.id, {
        blockId: block.id,
        facadeMat,
        trimMat,
        railPanelMat,
        beaconMat,
        beaconLight: beaconPointLight,
      });

      scene.add(blockGroup);
    });
  }, [
    campus,
    selectedBlockId,
    selectedFloor,
    filterAC,
    paletteTargetBlock,
    lightingEnabled,
    walkwayBulbs,
    roofBulbs,
    fairyLights,
    cyberBeacons,
  ]);

  // Instantaneous zero-overhead material color updates (Direct Three.js uniform mutation)
  useEffect(() => {
    const isValidHex = (val: string) => /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(val);
    if (!isValidHex(activePrimaryColor) || !isValidHex(activeAccentColor)) {
      return;
    }

    const pColor = new THREE.Color(activePrimaryColor);
    const aColor = new THREE.Color(activeAccentColor);

    buildingMaterialsMapRef.current.forEach((mats, blockId) => {
      const isTarget = paletteTargetBlock === 'all' || paletteTargetBlock === blockId;
      if (isTarget) {
        mats.facadeMat.color.copy(pColor);
        mats.trimMat.color.copy(aColor);
        mats.railPanelMat.color.copy(aColor);
        if (mats.beaconMat) {
          mats.beaconMat.color.copy(aColor);
        }
        if (mats.beaconLight) {
          mats.beaconLight.color.copy(aColor);
        }
      } else {
        const block = campus.blocks.find(b => b.id === blockId);
        if (block?.palette) {
          mats.facadeMat.color.set(block.palette.primaryColor);
          mats.trimMat.color.set(block.palette.accentColor);
          mats.railPanelMat.color.set(block.palette.accentColor);
          if (mats.beaconMat) mats.beaconMat.color.set(block.palette.accentColor);
          if (mats.beaconLight) mats.beaconLight.color.set(block.palette.accentColor);
        }
      }
    });
  }, [activePrimaryColor, activeAccentColor, paletteTargetBlock, campus.blocks]);

  // Instantaneous bulb glow intensity updates without scene reconstruction
  useEffect(() => {
    pointLightsRef.current.forEach((light) => {
      const base = (light.userData?.baseIntensity as number) ?? 1.2;
      light.intensity = lightingEnabled ? base * bulbIntensity : 0;
    });
    fairyLightsRef.current.forEach((fl) => {
      fl.baseIntensity = bulbIntensity;
    });
  }, [bulbIntensity, lightingEnabled]);

  return (
    <div className="relative w-full h-[650px] rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex flex-col select-none">
      {/* 3D Top Slicer & Navigation Bar */}
      <div className="absolute top-4 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-3 pointer-events-auto bg-slate-900/85 backdrop-blur-md p-3 rounded-xl border border-slate-800 shadow-xl">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Block Slicer */}
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-medium">Block:</span>
            <select
              value={selectedBlockId}
              onChange={(e) => setSelectedBlockId(e.target.value)}
              className="bg-slate-950 text-xs text-white border border-slate-700 rounded-md px-2 py-1 focus:ring-1 focus:ring-emerald-500 font-medium"
            >
              <option value="all">All Blocks ({campus.blocks.length})</option>
              {campus.blocks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Floor Slicer */}
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <span className="font-medium">Floor:</span>
            <select
              value={selectedFloor}
              onChange={(e) => setSelectedFloor(e.target.value === 'all' ? 'all' : parseInt(e.target.value, 10))}
              className="bg-slate-950 text-xs text-white border border-slate-700 rounded-md px-2 py-1 focus:ring-1 focus:ring-emerald-500 font-medium"
            >
              <option value="all">All Floors</option>
              <option value="1">Floor 1 (Ground)</option>
              <option value="2">Floor 2</option>
              <option value="3">Floor 3</option>
              <option value="4">Floor 4</option>
            </select>
          </div>

          {/* AC Filter */}
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <Wind className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-medium">AC:</span>
            <select
              value={filterAC}
              onChange={(e) => setFilterAC(e.target.value as any)}
              className="bg-slate-950 text-xs text-white border border-slate-700 rounded-md px-2 py-1 focus:ring-1 focus:ring-cyan-500 font-medium"
            >
              <option value="all">All Rooms</option>
              <option value="ac">AC Only</option>
              <option value="non-ac">Non-AC Only</option>
            </select>
          </div>

          {/* Atmosphere Mode Selector */}
          <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 p-0.5 rounded-lg">
            <button
              onClick={() => setAtmosphere('night')}
              className={`flex items-center gap-1 px-2 py-1 text-[11px] rounded font-medium transition-colors ${
                atmosphere === 'night' ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/30' : 'text-slate-400 hover:text-white'
              }`}
              title="Cyber Night View (Highlights Glowing Bulbs & Beacons)"
            >
              <Moon className="w-3 h-3 text-indigo-400" />
              <span>Cyber Night</span>
            </button>
            <button
              onClick={() => setAtmosphere('sunset')}
              className={`flex items-center gap-1 px-2 py-1 text-[11px] rounded font-medium transition-colors ${
                atmosphere === 'sunset' ? 'bg-amber-600/30 text-amber-300 border border-amber-500/30' : 'text-slate-400 hover:text-white'
              }`}
              title="Golden Sunset View"
            >
              <Sunset className="w-3 h-3 text-amber-400" />
              <span>Sunset</span>
            </button>
            <button
              onClick={() => setAtmosphere('day')}
              className={`flex items-center gap-1 px-2 py-1 text-[11px] rounded font-medium transition-colors ${
                atmosphere === 'day' ? 'bg-cyan-600/30 text-cyan-300 border border-cyan-500/30' : 'text-slate-400 hover:text-white'
              }`}
              title="Crisp Daylight View"
            >
              <Sun className="w-3 h-3 text-cyan-400" />
              <span>Daylight</span>
            </button>
          </div>
        </div>

        {/* Right side controls: Toggle Palette & Lighting Panel */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsStylePanelOpen(!isStylePanelOpen)}
            className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border font-medium transition-all ${
              isStylePanelOpen
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm shadow-amber-500/10'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
            }`}
          >
            <Palette className="w-3.5 h-3.5 text-amber-400" />
            <span>2-Color Palette & Bulbs</span>
            {isStylePanelOpen ? <ChevronUp className="w-3 h-3 ml-0.5" /> : <ChevronDown className="w-3 h-3 ml-0.5" />}
          </button>

          <button
            onClick={resetCamera}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-white px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors"
            title="Reset Camera Orientation"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Floating Styling & Fancy Lighting Master HUD Drawer */}
      {isStylePanelOpen && (
        <div className="absolute top-20 right-4 z-20 w-84 sm:w-96 max-h-[500px] overflow-y-auto bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 rounded-xl shadow-2xl p-4 text-xs space-y-3.5 text-slate-200">
          {/* Panel Header & Tabs */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActivePanelTab('colors')}
                className={`flex items-center gap-1.5 pb-1 font-semibold text-xs border-b-2 transition-colors ${
                  activePanelTab === 'colors'
                    ? 'border-amber-400 text-amber-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>2-Color Palette</span>
              </button>
              <button
                onClick={() => setActivePanelTab('lighting')}
                className={`flex items-center gap-1.5 pb-1 font-semibold text-xs border-b-2 transition-colors ${
                  activePanelTab === 'lighting'
                    ? 'border-amber-400 text-amber-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                <span>Fancy Bulbs & Lights</span>
              </button>
            </div>
            <span className="text-[10px] text-slate-500 font-mono">Live 3D Sync</span>
          </div>

          {/* TAB 1: 2-COLOR ARCHITECTURAL PALETTE */}
          {activePanelTab === 'colors' && (
            <div className="space-y-3.5">
              {/* Target Selector */}
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-[11px] font-medium text-slate-400">Apply Palette To:</span>
                <select
                  value={paletteTargetBlock}
                  onChange={(e) => setPaletteTargetBlock(e.target.value)}
                  className="bg-slate-950 text-xs text-white border border-slate-700 rounded px-2 py-1"
                >
                  <option value="all">Entire Campus (All Blocks)</option>
                  {campus.blocks.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              {/* Active Dual Colors Preview & Pickers */}
              <div className="bg-slate-950/70 p-3 rounded-lg border border-slate-800 space-y-2.5">
                <div className="text-[11px] font-semibold text-slate-300 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span>Selected Architectural 2-Colors</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium">
                      Zero-Lag 60fps
                    </span>
                  </div>
                  <button
                    onClick={handleSwapColors}
                    className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-amber-300 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 transition-colors"
                    title="Swap Primary Facade and Secondary Trim colors"
                  >
                    <ArrowLeftRight className="w-2.5 h-2.5" />
                    <span>Swap</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {/* Primary Color: Facade Exterior */}
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full inline-block shadow-sm" style={{ backgroundColor: activePrimaryColor }} />
                      <span>Primary Facade</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={activePrimaryColor}
                        onChange={(e) => {
                          setActivePrimaryColor(e.target.value);
                          setActivePresetId('custom');
                        }}
                        onInput={(e) => {
                          setActivePrimaryColor((e.target as HTMLInputElement).value);
                          setActivePresetId('custom');
                        }}
                        className="w-7 h-7 rounded border border-slate-700 cursor-pointer bg-transparent p-0"
                      />
                      <input
                        type="text"
                        value={activePrimaryColor}
                        onChange={(e) => {
                          setActivePrimaryColor(e.target.value);
                          setActivePresetId('custom');
                        }}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 font-mono text-[11px] text-white"
                      />
                    </div>
                  </div>

                  {/* Secondary Color: Architectural Trim */}
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full inline-block shadow-sm" style={{ backgroundColor: activeAccentColor }} />
                      <span>Secondary Trim</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={activeAccentColor}
                        onChange={(e) => {
                          setActiveAccentColor(e.target.value);
                          setActivePresetId('custom');
                        }}
                        onInput={(e) => {
                          setActiveAccentColor((e.target as HTMLInputElement).value);
                          setActivePresetId('custom');
                        }}
                        className="w-7 h-7 rounded border border-slate-700 cursor-pointer bg-transparent p-0"
                      />
                      <input
                        type="text"
                        value={activeAccentColor}
                        onChange={(e) => {
                          setActiveAccentColor(e.target.value);
                          setActivePresetId('custom');
                        }}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 font-mono text-[11px] text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Curated Presets Grid */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-slate-400">Curated 2-Color Design Schemes:</span>
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                  {PALETTE_PRESETS.map((preset) => {
                    const isSelected = activePresetId === preset.id && activePrimaryColor === preset.primary && activeAccentColor === preset.accent;
                    return (
                      <button
                        key={preset.id}
                        onClick={() => handleSelectPreset(preset)}
                        className={`text-left p-2 rounded-lg border transition-all flex flex-col gap-1.5 ${
                          isSelected
                            ? 'bg-slate-800/90 border-amber-400/80 shadow-md ring-1 ring-amber-400/30'
                            : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          {/* Dual Swatch Display */}
                          <div className="flex items-center rounded overflow-hidden border border-slate-700 w-9 h-4 shrink-0 shadow-inner">
                            <span className="w-1/2 h-full" style={{ backgroundColor: preset.primary }} />
                            <span className="w-1/2 h-full" style={{ backgroundColor: preset.accent }} />
                          </div>
                          <span className="font-medium text-[11px] text-slate-200 truncate">{preset.name}</span>
                          {isSelected && <Check className="w-3 h-3 text-amber-400 ml-auto shrink-0" />}
                        </div>
                        <span className="text-[9.5px] text-slate-400 line-clamp-1">{preset.description}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Save Palette Button */}
              <div className="pt-1 flex items-center justify-between">
                <button
                  onClick={handleSavePalette}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded-lg shadow-sm transition-colors text-xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Palette to Campus Blueprint</span>
                </button>
              </div>

              {saveSuccessNotice && (
                <div className="p-2 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>{saveSuccessNotice}</span>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: FANCY BULBS & DECORATIVE LIGHTING */}
          {activePanelTab === 'lighting' && (
            <div className="space-y-3.5">
              {/* Master Lighting Toggle */}
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/70 border border-slate-800">
                <div className="flex items-center gap-2">
                  <Lightbulb className={`w-4 h-4 ${lightingEnabled ? 'text-amber-400 animate-pulse' : 'text-slate-500'}`} />
                  <div>
                    <div className="font-semibold text-slate-200 text-xs">Master Decorative Lighting</div>
                    <div className="text-[10px] text-slate-400">Power all 3D illuminated elements</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={lightingEnabled}
                  onChange={(e) => setLightingEnabled(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-500 bg-slate-900 border-slate-700 cursor-pointer accent-amber-500"
                />
              </div>

              {/* Individual Light Bulb Toggles */}
              <div className="space-y-2 bg-slate-950/40 p-3 rounded-lg border border-slate-800/80">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Light Bulb Channels
                </span>

                {/* 1. Walkway Lamp Posts & Bulbs */}
                <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer hover:text-white">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400" />
                    <span>Walkway Lamp Posts & Lantern Bulbs</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={walkwayBulbs}
                    disabled={!lightingEnabled}
                    onChange={(e) => setWalkwayBulbs(e.target.checked)}
                    className="rounded text-amber-500 accent-amber-500 cursor-pointer"
                  />
                </label>

                {/* 2. Roof Cornice Perimeter Bulbs */}
                <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer hover:text-white">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-yellow-300 shadow-sm shadow-yellow-300" />
                    <span>Roof Cornice Perimeter Bulbs</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={roofBulbs}
                    disabled={!lightingEnabled}
                    onChange={(e) => setRoofBulbs(e.target.checked)}
                    className="rounded text-amber-500 accent-amber-500 cursor-pointer"
                  />
                </label>

                {/* 3. Balcony & Corridor Fairy Lights */}
                <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer hover:text-white">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    <span>Balcony Twinkling Fairy Lights</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={fairyLights}
                    disabled={!lightingEnabled}
                    onChange={(e) => setFairyLights(e.target.checked)}
                    className="rounded text-amber-500 accent-amber-500 cursor-pointer"
                  />
                </label>

                {/* 4. Neon Cyber Beacons */}
                <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer hover:text-white">
                  <div className="flex items-center gap-2">
                    <Radio className="w-3 h-3 text-cyan-400" />
                    <span>Rooftop Neon Cyber Beacons</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={cyberBeacons}
                    disabled={!lightingEnabled}
                    onChange={(e) => setCyberBeacons(e.target.checked)}
                    className="rounded text-amber-500 accent-amber-500 cursor-pointer"
                  />
                </label>
              </div>

              {/* Bulb Intensity Slider */}
              <div className="space-y-1.5 bg-slate-950/70 p-3 rounded-lg border border-slate-800">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-300 flex items-center gap-1.5">
                    <Sliders className="w-3 h-3 text-amber-400" />
                    <span>Bulb Glow Intensity</span>
                  </span>
                  <span className="font-mono text-amber-400 font-bold">{Math.round(bulbIntensity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="2.5"
                  step="0.1"
                  value={bulbIntensity}
                  disabled={!lightingEnabled}
                  onChange={(e) => setBulbIntensity(parseFloat(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                />
                <div className="flex justify-between text-[9px] text-slate-500">
                  <span>Subtle Ambient</span>
                  <span>Standard Glow</span>
                  <span>Ultra Brilliant</span>
                </div>
              </div>

              {/* Recommended View hint */}
              <div className="text-[10px] text-slate-400 p-2 rounded bg-indigo-950/30 border border-indigo-900/40">
                Tip: Select <strong className="text-indigo-300">Cyber Night</strong> atmosphere mode above for the most dramatic lighting reflections and bulb contrast!
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3D WebGL Canvas Mount */}
      <div ref={mountRef} className="w-full flex-1 cursor-grab active:cursor-grabbing" />

      {/* Hover Floating HUD */}
      {hoveredRoomInfo && (
        <div className="absolute bottom-16 left-4 z-10 pointer-events-none bg-slate-900/90 backdrop-blur-md border border-slate-700 p-3.5 rounded-xl shadow-2xl text-xs space-y-1.5">
          <div className="font-bold text-white flex items-center justify-between gap-4">
            <span className="text-sm">Room {hoveredRoomInfo.roomNumber}</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${hoveredRoomInfo.hasAC ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'bg-slate-800 text-slate-400'}`}>
              {hoveredRoomInfo.hasAC ? 'AC Room' : 'Non-AC'}
            </span>
          </div>
          <div className="text-slate-400 text-[11px]">{hoveredRoomInfo.blockName}</div>
          <div className="flex items-center justify-between gap-4 text-slate-300">
            <span>Occupancy:</span>
            <span className="font-mono font-medium tabular-nums text-emerald-400">{hoveredRoomInfo.occupancy}</span>
          </div>
          <div className="flex items-center justify-between gap-4 text-slate-300">
            <span>Health Score:</span>
            <span className="font-mono font-medium tabular-nums text-amber-400">{hoveredRoomInfo.healthScore}/100</span>
          </div>
          <div className="text-[10px] text-slate-500 pt-1.5 border-t border-slate-800">
            Click room to view bed allocation & maintenance history
          </div>
        </div>
      )}

      {/* Bottom Color Legend & Interaction Guide */}
      <div className="h-12 bg-slate-900/90 border-t border-slate-800 px-4 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-4 overflow-x-auto py-1">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-emerald-500 shrink-0" />
            <span className="text-[11px]">Vacant Available</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-slate-600 shrink-0" />
            <span className="text-[11px]">Fully Occupied</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-amber-500 shrink-0" />
            <span className="text-[11px]">Partial</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-rose-500 shrink-0" />
            <span className="text-[11px]">Maintenance</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-300 shadow-sm shadow-yellow-300 shrink-0" />
            <span className="text-[11px]">Fancy Bulbs</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded border shrink-0" style={{ backgroundColor: activePrimaryColor, borderColor: activeAccentColor }} />
            <span className="text-[11px]">Facade & Trim</span>
          </div>
        </div>
        <div className="hidden sm:block text-[11px] text-slate-500 font-mono shrink-0">
          Left Drag: Rotate · Scroll: Zoom · Click: Inspect
        </div>
      </div>
    </div>
  );
};
