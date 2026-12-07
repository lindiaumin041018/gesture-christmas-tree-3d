/**
 * 树身：装饰物（方块 / 球 / 拐杖糖）、顶端的星星、悬浮金尘。
 *
 * 装饰物和金尘全部走 InstancedMesh：同一种「几何体 + 材质」的组合只提交一次
 * draw call。合起来 3500 个粒子从 3500 次 draw call 降到 6 次，
 * 这是中低端设备能跑满帧的关键。
 */
import * as THREE from 'three';
import { CONFIG, THEME } from './config.js';
import { mainGroup, camera, clock } from './scene.js';
import { Particle, particleSystem, registerInstancedMesh } from './particle.js';
import { createCaneTexture } from './utils.js';

let star = null;

/** 主题色板：每种装饰物对应一种颜色 + 材质。 */
function themeMaterials() {
    const t = THEME;
    const std = (color, opts = {}) => new THREE.MeshStandardMaterial({
        color, metalness: 0.6, roughness: 0.35,
        envMapIntensity: 1.5,
        emissive: color, emissiveIntensity: 0.35, ...opts,
    });
    return {
        pinkBox: std(t.primary),
        lightPinkBox: std(t.secondary, { metalness: 0.3, roughness: 0.5 }),
        pinkSphere: new THREE.MeshStandardMaterial({ color: t.primary, metalness: 0.8, roughness: 0.15, emissive: t.primary, emissiveIntensity: 0.5 }),
        whiteSphere: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.2, roughness: 0.2, emissive: 0xffffff, emissiveIntensity: 0.4 }),
        hotPinkSphere: new THREE.MeshStandardMaterial({ color: t.ribbon || t.primary, metalness: 0.8, roughness: 0.1, emissive: t.ribbon || t.primary, emissiveIntensity: 0.8 }),
        cyanBox: std(t.primary),
        magentaBox: std(t.secondary, { metalness: 0.3, roughness: 0.5 }),
        cyanSphere: new THREE.MeshStandardMaterial({ color: t.primary, metalness: 0.8, roughness: 0.15, emissive: t.primary, emissiveIntensity: 0.6 }),
        magentaSphere: new THREE.MeshStandardMaterial({ color: t.secondary, metalness: 0.8, roughness: 0.1, emissive: t.secondary, emissiveIntensity: 0.8 }),
        blossomBox: std(t.primary, { metalness: 0.1, roughness: 0.6 }),
        blossomWhiteBox: std(t.secondary, { metalness: 0.1, roughness: 0.6 }),
        blossomSphere: new THREE.MeshStandardMaterial({ color: t.primary, metalness: 0.2, roughness: 0.4, emissive: t.primary, emissiveIntensity: 0.45 }),
        lanternRed: new THREE.MeshPhysicalMaterial({ color: 0xc8102e, metalness: 0.2, roughness: 0.25, clearcoat: 1.0, emissive: 0xc8102e, emissiveIntensity: 0.55 }),
        goldSphere: new THREE.MeshStandardMaterial({ color: 0xe8b04b, metalness: 1.0, roughness: 0.15, emissive: 0x8a5a00, emissiveIntensity: 0.4 }),
        // 旧版金色（仅作兜底）
        gold: std(0xffd966, { metalness: 1.0, roughness: 0.1 }),
        green: std(0x03180a, { metalness: 0.2, roughness: 0.8 }),
        red: std(0x990000),
        cane: new THREE.MeshStandardMaterial({ map: createCaneTexture(), roughness: 0.4 }),
    };
}

