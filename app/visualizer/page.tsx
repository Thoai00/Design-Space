// app/visualizer/page.tsx

"use client";

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// --- TYPE DEFINITION ---
interface MaterialOption {
    name: string;
    color: number;
    metalness: number;
    roughness: number;
    transparent?: boolean; 
    opacity?: number;      
}
// -----------------------

// --- CONFIGURATION BASED ON GLB MESH NAMES ---
// If your sofa back is still not changing, use the debug list in the console (F12) to find its name.
const SOFA_OBJECT_NAMES_LOWER = ['sofa_base', 'sofa back', 'vert005 baked']; 

// Table Meshes:
const TABLE_OBJECT_NAMES_LOWER = ['lofttablelegs_baked', 'retopo_tablehp001_baked', 'table wood'];

// Curtain Meshes:
const CURTAIN_OBJECT_NAMES_LOWER = ['curtain_right', 'curtain_left'];

// Define material options
const SOFA_MATERIAL_OPTIONS: MaterialOption[] = [
    { name: 'Default Gray', color: 0x4a4a4a, metalness: 0.1, roughness: 0.8 },
    { name: 'Red Velvet', color: 0x990000, metalness: 0.0, roughness: 0.5 },
    { name: 'Blue Denim', color: 0x224499, metalness: 0.1, roughness: 0.9 },
    { name: 'Green Leather', color: 0x336633, metalness: 0.3, roughness: 0.4 },
    { name: 'Cream Linen', color: 0xf0e6c5, metalness: 0.0, roughness: 1.0 },
];

const TABLE_MATERIAL_OPTIONS: MaterialOption[] = [
    { name: 'Dark Walnut', color: 0x5a3f2b, metalness: 0.2, roughness: 0.6 },
    { name: 'Light Oak', color: 0x96734e, metalness: 0.1, roughness: 0.7 },
    { name: 'Matte Black Metal', color: 0x1a1a1a, metalness: 0.9, roughness: 0.2 },
    { name: 'Glass Top', color: 0xf0f0ff, metalness: 0.1, roughness: 0.0, transparent: true, opacity: 0.5 }, 
];

const CURTAIN_MATERIAL_OPTIONS: MaterialOption[] = [
    { name: 'Default White', color: 0xffffff, metalness: 0.1, roughness: 0.9 },
    { name: 'Gold', color: 0xffd700, metalness: 0.8, roughness: 0.2 },
    { name: 'Deep Red', color: 0x8b0000, metalness: 0.1, roughness: 0.8 },
    { name: 'Sheer Blue', color: 0x4a7c9d, metalness: 0.0, roughness: 1.0, transparent: true, opacity: 0.7 },
];

// --- COMPONENT START ---

