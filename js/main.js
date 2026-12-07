/**
 * 入口：按顺序搭好场景，先跑起渲染循环，再去后台加载手势模型。
 */
import { CONFIG, STATE, applyQuality, applyTheme, THEME } from './config.js';
import { initScene, composer, controls, mainGroup, clock } from './scene.js';
import { createTree, createDust, updateStar } from './tree.js';
import { createSnow, updateSnow } from './snow.js';
import { initPhotos, loadInitialPhotos } from './photos.js';
import { updateParticles } from './particle.js';
import { initGestures } from './gestures.js';
import { initUI, hideLoader, setStatus } from './ui.js';
import { initDemo, isDemoMode, updateDemo } from './demo.js';
import { particleSystem } from './particle.js';

function boot() {
    const theme = applyTheme();
    applyThemeToPage(theme);
    const tier = applyQuality();
    console.info(
        `[tree] 画质档位：${tier}（装饰物 ${CONFIG.particles.count} / 金尘 ${CONFIG.particles.dustCount} / 雪花 ${CONFIG.particles.snowCount}）` +
        ' · 可用 ?quality=high|medium|low 强制指定'
    );

    // 要在 initUI 之前确定，否则首次引导会盖在演示画面上
    initDemo(pickRandomPhoto);

    initScene();
    createTree();
    createDust();
    createSnow();
    initPhotos();
    initUI();

    // 关键：先让画面动起来再做别的。
    // 旧版本要 await 完 MediaPipe 才调 animate()，模型下载失败就是一片永久黑屏。
    animate();
    hideLoader();

    loadInitialPhotos();

    if (isDemoMode()) return;

    setStatus('正在加载手势模型…');
    initGestures().then((ok) => {
        if (ok) return;
        console.info('[tree] 手势不可用，可用鼠标拖拽旋转、滚轮缩放，T / S 切换形态');
    });
}

/** 随机挑一张照片作为 FOCUS 目标。 */
function pickRandomPhoto() {
    const photos = particleSystem.filter((p) => p.type === 'PHOTO');
    return photos.length ? photos[Math.floor(Math.random() * photos.length)].mesh : null;
}

function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.1); // 切回标签页时 dt 会很大，钳一下防止粒子瞬移

    updateDemo(dt, pickRandomPhoto);
    updateRotation(dt);

    // 必须在 updateParticles 之前刷新：FOCUS 模式要把世界坐标换算回 mainGroup
    // 的局部坐标，而 matrixWorld 默认要等到 render() 才更新 —— 那样用的就是上一帧
    // 的朝向，被选中的照片在树旋转时会跟着飘而不是钉在镜头前。
    mainGroup.updateMatrixWorld(true);

    updateParticles(dt, STATE.mode, STATE.focusTarget);
    updateSnow(dt);
    updateStar();

    controls.update();
    composer.render();
}

/** 手势散开时由手的位置驱动旋转，否则缓慢自转。 */
function updateRotation(dt) {
    if (STATE.mode === 'SCATTER' && STATE.hand.detected) {
        const targetY = STATE.hand.x * Math.PI * 0.9;
        const targetX = STATE.hand.y * Math.PI * 0.25;
        STATE.rotation.y += (targetY - STATE.rotation.y) * 3.0 * dt;
        STATE.rotation.x += (targetX - STATE.rotation.x) * 3.0 * dt;
    } else if (!STATE.userControllingCamera) {
        const spin = STATE.mode === 'TREE' ? 0.3 : 0.1;
        STATE.rotation.y += spin * dt;
        if (STATE.mode === 'TREE') {
            STATE.rotation.x += (0 - STATE.rotation.x) * 2.0 * dt;
        }
    }

    mainGroup.rotation.y = STATE.rotation.y;
    mainGroup.rotation.x = STATE.rotation.x;
}

/** 把主题标题 / 强调色 / 切换器状态写到页面上。 */
function applyThemeToPage(theme) {
    document.title = `${theme.title} · ${theme.titleZh}`;
    const h1 = document.querySelector('#ui-layer h1');
    if (h1) {
        h1.textContent = theme.title;
        h1.style.background = theme.titleGradient;
        h1.style.webkitBackgroundClip = 'text';
        h1.style.backgroundClip = 'text';
    }
    document.documentElement.style.setProperty('--theme-accent', theme.accentCss);
    document.documentElement.style.setProperty('--theme-accent-dim', theme.accentDim);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', '#' + theme.bg.toString(16).padStart(6, '0'));
    // 切换器按钮高亮当前主题
    document.querySelectorAll('.theme-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.theme === theme.id);
    });
    // 引导文案按主题改（古风不是圣诞树）
    const onboardTitle = document.querySelector('.onboarding-card h2');
    if (onboardTitle) {
        onboardTitle.textContent = theme.id === 'gufeng'
            ? '用手势控制这棵梅花树'
            : '用手势控制这棵树';
    }
    const gestureSpans = document.querySelectorAll('.gesture-list li > span:last-child');
    if (theme.id === 'gufeng' && gestureSpans.length >= 2) {
        gestureSpans[0].textContent = '粒子聚成梅花树';
        gestureSpans[1].textContent = '花瓣散开，左右移动手掌转动视角';
    }
}

/** 主题切换：换 ?theme= 参数后重载（最稳，分享链接也带主题）。 */
function initThemeSwitcher() {
    document.querySelectorAll('.theme-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const url = new URL(location.href);
            url.searchParams.set('theme', btn.dataset.theme);
            location.href = url.toString();
        });
    });
}

boot();
initThemeSwitcher();