export function createTree() {
    const geo = {
        sphere: new THREE.SphereGeometry(0.5, 32, 32),
        box: new THREE.BoxGeometry(0.55, 0.55, 0.55),
    };

    const mat = themeMaterials();
    const isSphereKey = (k) => k.endsWith('Sphere') || k === 'lanternRed';

    // 每种装饰物的出现权重来自主题定义
    const kinds = THEME.kinds.map((k) => ({
        type: k.key.toUpperCase(),
        geo: isSphereKey(k.key) ? geo.sphere : geo.box,
        mat: mat[k.key] || mat.gold,
        weight: k.weight,
    }));

    // InstancedMesh 的容量必须提前确定，所以先掷骰子决定每种各有几个
    const assignments = rollKinds(kinds, CONFIG.particles.count);

    kinds.forEach((kind, k) => {
        const total = assignments[k];
        if (!total) return;

        const instanced = makeInstancedMesh(kind.geo, kind.mat, total);

        for (let i = 0; i < total; i++) {
            const holder = new THREE.Object3D();
            holder.scale.setScalar(0.4 + Math.random() * 0.5);
            holder.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
            particleSystem.push(new Particle(holder, kind.type, false, { mesh: instanced, index: i }));
        }
    });

    // 古风：加几根深色梅枝
    if (THEME.id === 'gufeng') createBranches();

    star = createTopper();
    mainGroup.add(star);

    // 螺旋光带（粉 / 赛博有，古风无）
    if (THEME.ribbon) createRibbon();
    // 树底辉光
    createBaseGlow();
}

/** 古风梅枝：几根深色弯曲圆柱，从树干向外伸展。 */
function createBranches() {
    const mat = new THREE.MeshStandardMaterial({ color: 0x2a1608, roughness: 0.9, metalness: 0.1 });
    const branchDefs = [
        { from: [0, -10, 0], to: [-4, -3, 1], r: 0.35 },
        { from: [0, -6, 0], to: [4, 0, -1], r: 0.3 },
        { from: [0, -2, 0], to: [-3.5, 4, -2], r: 0.25 },
        { from: [0, 2, 0], to: [3, 7, 2], r: 0.2 },
    ];
    for (const b of branchDefs) {
        const a = new THREE.Vector3(...b.from);
        const c = new THREE.Vector3(...b.to);
        const dir = c.clone().sub(a);
        const len = dir.length();
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(b.r * 0.6, b.r, len, 8), mat);
        mesh.position.copy(a).add(c).multiplyScalar(0.5);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        mainGroup.add(mesh);
    }
    // 主干
    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.8, CONFIG.particles.treeHeight * 0.55, 8),
        mat
    );
    trunk.position.set(0, -CONFIG.particles.treeHeight * 0.28, 0);
    mainGroup.add(trunk);
}

/** 螺旋光带：绕树 2.5 圈的发光管。 */
function createRibbon() {
    const pts = [];
    const turns = 2.5;
    const h = CONFIG.particles.treeHeight;
    for (let i = 0; i <= 120; i++) {
        const t = i / 120;
        const y = -h / 2 + t * h;
        const r = Math.max(CONFIG.particles.treeRadius * (1.0 - t), 0.6) + 0.9;
        const a = t * turns * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 200, 0.12, 8, false);
    const mat = new THREE.MeshBasicMaterial({ color: THEME.ribbon, transparent: true, opacity: 0.9 });
    const ribbon = new THREE.Mesh(geo, mat);
    ribbon.name = 'ribbon';
    mainGroup.add(ribbon);
}

