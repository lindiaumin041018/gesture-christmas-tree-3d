/**
 * 主题系统：三版主题都在这里定义，改颜色只改这个文件。
 * ?theme=pink | cyber | gufeng，默认 pink。
 * 每版主题定义：背景、粒子配色、装饰物权重、顶饰、光带、标题、UI 强调色、树形。
 */

export const THEME_IDS = ['pink', 'cyber', 'gufeng'];

export const THEMES = {
    pink: {
        id: 'pink',
        label: '少女粉',
        title: 'Merry Christmas',
        titleZh: '粉色圣诞 · 少女版',
        bg: 0x000000,
        fog: 0x000000,
        // 粒子主色：粉 / 浅粉 / 白
        primary: 0xff8fc7,      // 主粉
        secondary: 0xffc2dd,    // 浅粉
        accent: 0xffffff,       // 白亮点
        deep: 0x2a0a1e,          // 深粉（少量深色块，拉层次）
        dust: 0xffb3d9,          // 粉尘
        snow: 0xffffff,          // 雪 / 星点白
        frame: 0xff9ecf,         // 照片框：粉
        lightInner: 0xff7fb8,    // 树内暖光
        lightSpot: 0xff9ecf,
        lightBack: 0x8899ff,
        titleColor: '#ff9ecf',
        titleGradient: 'linear-gradient(to bottom, #fff, #ff9ecf)',
        accentCss: '#ff9ecf',
        accentDim: 'rgba(255, 158, 207, 0.5)',
        photos: ['lin-wanqing.webp'], // 少女粉用现代装晚晴照片
        topper: 'tip',           // 尖顶，无星星
        ribbon: 0xff4fa3,        // 亮粉螺旋光带
        baseGlow: 0xff4fa3,      // 树底粉辉光
        treeHeight: 24,
        treeRadius: 8,
        shapeExponent: 0.8,
        // 装饰物权重：粉盒 0.40 / 浅粉盒 0.30 / 粉球 0.22 / 白球 0.05 / 亮粉球 0.03
        kinds: [
            { key: 'pinkBox', weight: 0.40 },
            { key: 'lightPinkBox', weight: 0.30 },
            { key: 'pinkSphere', weight: 0.22 },
            { key: 'whiteSphere', weight: 0.05 },
            { key: 'hotPinkSphere', weight: 0.03 },
        ],
    },
    cyber: {
        id: 'cyber',
        label: '赛博',
        title: 'CYBER XMAS',
        titleZh: '赛博圣诞',
        bg: 0x020208,
        fog: 0x020208,
        primary: 0x00f0ff,       // 霓虹青
        secondary: 0xff2bd6,     // 霓虹品红
        accent: 0x7df9ff,
        deep: 0x0a1a2a,
        dust: 0x00e5ff,
        snow: 0x9beaff,
        frame: 0x00f0ff,
        lightInner: 0x00f0ff,
        lightSpot: 0x00f0ff,
        lightBack: 0xff2bd6,
        titleColor: '#00f0ff',
        titleGradient: 'linear-gradient(to bottom, #fff, #00f0ff)',
        accentCss: '#00f0ff',
        accentDim: 'rgba(0, 240, 255, 0.5)',
        photos: ['lin-wanqing.webp'], // 赛博用现代装晚晴照片
        topper: 'wireStar',      // 发光线框星
        ribbon: 0x00f0ff,        // 青色螺旋光带
        baseGlow: 0xff2bd6,      // 树底品红辉光
        treeHeight: 24,
        treeRadius: 8,
        shapeExponent: 0.8,
        kinds: [
            { key: 'cyanBox', weight: 0.40 },
            { key: 'magentaBox', weight: 0.30 },
            { key: 'cyanSphere', weight: 0.22 },
            { key: 'whiteSphere', weight: 0.05 },
            { key: 'magentaSphere', weight: 0.03 },
        ],
    },
    gufeng: {
        id: 'gufeng',
        label: '古风',
        title: '梅 花',
        titleZh: '晚晴古风 · 梅花树',
        bg: 0x0d0a08,            // 暖墨夜
        fog: 0x0d0a08,
        primary: 0xffb7c5,       // 梅花粉
        secondary: 0xfff2f5,     // 花白
        accent: 0xffffff,
        deep: 0x1a0f0a,          // 深枝色
        dust: 0xffc9d6,          // 花瓣尘
        snow: 0xffe9ef,          // 飘落花瓣（雪系统复用）
        frame: 0xc8102e,         // 照片框：中国红
        lightInner: 0xff6b4a,    // 灯笼暖光
        lightSpot: 0xffd9a0,
        lightBack: 0x3a5a8c,
        titleColor: '#e8b04b',
        titleGradient: 'linear-gradient(to bottom, #fff8e7, #e8b04b)',
        accentCss: '#e8b04b',
        accentDim: 'rgba(232, 176, 75, 0.5)',
        photos: ['lin-wanqing-gufeng.webp'], // 古风只用古装晚晴照片（粉白梅花刺绣汉服）
        topper: 'lantern',       // 红灯笼顶饰
        ribbon: null,            // 古风无螺旋光带
        baseGlow: 0xff5a3c,
        treeHeight: 20,          // 梅树更矮更舒展
        treeRadius: 10,
        shapeExponent: 0.6,      // 冠幅更宽更蓬
        kinds: [
            { key: 'blossomBox', weight: 0.40 },
            { key: 'blossomWhiteBox', weight: 0.30 },
            { key: 'blossomSphere', weight: 0.15 },
            { key: 'lanternRed', weight: 0.12 },
            { key: 'goldSphere', weight: 0.03 },
        ],
    },
};

/** 从 URL 读主题，非法值回落到默认 pink。 */
export function pickTheme() {
    const raw = new URLSearchParams(location.search).get('theme');
    if (raw && Object.prototype.hasOwnProperty.call(THEMES, raw)) return THEMES[raw];
    return THEMES.pink;
}
