/**
 * Component View: switch
 * Lite Wearable 的 switch 由底层原生绘制（不是 HTML 元素）。形状只有圆角胶囊轨道和一个白色圆形滑块，
 * 所以用内联 SVG 画，不用 canvas：viewBox 让它在任意宿主尺寸下等比缩放，不读像素尺寸、不管 dpr，
 * checked 变化只改两个属性。
 * 形状与配色来自 OpenHarmony graphic_ui 的 UIToggleButton / UICheckBox，坐标系按真机基准 46×46
 * （DEFAULT_HOT_WIDTH = 46，绘制时整体按 min(宽, 高)/46 缩放，轨道居中）：
 *   - 轨道：圆角矩形，宽 32、高 22（圆角 11×2），左上角 (7, 12)；
 *   - 滑块：白色实心圆，半径 9（= 圆角 11 − 2），圆心 y=23，未选中 cx=18、选中 cx=28；
 *   - 轨道颜色：选中 rgb(31,113,255) 不透明，未选中白色、不透明度 97/255。
 * 应用只声明 checked 和尺寸；background-color 等仍由宿主 CSS 正常绘制在 SVG 下面。
 */
const ComponentViewSwitch = (() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const VIEWBOX_SIZE = 46;
  const TRACK_X = 7;
  const TRACK_Y = 12;
  const TRACK_WIDTH = 32;
  const TRACK_HEIGHT = 22;
  const TRACK_RADIUS = 11;
  const THUMB_RADIUS = 9;
  const THUMB_CY = 23;
  const THUMB_LEFT_CX = 18;
  const THUMB_RIGHT_CX = 28;
  const UNSELECTED_OPACITY = 97 / 255;
  const SELECTED_TRACK_COLOR = 'rgb(31, 113, 255)';
  const THUMB_COLOR = '#ffffff';

  function isChecked(raw) {
    return raw === true || raw === 'true';
  }

  function svgNode(name, attrs) {
    const node = document.createElementNS(SVG_NS, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    return node;
  }

  return {
    attrs: ['checked'],

    createDom(el, state) {
      const svg = svgNode('svg', {
        viewBox: '0 0 ' + VIEWBOX_SIZE + ' ' + VIEWBOX_SIZE,
        preserveAspectRatio: 'xMidYMid meet',
        'data-simulator-view': 'switch',
        'aria-hidden': 'true',
      });
      const track = svgNode('rect', {
        x: TRACK_X,
        y: TRACK_Y,
        width: TRACK_WIDTH,
        height: TRACK_HEIGHT,
        rx: TRACK_RADIUS,
        ry: TRACK_RADIUS,
        fill: THUMB_COLOR,
        opacity: UNSELECTED_OPACITY,
      });
      const thumb = svgNode('circle', {
        cx: THUMB_LEFT_CX,
        cy: THUMB_CY,
        r: THUMB_RADIUS,
        fill: THUMB_COLOR,
      });
      svg.appendChild(track);
      svg.appendChild(thumb);
      state.track = track;
      state.thumb = thumb;
      return svg;
    },

    updateDom(el, state) {
      const track = state.track;
      const thumb = state.thumb;
      if (!track || !thumb) return;
      const checked = isChecked(state.attrs.checked);
      track.setAttribute('fill', checked ? SELECTED_TRACK_COLOR : THUMB_COLOR);
      track.setAttribute('opacity', String(checked ? 1 : UNSELECTED_OPACITY));
      thumb.setAttribute('cx', String(checked ? THUMB_RIGHT_CX : THUMB_LEFT_CX));
    },
  };
})();

ComponentView.register('switch', ComponentViewSwitch);