/** 树底辉光圆盘。 */
function createBaseGlow() {
    const geo = new THREE.CircleGeometry(CONFIG.particles.treeRadius * 1.1, 48);
    const mat = new THREE.MeshBasicMaterial({
        color: THEME.baseGlow, transparent: true, opacity: 0.28,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const disc = new THREE.Mesh(geo, mat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = -CONFIG.particles.treeHeight / 2 - 0.6;
    mainGroup.add(disc);
}

/** 按权重把 total 个名额分配给各种装饰物。 */
function rollKinds(kinds, total) {
    const counts = new Array(kinds.length).fill(0);

    for (let i = 0; i < total; i++) {
        let r = Math.random();
        let k = 0;
        while (k < kinds.length - 1 && (r -= kinds[k].weight) >= 0) k++;
        counts[k]++;
    }

    return counts;
}

function makeInstancedMesh(geometry, material, count) {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // 粒子散开后会远超初始包围球，交给 GPU 画就好，不值得每帧重算
    mesh.frustumCulled = false;
    mainGroup.add(mesh);
    return registerInstancedMesh(mesh);
}

/**
 * 让星星始终正对镜头。
 *
 * 星星是一个沿 Z 轴挤出的扁平五角星，而整棵树是持续自转的 —— 每转过 90°
 * 就会看到它的侧面，变成一块没有形状的金片。做成 billboard 之后，
 * 无论树怎么转、用户怎么拖动视角，星星都保持完整的五角形。
 */
export function updateStar() {
    if (!star) return;

    // 尖顶（粉）和灯笼（古风）是立体物，不需要正对镜头；只有扁平星需要 billboard
    if (THEME.topper === 'wireStar') star.lookAt(camera.position);

    // 轻微的明暗呼吸，让树顶不至于死板（尖顶也适用）
    if (star.material && star.material.emissiveIntensity !== undefined) {
        star.material.emissiveIntensity = 1.0 + 0.35 * Math.sin(clock.elapsedTime * 1.6);
    }
}

/** 树顶饰：按主题来——粉=尖顶（无星）、赛博=线框星、古风=红灯笼。 */
function createTopper() {
    const topY = CONFIG.particles.treeHeight / 2 + 1.2;
    if (THEME.topper === 'tip') {
        const geo = new THREE.ConeGeometry(0.9, 2.6, 32);
        const mat = new THREE.MeshStandardMaterial({
            color: THEME.primary, emissive: THEME.primary, emissiveIntensity: 1.0,
            metalness: 0.6, roughness: 0.2,
        });
        const tip = new THREE.Mesh(geo, mat);
        tip.position.set(0, topY, 0);
        return tip;
    }
    if (THEME.topper === 'wireStar') {
        const shape = new THREE.Shape();
        const points = 5;
        for (let i = 0; i < points * 2; i++) {
            const angle = (i * Math.PI) / points + Math.PI / 2;
            const r = i % 2 === 0 ? 1.5 : 0.7;
            const x = Math.cos(angle) * r;
            const y = Math.sin(angle) * r;
            if (i === 0) shape.moveTo(x, y);
            else shape.lineTo(x, y);
        }
        shape.closePath();
        const geo = new THREE.EdgesGeometry(new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false }));
        const mat = new THREE.LineBasicMaterial({ color: THEME.primary });
        const starMesh = new THREE.LineSegments(geo, mat);
        starMesh.position.set(0, topY, 0);
        // 线框没有 emissive，呼吸效果由 updateStar 的守卫跳过
        return starMesh;
    }
    // lantern：红灯笼（球 + 金顶 + 金底），挂在花冠顶端，离花冠近一点
    const group = new THREE.Group();
    const body = new THREE.Mesh(
        new THREE.SphereGeometry(1.1, 24, 18),
        new THREE.MeshPhysicalMaterial({ color: 0xc8102e, emissive: 0xc8102e, emissiveIntensity: 0.7, roughness: 0.3, clearcoat: 1 })
    );
    body.scale.y = 1.25;
    const capMat = new THREE.MeshStandardMaterial({ color: 0xe8b04b, metalness: 1, roughness: 0.2, emissive: 0x8a5a00, emissiveIntensity: 0.5 });
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.3, 16), capMat);
    capTop.position.y = 1.45;
    const capBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.3, 16), capMat);
    capBottom.position.y = -1.45;
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), capMat);
    tassel.position.y = -2.0;
    group.add(body, capTop, capBottom, tassel);
    group.position.set(0, CONFIG.particles.treeHeight / 2 + 0.2, 0);
    return group;
}

function createStar() {
    return createTopper();
}

/** 悬浮的金色尘埃，只在「散开」状态下可见。 */
export function createDust() {
    const count = CONFIG.particles.dustCount;
    if (!count) return;

    const geometry = new THREE.TetrahedronGeometry(0.08, 0);
    const material = new THREE.MeshBasicMaterial({ color: THEME.dust, transparent: true, opacity: 0.8 });
    const instanced = makeInstancedMesh(geometry, material, count);

    for (let i = 0; i < count; i++) {
        const holder = new THREE.Object3D();
        holder.scale.setScalar(0.5 + Math.random());
        particleSystem.push(new Particle(holder, 'DUST', true, { mesh: instanced, index: i }));
    }
}
