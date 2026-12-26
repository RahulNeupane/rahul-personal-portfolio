import * as THREE from "three";

const sceneElement = document.getElementById("drift-scene");
const canvas = document.getElementById("drift-canvas");
const aboutMark = sceneElement?.closest(".about-mark");
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

if (!sceneElement || !canvas || !aboutMark) {
  // The scene is optional; the rest of the portfolio remains usable if it is removed.
} else if (!window.WebGLRenderingContext) {
  sceneElement.classList.add("is-fallback");
} else {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x090b19, 0.055);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 80);
  camera.position.set(0.35, 3.15, 11.5);
  camera.lookAt(0, 0.92, 0);

  const car = createCar();
  const track = createTrack();
  const motionLines = createMotionLines();
  const smoke = createSmokeSystem();
  const ambientParticles = createAmbientParticles();

  scene.add(track.group, car.group, motionLines, smoke.group, ambientParticles);
  addLighting(scene);

  let isVisible = false;
  let isRunning = false;
  let animationFrame = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let viewWidth = 10;

  function resize() {
    const rect = sceneElement.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    camera.aspect = width / height;
    camera.fov = camera.aspect < 1.7 ? 31 : 27;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, camera.aspect < 1.7 ? 1.25 : 1.5));

    const viewHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
    viewWidth = viewHeight * camera.aspect;
  }

  function renderStatic() {
    car.group.visible = true;
    car.group.position.set(0, 0.62, 0);
    car.group.rotation.set(0, -0.035, 0);
    motionLines.visible = false;
    smoke.hide();
    renderer.render(scene, camera);
  }

  function animate(now) {
    if (!isVisible && !reducedMotionQuery.matches) {
      isRunning = false;
      animationFrame = 0;
      return;
    }

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (reducedMotionQuery.matches) {
      renderStatic();
      isRunning = false;
      animationFrame = 0;
      return;
    }

    elapsed += dt;
    const cycleTime = elapsed % 18;
    const launch = 1.35;
    const exit = 8.7;
    const active = cycleTime >= launch && cycleTime <= exit;
    const progress = active ? THREE.MathUtils.clamp((cycleTime - launch) / (exit - launch), 0, 1) : 0;
    const eased = easeInOutCubic(progress);
    const startX = -viewWidth * 0.5 - 3.25;
    const endX = viewWidth * 0.5 + 3.25;

    car.group.visible = active;
    if (active) {
      const driftWeight = Math.sin(Math.PI * THREE.MathUtils.clamp((progress - 0.17) / 0.56, 0, 1));
      car.group.position.x = THREE.MathUtils.lerp(startX, endX, eased);
      car.group.position.y = 0.62 + Math.sin(progress * Math.PI) * 0.045;
      car.group.rotation.z = THREE.MathUtils.lerp(-0.025, 0.02, progress) + driftWeight * 0.12;
      car.group.rotation.y = -0.035 + driftWeight * 0.075;
      car.group.rotation.x = Math.sin(progress * Math.PI) * 0.012;
      car.spinWheels(dt, 13 + driftWeight * 5);
      car.setHeadlightPower(0.65 + driftWeight * 0.35);
      updateMotionLines(motionLines, car.group.position.x, car.group.position.y, driftWeight);
      updateSmoke(smoke, car, dt, active && progress > 0.16 && progress < 0.82, driftWeight);
    } else {
      motionLines.visible = false;
      smoke.fade(dt);
    }

    updateAmbientParticles(ambientParticles, dt);
    renderer.render(scene, camera);
    animationFrame = requestAnimationFrame(animate);
  }

  function start() {
    if (reducedMotionQuery.matches) {
      resize();
      renderStatic();
      return;
    }
    if (isRunning) return;
    isVisible = true;
    isRunning = true;
    lastTime = performance.now();
    resize();
    animationFrame = requestAnimationFrame(animate);
  }

  function stop() {
    isVisible = false;
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    isRunning = false;
  }

  function handleMotionPreference() {
    if (reducedMotionQuery.matches) {
      if (animationFrame) cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      isRunning = false;
      resize();
      renderStatic();
    } else if (isVisible) {
      start();
    }
  }

  resize();
  window.addEventListener("resize", resize, { passive: true });
  reducedMotionQuery.addEventListener?.("change", handleMotionPreference);
  new IntersectionObserver((entries) => {
    if (entries[0]?.isIntersecting) start();
    else stop();
  }, { threshold: 0.12 }).observe(aboutMark);

  if (reducedMotionQuery.matches) renderStatic();

  function createCar() {
    const group = new THREE.Group();
    group.name = "supercar";

    const bodyMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x5576e8,
      metalness: 0.72,
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.12
    });
    const lowerMaterial = new THREE.MeshStandardMaterial({ color: 0x111831, metalness: 0.7, roughness: 0.28 });
    const glassMaterial = new THREE.MeshPhysicalMaterial({ color: 0x08132c, metalness: 0.55, roughness: 0.08, transmission: 0.12, transparent: true, opacity: 0.9, clearcoat: 1 });
    const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x152152, metalness: 0.82, roughness: 0.2 });
    const cyanMaterial = new THREE.MeshStandardMaterial({ color: 0x75e7ed, emissive: 0x75e7ed, emissiveIntensity: 1.7, metalness: 0.3, roughness: 0.2 });
    const redMaterial = new THREE.MeshStandardMaterial({ color: 0xec6e9b, emissive: 0xa91f58, emissiveIntensity: 1.8, metalness: 0.2, roughness: 0.25 });

    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-2.85, 0.38);
    bodyShape.lineTo(-2.68, 0.64);
    bodyShape.lineTo(-2.03, 0.84);
    bodyShape.lineTo(-1.46, 1.55);
    bodyShape.quadraticCurveTo(-1.14, 1.84, -0.63, 1.86);
    bodyShape.lineTo(0.76, 1.82);
    bodyShape.quadraticCurveTo(1.2, 1.75, 1.55, 1.35);
    bodyShape.lineTo(1.82, 1.06);
    bodyShape.lineTo(2.64, 0.88);
    bodyShape.quadraticCurveTo(2.95, 0.77, 3.05, 0.52);
    bodyShape.lineTo(2.94, 0.36);
    bodyShape.lineTo(-2.85, 0.36);
    bodyShape.closePath();

    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(bodyShape, { depth: 1.42, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.045, bevelThickness: 0.045 }), bodyMaterial);
    body.geometry.translate(0, 0, -0.71);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const lower = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.23, 1.48), lowerMaterial);
    lower.position.set(0, 0.38, 0);
    lower.castShadow = true;
    group.add(lower);

    const cabinShape = new THREE.Shape();
    cabinShape.moveTo(-1.52, 1.48);
    cabinShape.lineTo(-1.06, 1.72);
    cabinShape.quadraticCurveTo(-0.84, 1.82, -0.52, 1.82);
    cabinShape.lineTo(0.7, 1.78);
    cabinShape.quadraticCurveTo(1.03, 1.69, 1.3, 1.42);
    cabinShape.lineTo(1.43, 1.24);
    cabinShape.lineTo(-1.68, 1.24);
    cabinShape.closePath();
    const cabin = new THREE.Mesh(new THREE.ExtrudeGeometry(cabinShape, { depth: 1.12, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.02, bevelThickness: 0.02 }), glassMaterial);
    cabin.geometry.translate(0, 0, -0.56);
    cabin.castShadow = true;
    group.add(cabin);

    const roofLine = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.035, 1.16), trimMaterial);
    roofLine.position.set(-0.13, 1.805, 0);
    roofLine.rotation.z = -0.05;
    group.add(roofLine);

    const sideBlade = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.045, 0.08), cyanMaterial);
    sideBlade.position.set(0.18, 0.73, 0.755);
    sideBlade.rotation.z = -0.025;
    group.add(sideBlade);

    const frontSplitter = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.055, 1.62), trimMaterial);
    frontSplitter.position.set(2.82, 0.32, 0);
    frontSplitter.castShadow = true;
    group.add(frontSplitter);

    const rearWing = new THREE.Group();
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.07, 1.55), trimMaterial);
    wing.position.y = 1.3;
    const wingSupportA = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.48, 0.055), trimMaterial);
    wingSupportA.position.set(-0.2, 1.08, 0.5);
    const wingSupportB = wingSupportA.clone();
    wingSupportB.position.z = -0.5;
    rearWing.add(wing, wingSupportA, wingSupportB);
    rearWing.position.x = -2.36;
    group.add(rearWing);

    const frontLight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.9), cyanMaterial);
    frontLight.position.set(2.82, 0.72, 0.68);
    frontLight.rotation.z = -0.22;
    group.add(frontLight);
    const rearLight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 0.98), redMaterial);
    rearLight.position.set(-2.78, 0.72, 0.69);
    rearLight.rotation.z = 0.18;
    group.add(rearLight);

    const wheels = [];
    [-1.7, 1.68].forEach((x) => {
      const wheel = createWheel(x, 0.45, 0.78);
      group.add(wheel.group);
      wheels.push(wheel);
      const farWheel = createWheel(x, 0.45, -0.78, true);
      group.add(farWheel.group);
      wheels.push(farWheel);
    });

    const headlightGlow = new THREE.PointLight(0x75e7ed, 1.2, 4.5, 2);
    headlightGlow.position.set(2.9, 0.72, 0.8);
    group.add(headlightGlow);

    group.scale.setScalar(0.86);
    group.position.y = 0.62;
    return {
      group,
      wheels,
      headlightGlow,
      spinWheels(dt, speed) {
        wheels.forEach((wheel) => { wheel.group.rotation.z -= dt * speed * wheel.direction; });
      },
      setHeadlightPower(power) {
        headlightGlow.intensity = power * 1.25;
      }
    };

    function createWheel(x, y, z, far = false) {
      const group = new THREE.Group();
      group.position.set(x, y, z);
      group.rotation.x = Math.PI / 2;
      group.renderOrder = far ? 0 : 2;
      const tireMaterial = new THREE.MeshStandardMaterial({ color: 0x05070e, metalness: 0.15, roughness: 0.88 });
      const rimMaterial = new THREE.MeshStandardMaterial({ color: 0x7b91e9, metalness: 0.85, roughness: 0.22, emissive: 0x182a6a, emissiveIntensity: 0.45 });
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.22, 24), tireMaterial);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.235, 16), rimMaterial);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.25, 12), cyanMaterial);
      tire.castShadow = rim.castShadow = true;
      group.add(tire, rim, hub);
      if (!far) {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.045, 8, 24), lowerMaterial);
        arch.position.z = 0.12;
        group.add(arch);
      }
      return { group, direction: x > 0 ? -1 : 1 };
    }
  }

  function createTrack() {
    const group = new THREE.Group();
    group.name = "racing-track";
    const roadMaterial = new THREE.MeshStandardMaterial({ color: 0x0c1020, roughness: 0.88, metalness: 0.14 });
    const shoulderMaterial = new THREE.MeshStandardMaterial({ color: 0x161d3b, roughness: 0.72, metalness: 0.2 });
    const cyanMaterial = new THREE.MeshStandardMaterial({ color: 0x75e7ed, emissive: 0x11646b, emissiveIntensity: 1.2, roughness: 0.35 });
    const whiteMaterial = new THREE.MeshStandardMaterial({ color: 0xdbeeff, emissive: 0x233a65, emissiveIntensity: 0.55, roughness: 0.5 });
    const redMaterial = new THREE.MeshStandardMaterial({ color: 0xd84877, emissive: 0x5b1634, emissiveIntensity: 0.35, roughness: 0.48 });

    const road = new THREE.Mesh(new THREE.BoxGeometry(34, 0.14, 5.2), roadMaterial);
    road.position.set(0, 0.06, -0.18);
    road.receiveShadow = true;
    group.add(road);

    const underglow = new THREE.Mesh(new THREE.BoxGeometry(33.5, 0.035, 5.6), shoulderMaterial);
    underglow.position.set(0, -0.01, -0.18);
    group.add(underglow);

    for (let x = -16; x <= 16; x += 1.25) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.018, 0.045), whiteMaterial);
      dash.position.set(x, 0.145, 1.22);
      group.add(dash);
    }

    for (let x = -16; x <= 16; x += 0.72) {
      const segment = Math.round((x + 16) / 0.72);
      [-2.55, 2.18].forEach((z, index) => {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.3), segment % 2 === index ? redMaterial : whiteMaterial);
        curb.position.set(x, 0.15, z);
        curb.rotation.y = index ? 0.02 : -0.02;
        group.add(curb);
      });
    }

    const railMaterial = new THREE.MeshStandardMaterial({ color: 0x4e6ea8, metalness: 0.85, roughness: 0.25, emissive: 0x0a183a, emissiveIntensity: 0.45 });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(32.5, 0.045, 0.045), railMaterial);
    rail.position.set(0, 1.12, -2.08);
    group.add(rail);
    for (let x = -15.5; x <= 15.5; x += 2.25) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.08, 0.045), railMaterial);
      post.position.set(x, 0.58, -2.08);
      group.add(post);
    }

    const markerMaterial = new THREE.MeshBasicMaterial({ color: 0x75e7ed, transparent: true, opacity: 0.42 });
    for (let x = -15; x <= 15; x += 2.4) {
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.48), markerMaterial);
      marker.position.set(x, 0.17, 1.95);
      group.add(marker);
    }

    group.position.y = -0.12;
    return { group };
  }

  function createMotionLines() {
    const group = new THREE.Group();
    group.name = "motion-blur";
    const colors = [0x75e7ed, 0x6f8cff, 0xa77aff];
    for (let index = 0; index < 5; index += 1) {
      const material = new THREE.MeshBasicMaterial({ color: colors[index % colors.length], transparent: true, opacity: 0, depthWrite: false });
      const line = new THREE.Mesh(new THREE.BoxGeometry(1.15 + index * 0.26, 0.018, 0.018), material);
      line.userData.offset = 1.6 + index * 0.38;
      line.userData.height = 0.82 + index * 0.16;
      line.userData.opacity = 0.16 - index * 0.018;
      group.add(line);
    }
    return group;
  }

  function updateMotionLines(group, carX, carY, driftWeight) {
    group.visible = true;
    group.children.forEach((line) => {
      line.position.set(carX - line.userData.offset, carY + line.userData.height, 0.15);
      line.material.opacity = line.userData.opacity * (0.4 + driftWeight * 1.9);
      line.scale.x = 0.8 + driftWeight * 0.8;
    });
  }

  function createSmokeSystem() {
    const group = new THREE.Group();
    group.name = "tire-smoke";
    const texture = createSmokeTexture();
    const particles = [];
    for (let index = 0; index < 34; index += 1) {
      const material = new THREE.SpriteMaterial({ map: texture, color: 0xd7def0, transparent: true, opacity: 0, depthWrite: false, depthTest: true });
      const sprite = new THREE.Sprite(material);
      sprite.visible = false;
      group.add(sprite);
      particles.push({ sprite, age: 999, life: 1, velocity: new THREE.Vector3(), size: 0.2 });
    }
    return {
      group,
      particles,
      hide() { particles.forEach((particle) => { particle.sprite.visible = false; particle.sprite.material.opacity = 0; particle.age = 999; }); },
      fade(dt) { particles.forEach((particle) => { particle.age += dt; particle.sprite.material.opacity = Math.max(0, particle.sprite.material.opacity - dt * 0.9); if (particle.sprite.material.opacity <= 0.01) particle.sprite.visible = false; }); },
      texture
    };
  }

  function updateSmoke(system, carObject, dt, emitting, driftWeight) {
    if (!emitting) {
      system.fade(dt);
      return;
    }
    const emitter = new THREE.Vector3(-1.68, 0.44, 0.76);
    carObject.group.localToWorld(emitter);
    let available = 0;
    system.particles.forEach((particle) => {
      if (particle.age >= particle.life) {
        if (Math.random() < dt * (5 + driftWeight * 11)) {
          spawnSmoke(particle, emitter, driftWeight);
        }
      } else {
        particle.age += dt;
        const lifeProgress = THREE.MathUtils.clamp(particle.age / particle.life, 0, 1);
        particle.velocity.y += dt * (0.09 + driftWeight * 0.08);
        particle.velocity.x -= dt * (0.05 + driftWeight * 0.16);
        particle.sprite.position.addScaledVector(particle.velocity, dt);
        const scale = particle.size * (0.72 + lifeProgress * 2.2);
        particle.sprite.scale.setScalar(scale);
        particle.sprite.material.opacity = 0.34 * Math.pow(1 - lifeProgress, 0.72);
        particle.sprite.material.rotation += dt * 0.25;
        particle.sprite.visible = true;
        available += 1;
      }
    });
    if (available < 4) spawnSmoke(system.particles[available], emitter, driftWeight);
  }

  function spawnSmoke(particle, emitter, driftWeight) {
    particle.age = 0;
    particle.life = 0.65 + Math.random() * 0.95;
    particle.size = 0.17 + Math.random() * 0.18 + driftWeight * 0.12;
    particle.sprite.position.copy(emitter);
    particle.sprite.position.x += (Math.random() - 0.5) * 0.24;
    particle.sprite.position.y += (Math.random() - 0.5) * 0.16;
    particle.sprite.position.z += (Math.random() - 0.5) * 0.32;
    particle.velocity.set(-0.18 - Math.random() * 0.28 - driftWeight * 0.22, 0.13 + Math.random() * 0.24, (Math.random() - 0.5) * 0.18);
    particle.sprite.scale.setScalar(particle.size * 0.55);
    particle.sprite.material.opacity = 0.3;
    particle.sprite.visible = true;
  }

  function createSmokeTexture() {
    const smokeCanvas = document.createElement("canvas");
    smokeCanvas.width = 96;
    smokeCanvas.height = 96;
    const context = smokeCanvas.getContext("2d");
    const gradient = context.createRadialGradient(48, 45, 3, 48, 48, 46);
    gradient.addColorStop(0, "rgba(240, 245, 255, .62)");
    gradient.addColorStop(0.26, "rgba(213, 224, 248, .38)");
    gradient.addColorStop(0.64, "rgba(152, 169, 210, .15)");
    gradient.addColorStop(1, "rgba(112, 128, 170, 0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 96, 96);
    const texture = new THREE.CanvasTexture(smokeCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  function createAmbientParticles() {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(60 * 3);
    for (let index = 0; index < 60; index += 1) {
      positions[index * 3] = (Math.random() - 0.5) * 25;
      positions[index * 3 + 1] = 1 + Math.random() * 4;
      positions[index * 3 + 2] = -2 + Math.random() * 2;
    }
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({ color: 0x75e7ed, size: 0.018, transparent: true, opacity: 0.35, depthWrite: false });
    return new THREE.Points(geometry, material);
  }

  function updateAmbientParticles(points, dt) {
    points.rotation.y += dt * 0.006;
    points.rotation.x = Math.sin(elapsed * 0.08) * 0.025;
  }

  function addLighting(world) {
    world.add(new THREE.HemisphereLight(0x9bcaff, 0x070914, 1.35));

    const key = new THREE.DirectionalLight(0xdce9ff, 2.4);
    key.position.set(-4, 8, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(512, 512);
    key.shadow.camera.left = -10;
    key.shadow.camera.right = 10;
    key.shadow.camera.top = 7;
    key.shadow.camera.bottom = -2;
    key.shadow.camera.near = 0.1;
    key.shadow.camera.far = 30;
    world.add(key);

    const cyan = new THREE.PointLight(0x75e7ed, 7, 7, 2);
    cyan.position.set(-3, 2.1, 3.2);
    world.add(cyan);
    const violet = new THREE.PointLight(0xa77aff, 6, 8, 2);
    violet.position.set(4.1, 2.6, -2.2);
    world.add(violet);
  }

  function easeInOutCubic(value) {
    return value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;
  }
}