const SceneVisualizer = () => {
    const mountRef = useRef<HTMLDivElement>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const requestRef = useRef<number | null>(null); 
    
    // Meshes refs
    const sofaMeshesRef = useRef<THREE.Mesh[]>([]);
    const tableMeshesRef = useRef<THREE.Mesh[]>([]);
    const curtainMeshesRef = useRef<THREE.Mesh[]>([]); 
    const indicatorRef = useRef<THREE.Mesh | null>(null); 
    
    // Core State
    const raycaster = useRef(new THREE.Raycaster()).current;
    const mouse = useRef(new THREE.Vector2()).current;
    const mouseStartPosRef = useRef({ x: 0, y: 0 }); 

    const [loading, setLoading] = useState(true);
    const [showRotationPrompt, setShowRotationPrompt] = useState(false); // New state for mobile prompt
    
    // Customization State
    const [showMaterialSelector, setShowMaterialSelector] = useState(false);
    const [currentSelection, setCurrentSelection] = useState<'Sofa' | 'Table' | 'Curtain' | null>(null);
    const [sofaMaterialIndex, setSofaMaterialIndex] = useState(0);
    const [tableMaterialIndex, setTableMaterialIndex] = useState(0);
    const [curtainMaterialIndex, setCurtainMaterialIndex] = useState(0); 

    // Joystick State
    const joystickRef = useRef({ x: 0, y: 0 });
    const [joystickPos, setJoystickPos] = useState({ x: 0, y: 0 });
    const isDragging = useRef(false);
    const [isWalking, setIsWalking] = useState(false);
    
    // Constants
    const HUMAN_HEIGHT = 1.3;
    const WALK_SPEED = 0.02;
    const ROOM_BOUNDARIES = { X_MIN: -2.9, X_MAX: 2.9, Z_MIN: -1.9, Z_MAX: 1.9 };

    /**
     * Applies a new material to a set of target meshes.
     */
    const applyMaterial = useCallback((
        targetMeshesRef: React.MutableRefObject<THREE.Mesh[]>, 
        options: MaterialOption[], 
        index: number
    ) => {
        if (targetMeshesRef.current.length === 0) return;

        const { color, metalness, roughness, transparent = false, opacity = 1.0 } = options[index];
        
        const newMaterial = new THREE.MeshStandardMaterial({
            color: color,
            metalness: metalness,
            roughness: roughness,
            transparent: transparent,
            opacity: opacity,
        });

        targetMeshesRef.current.forEach(mesh => {
            if (mesh.material && !Array.isArray(mesh.material)) {
                mesh.material.dispose();
            }
            mesh.material = newMaterial;
        });

    }, []);


    /**
     * Helper function to handle material changes via UI
     */
    const handleMaterialChange = useCallback((index: number) => {
        if (currentSelection === 'Sofa') {
            applyMaterial(sofaMeshesRef, SOFA_MATERIAL_OPTIONS, index);
            setSofaMaterialIndex(index);
        } else if (currentSelection === 'Table') {
            applyMaterial(tableMeshesRef, TABLE_MATERIAL_OPTIONS, index);
            setTableMaterialIndex(index);
        } else if (currentSelection === 'Curtain') {
            applyMaterial(curtainMeshesRef, CURTAIN_MATERIAL_OPTIONS, index);
            setCurtainMaterialIndex(index);
        }
        setShowMaterialSelector(false); 
        if (indicatorRef.current) indicatorRef.current.visible = false;
    }, [currentSelection, applyMaterial]);


    /**
     * Records the initial mouse position on pointer down.
     */
    const handlePointerDown = (event: MouseEvent) => {
        if (event.button === 0 || event.button === undefined) {
             mouseStartPosRef.current = { x: event.clientX, y: event.clientY };
        }
    };

    /**
     * Handles pointer up, checks for drag distance, and performs raycasting to select objects.
     */
    const handlePointerUp = (event: MouseEvent) => {
        if (!cameraRef.current || !rendererRef.current || !indicatorRef.current) return;

        const DRAG_THRESHOLD = 5;
        const dx = Math.abs(event.clientX - mouseStartPosRef.current.x);
        const dy = Math.abs(event.clientY - mouseStartPosRef.current.y);
        if (dx > DRAG_THRESHOLD || dy > DRAG_THRESHOLD) {
            return;
        }

        const rect = rendererRef.current.domElement.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouse, cameraRef.current);
        
        const allTargetMeshes = [...sofaMeshesRef.current, ...tableMeshesRef.current, ...curtainMeshesRef.current];
        const intersects = raycaster.intersectObjects(allTargetMeshes, false);

        if (intersects.length > 0) {
            const clickedObject = intersects[0].object as THREE.Mesh;
            const clickedNameLower = clickedObject.name.trim().toLowerCase();

            indicatorRef.current.position.copy(intersects[0].point);
            indicatorRef.current.visible = true;

            let newSelection: 'Sofa' | 'Table' | 'Curtain' | null = null;
            if (SOFA_OBJECT_NAMES_LOWER.includes(clickedNameLower)) {
                newSelection = 'Sofa';
            } else if (TABLE_OBJECT_NAMES_LOWER.includes(clickedNameLower)) {
                newSelection = 'Table';
            } else if (CURTAIN_OBJECT_NAMES_LOWER.includes(clickedNameLower)) {
                newSelection = 'Curtain';
            } 
            
            if (newSelection) {
                setCurrentSelection(newSelection);
                setShowMaterialSelector(true);
            } else {
                indicatorRef.current.visible = false;
                setCurrentSelection(null);
                setShowMaterialSelector(false);
            }

        } else {
            if(showMaterialSelector) {
                setShowMaterialSelector(false);
            }
            indicatorRef.current.visible = false;
            setCurrentSelection(null);
        }
    };
    
    // Joystick handlers
    const handleJoystickStart = (e: React.TouchEvent | React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        isDragging.current = true;
    };

    const handleJoystickMove = (e: React.TouchEvent | React.MouseEvent) => {
        if (!isDragging.current) return;
        e.preventDefault();

        const joystickElement = document.getElementById('joystick-base');
        if (!joystickElement) return;

        const rect = joystickElement.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        let clientX: number, clientY: number;
        if ('touches' in e) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else {
            clientX = e.clientX;
            clientY = e.clientY;
        }

        let deltaX = clientX - centerX;
        let deltaY = clientY - centerY;

        const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        const maxDistance = 50;

        if (distance > maxDistance) {
            deltaX = (deltaX / distance) * maxDistance;
            deltaY = (deltaY / distance) * maxDistance;
        }

        const normalizedX = deltaX / maxDistance;
        const normalizedY = -deltaY / maxDistance;

        joystickRef.current = { x: normalizedX, y: normalizedY };
        setJoystickPos({ x: deltaX, y: deltaY });
        
        setIsWalking(Math.abs(normalizedX) > 0.01 || Math.abs(normalizedY) > 0.01);
    };

    const handleJoystickEnd = (e: React.TouchEvent | React.MouseEvent) => {
        e.preventDefault();
        isDragging.current = false;
        joystickRef.current = { x: 0, y: 0 };
        setJoystickPos({ x: 0, y: 0 });
        setIsWalking(false);
    };

    // --- EFFECT FOR MOBILE ROTATION PROMPT ---
    useEffect(() => {
        const checkOrientation = () => {
            const isMobile = window.innerWidth < 768 || ('ontouchstart' in window);
            const isPortrait = window.innerHeight > window.innerWidth;
            
            // Show prompt only if on a mobile device and in portrait mode
            if (isMobile && isPortrait) {
                setShowRotationPrompt(true);
            } else {
                setShowRotationPrompt(false);
            }
        };

        // Run once on mount and on resize/orientation change
        checkOrientation();
        window.addEventListener('resize', checkOrientation);
        window.addEventListener('orientationchange', checkOrientation);

        return () => {
            window.removeEventListener('resize', checkOrientation);
            window.removeEventListener('orientationchange', checkOrientation);
        };
    }, []); 
    // ------------------------------------------

    useEffect(() => {
        if (!mountRef.current) return;

        const scene = new THREE.Scene();
        sceneRef.current = scene;
        scene.background = new THREE.Color(0x111827); 

        const width = mountRef.current.clientWidth;
        const height = mountRef.current.clientHeight;

        // Camera setup
        const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        camera.position.set(0, HUMAN_HEIGHT, 1.5);
        cameraRef.current = camera;
        
        const renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            alpha: false 
        });
        rendererRef.current = renderer;
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        mountRef.current.appendChild(renderer.domElement);

        // Controls setup
        const controls = new OrbitControls(camera, renderer.domElement);
        controlsRef.current = controls;

        controls.enableDamping = true; 
        controls.dampingFactor = 0.15;
        controls.enableZoom = false; 
        controls.enablePan = false; 
        controls.target.set(0, HUMAN_HEIGHT, -1); 
        controls.minPolarAngle = Math.PI / 6; 
        controls.maxPolarAngle = Math.PI / 2.2; 
        controls.minDistance = 0.1; 
        controls.maxDistance = 10;
        controls.update();

        // 3D Ball Indicator setup
        const indicatorGeometry = new THREE.SphereGeometry(0.05, 16, 16);
        const indicatorMaterial = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
        const indicatorMesh = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
        indicatorMesh.visible = false;
        indicatorMesh.name = 'Click Indicator';
        scene.add(indicatorMesh);
        indicatorRef.current = indicatorMesh;

        // --- OPTIMIZED LIGHTING SETUP ---
        
        // 1. Soft Ambient Light (General fill)
        const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
        scene.add(ambientLight);

        // 2. Main Key Light (Simulates window light)
        const keyLight = new THREE.DirectionalLight(0xffffff, 3.0);
        keyLight.position.set(5, 5, -2); 
        keyLight.target.position.set(0, 0, 0);
        scene.add(keyLight);
        scene.add(keyLight.target);

        // 3. Fill Light (Softens shadows)
        const fillLight = new THREE.DirectionalLight(0xffffff, 1.2);
        fillLight.position.set(-5, 3, 5);
        scene.add(fillLight);
        
        // 4. Subtle Back Light (Adds rim light)
        const backLight = new THREE.DirectionalLight(0xffffff, 0.5);
        backLight.position.set(0, 5, 8); 
        scene.add(backLight);
        
        // --- END LIGHTING SETUP ---

        const loader = new GLTFLoader();
        loader.load(
            '/baked.glb', 
            (gltf) => {
                gltf.scene.scale.set(1, 1, 1);
                gltf.scene.position.set(0, 0, 0);
                
                let allMeshNames: string[] = []; 

                gltf.scene.traverse((child) => {
                    if (child instanceof THREE.Mesh) {
                        // **DEBUG STEP: Log ALL mesh names**
                        allMeshNames.push(child.name);

                        // Ensure all meshes have materials suitable for customization
                        if (child.material instanceof THREE.MeshStandardMaterial) {
                            child.material.metalness = Math.max(0.1, child.material.metalness);
                            child.material.roughness = Math.max(0.1, child.material.roughness);
                        }

                        const childNameLower = child.name.trim().toLowerCase();
                        
                        // Collect meshes for customization groups
                        if (SOFA_OBJECT_NAMES_LOWER.includes(childNameLower)) {
                            if (!sofaMeshesRef.current.includes(child)) {
                                sofaMeshesRef.current.push(child);
                            }
                        } else if (TABLE_OBJECT_NAMES_LOWER.includes(childNameLower)) {
                            if (!tableMeshesRef.current.includes(child)) {
                                tableMeshesRef.current.push(child);
                            }
                        } else if (CURTAIN_OBJECT_NAMES_LOWER.includes(childNameLower)) {
                            if (!curtainMeshesRef.current.includes(child)) {
                                curtainMeshesRef.current.push(child);
                            }
                        }
                    }
                });

                console.log('%c[Three.js DEBUG - All Meshes]: Check this list for the exact sofa backrest name!', 'color: red; font-weight: bold;');
                console.log(allMeshNames);
                console.log(`%cSofa Meshes successfully collected (should all change color): ${sofaMeshesRef.current.map(m => m.name).join(', ')}`, 'color: lightgreen;');

                // Apply initial materials (index 0)
                applyMaterial(sofaMeshesRef, SOFA_MATERIAL_OPTIONS, 0);
                applyMaterial(tableMeshesRef, TABLE_MATERIAL_OPTIONS, 0);
                applyMaterial(curtainMeshesRef, CURTAIN_MATERIAL_OPTIONS, 0);
                
                scene.add(gltf.scene);
                setLoading(false); // Fix: Only set to false after successful load
            },
            undefined,
            (error) => {
                console.error('Error loading GLB:', error);
                setLoading(false);
            }
        );

        renderer.domElement.addEventListener('pointerdown', handlePointerDown, false);
        renderer.domElement.addEventListener('pointerup', handlePointerUp, false);

        const animate = () => {
            requestRef.current = window.requestAnimationFrame(animate); 
            const camera = cameraRef.current;
            const controls = controlsRef.current;
            const renderer = rendererRef.current;
            const scene = sceneRef.current;

            if (!camera || !controls || !renderer || !scene) return;

            // Movement logic...
            const isMoving = Math.abs(joystickRef.current.x) > 0.01 || Math.abs(joystickRef.current.y) > 0.01;
            
            if (isMoving) {
                const forward = new THREE.Vector3();
                camera.getWorldDirection(forward);
                forward.y = 0;
                forward.normalize();

                const right = new THREE.Vector3();
                right.crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

                const moveForward = forward.multiplyScalar(joystickRef.current.y * WALK_SPEED);
                const moveRight = right.multiplyScalar(joystickRef.current.x * WALK_SPEED);

                const movement = new THREE.Vector3().add(moveForward).add(moveRight);
                
                camera.position.x += movement.x;
                camera.position.z += movement.z;
                controls.target.x += movement.x;
                controls.target.z += movement.z;
            }
            
            // Boundary checks and height lock
            camera.position.y = HUMAN_HEIGHT;
            controls.target.y = HUMAN_HEIGHT;
            camera.position.x = Math.max(ROOM_BOUNDARIES.X_MIN, Math.min(ROOM_BOUNDARIES.X_MAX, camera.position.x));
            camera.position.z = Math.max(ROOM_BOUNDARIES.Z_MIN, Math.min(ROOM_BOUNDARIES.Z_MAX, camera.position.z));

            controls.update(); 
            renderer.render(scene, camera);
        };
        
        animate();

        const handleResize = () => {
            if (mountRef.current && cameraRef.current && rendererRef.current) {
                const newWidth = mountRef.current.clientWidth;
                const newHeight = mountRef.current.clientHeight;
                
                cameraRef.current.aspect = newWidth / newHeight;
                cameraRef.current.updateProjectionMatrix();
                
                rendererRef.current.setSize(newWidth, newHeight);
            }
        };

        window.addEventListener('resize', handleResize);

        return () => {
            if (requestRef.current !== null) { 
                cancelAnimationFrame(requestRef.current);
            }
            
            renderer.domElement.removeEventListener('pointerdown', handlePointerDown, false);
            renderer.domElement.removeEventListener('pointerup', handlePointerUp, false);
            
            if (mountRef.current && renderer.domElement) {
                mountRef.current.removeChild(renderer.domElement);
            }

            renderer.dispose();
            controls.dispose();
            window.removeEventListener('resize', handleResize);
        };
    }, [applyMaterial]); 


    // UI logic
    let optionsToDisplay: MaterialOption[];
    let currentSelectedIndex: number;
    let title: string;

    if (currentSelection === 'Sofa') {
        optionsToDisplay = SOFA_MATERIAL_OPTIONS;
        currentSelectedIndex = sofaMaterialIndex;
        title = '🛋️ Change Sofa Fabric';
    } else if (currentSelection === 'Table') {
        optionsToDisplay = TABLE_MATERIAL_OPTIONS;
        currentSelectedIndex = tableMaterialIndex;
        title = '☕ Change Table Design';
    } else if (currentSelection === 'Curtain') {
        optionsToDisplay = CURTAIN_MATERIAL_OPTIONS;
        currentSelectedIndex = curtainMaterialIndex;
        title = '🪟 Change Curtain Fabric';
    } else {
        optionsToDisplay = SOFA_MATERIAL_OPTIONS; 
        currentSelectedIndex = -1; 
        title = '';
    }

    return (
        <div 
            className="relative h-screen w-screen bg-gray-900 overflow-hidden select-none" 
            suppressHydrationWarning
        >
            <div 
                ref={mountRef} 
                className="h-full w-full"
                suppressHydrationWarning
            />
            
            {/* Joystick Control */}
            <div 
                className="absolute bottom-8 left-8 z-20 touch-none"
                onMouseMove={handleJoystickMove}
                onMouseUp={handleJoystickEnd}
                onMouseLeave={handleJoystickEnd}
                onTouchMove={handleJoystickMove}
                onTouchEnd={handleJoystickEnd}
                onTouchCancel={handleJoystickEnd}
            >
                <div 
                    id="joystick-base"
                    className="relative w-36 h-36 bg-white/10 rounded-full border-4 border-white/20 backdrop-blur-md shadow-2xl cursor-pointer"
                    onMouseDown={handleJoystickStart}
                    onTouchStart={handleJoystickStart}
                    style={{ touchAction: 'none' }}
                >
                    <div 
                        className="absolute top-1/2 left-1/2 w-14 h-14 bg-linear-to-br from-blue-400 to-blue-600 rounded-full shadow-xl transition-all duration-75"
                        style={{
                            transform: `translate(calc(-50% + ${joystickPos.x}px), calc(-50% + ${joystickPos.y}px))`,
                            boxShadow: isDragging.current ? '0 0 20px rgba(59, 130, 246, 0.6)' : '0 4px 12px rgba(0,0,0,0.4)'
                        }}
                    >
                        <div className="absolute inset-2 bg-white/30 rounded-full" />
                    </div>
                    
                    <div className="absolute top-1/2 left-1/2 w-2 h-2 bg-white/50 rounded-full transform -translate-x-1/2 -translate-y-1/2"></div>
                </div>
                
                <div className="text-white/60 text-xs text-center mt-2 font-medium">
                    Walk
                </div>
            </div>

            {/* Dynamic Material Selector */}
            {showMaterialSelector && currentSelection && (
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-black/70 backdrop-blur-sm text-white p-6 rounded-xl z-30 border border-white/20 shadow-2xl">
                    <h3 className="font-bold text-xl mb-4">{title}</h3>
                    <div className="grid grid-cols-3 gap-3 max-w-sm">
                        {optionsToDisplay.map((option, index) => (
                            <button
                                key={option.name}
                                onClick={() => handleMaterialChange(index)}
                                className={`
                                    flex flex-col items-center p-3 rounded-lg transition-all text-sm font-medium border-2
                                    ${index === currentSelectedIndex 
                                        ? 'border-blue-500 bg-blue-500/20 text-blue-300 scale-105' 
                                        : 'border-white/10 bg-white/5 hover:bg-white/10'
                                    }
                                `}
                            >
                                <div 
                                    className="w-8 h-8 rounded-full mb-2 border-2 border-white/40"
                                    style={{ 
                                        backgroundColor: `#${option.color.toString(16).padStart(6, '0')}`,
                                        opacity: option.opacity !== undefined ? option.opacity : 1.0 
                                    }}
                                />
                                <span>{option.name}</span>
                            </button>
                        ))}
                    </div>
                    <button 
                        onClick={() => {
                            setShowMaterialSelector(false);
                            if(indicatorRef.current) indicatorRef.current.visible = false;
                        }}
                        className="mt-4 w-full py-2 bg-gray-700/50 rounded-lg hover:bg-gray-600/50 text-sm font-medium"
                    >
                        Close
                    </button>
                </div>
            )}


            {/* Instructions */}
            <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md text-white p-4 rounded-xl z-20 max-w-xs border border-white/10">
                <h3 className="font-bold mb-3 text-lg">🎮 Controls</h3>
                <ul className="text-sm space-y-2">
                    <li className="flex items-center gap-2">
                        <span className="text-blue-400">🕹️</span>
                        <span>Drag joystick to walk</span>
                    </li>
                    <li className="flex items-center gap-2">
                        <span className="text-green-400">🖱️</span>
                        <span>Drag screen to look around</span>
                    </li>
                    <li className="flex items-center gap-2">
                        <span className="text-purple-400">👆</span>
                        <span>Click on Sofa, Table, or Curtains to customize</span>
                    </li>
                </ul>
                {isWalking && (
                    <div className="mt-3 flex items-center gap-2 text-green-400 animate-pulse">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-xs">Walking...</span>
                    </div>
                )}
            </div>

            {/* Crosshair (Kept for navigation) */}
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none">
                <div className="w-6 h-6">
                    <div className="absolute top-1/2 left-0 right-0 h-px bg-white/50"></div>
                    <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/50"></div>
                    <div className="absolute top-1/2 left-1/2 w-1 h-1 bg-white/30 rounded-full transform -translate-x-1/2 -translate-y-1/2"></div>
                </div>
            </div>
            
            {/* --- MOBILE ROTATION PROMPT OVERLAY (NEW) --- */}
            {showRotationPrompt && (
                <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center text-white z-50">
                    <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 mb-4 animate-pulse text-blue-400">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1h3M12 1v12m4.243-1.414 1.414-1.414M16.97 12l2.122-2.121M18.384 10.5h-12.77M5.029 12l-2.12-2.121M17.657 5.029l-1.414 1.414M3.75 12h16.5m-3.75 3.75v3.75m0-3.75h-3.75m3.75 0 1.414 1.414m-1.414 1.414h-3.75m0-3.75v3.75m0-3.75h-3.75m3.75 0-1.414 1.414m1.414 1.414h-3.75" />
                    </svg>

                    <p className="text-xl font-bold mb-2">Rotate Your Device</p>
                    <p className="text-sm text-gray-400 text-center px-8">
                        Please rotate your phone or tablet to landscape orientation for a better 3D viewing experience.
                    </p>
                </div>
            )}
            
            {/* Loading Overlay */}
            {loading && (
                <div 
                    className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-gray-900 via-blue-900/20 to-gray-900 text-white z-30"
                    suppressHydrationWarning 
                >
                    <div className="text-center">
                        <div className="mb-4">
                            <div className="w-16 h-16 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto" />
                        </div>
                        <p className="text-2xl font-bold mb-2">Loading Room...</p>
                        <p className="text-sm text-gray-400">Preparing your virtual tour</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default function VisualizerPage() {
    return <SceneVisualizer />;
}