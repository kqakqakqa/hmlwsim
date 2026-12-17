/**
 * Style Converter - 样式属性映射、取值格式化与内联样式应用。纯函数，自身不持有沙箱状态。
 */
const SandboxStyle = (() => {
  const STYLE_PROP_MAP = {
    width: 'width', height: 'height',
    maxWidth: 'max-width', maxHeight: 'max-height',
    minWidth: 'min-width', minHeight: 'min-height',
    aspectRatio: 'aspect-ratio',
    flexDirection: 'flex-direction', flexWrap: 'flex-wrap',
    justifyContent: 'justify-content', alignItems: 'align-items',
    alignContent: 'align-content', alignSelf: 'align-self',
    backgroundColor: 'background-color', background: 'background',
    backgroundImage: 'background-image', backgroundRepeat: 'background-repeat',
    backgroundSize: 'background-size', backgroundPosition: 'background-position',
    color: 'color', fontSize: 'font-size', fontWeight: 'font-weight',
    fontStyle: 'font-style', fontFamily: 'font-family',
    textAlign: 'text-align', textIndent: 'text-indent',
    textDecoration: 'text-decoration', textOverflow: 'text-overflow',
    lineHeight: 'line-height', letterSpacing: 'letter-spacing',
    whiteSpace: 'white-space', wordBreak: 'word-break',
    lines: '-webkit-line-clamp',
    minFontSize: 'min-font-size', maxFontSize: 'max-font-size',
    padding: 'padding', paddingLeft: 'padding-left', paddingRight: 'padding-right',
    paddingTop: 'padding-top', paddingBottom: 'padding-bottom',
    paddingStart: 'padding-inline-start', paddingEnd: 'padding-inline-end',
    margin: 'margin', marginLeft: 'margin-left', marginRight: 'margin-right',
    marginTop: 'margin-top', marginBottom: 'margin-bottom',
    marginStart: 'margin-inline-start', marginEnd: 'margin-inline-end',
    border: 'border',
    borderWidth: 'border-width', borderColor: 'border-color', borderStyle: 'border-style',
    borderTopWidth: 'border-top-width', borderTopColor: 'border-top-color', borderTopStyle: 'border-top-style',
    borderBottomWidth: 'border-bottom-width', borderBottomColor: 'border-bottom-color', borderBottomStyle: 'border-bottom-style',
    borderLeftWidth: 'border-left-width', borderLeftColor: 'border-left-color', borderLeftStyle: 'border-left-style',
    borderRightWidth: 'border-right-width', borderRightColor: 'border-right-color', borderRightStyle: 'border-right-style',
    borderTop: 'border-top', borderBottom: 'border-bottom',
    borderLeft: 'border-left', borderRight: 'border-right',
    borderRadius: 'border-radius',
    borderTopLeftRadius: 'border-top-left-radius', borderTopRightRadius: 'border-top-right-radius',
    borderBottomLeftRadius: 'border-bottom-left-radius', borderBottomRightRadius: 'border-bottom-right-radius',
    position: 'position', top: 'top', left: 'left', right: 'right', bottom: 'bottom',
    display: 'display', overflow: 'overflow', opacity: 'opacity',
    visibility: 'visibility', zIndex: 'z-index',
    flex: 'flex', flexGrow: 'flex-grow',
    flexShrink: 'flex-shrink', flexBasis: 'flex-basis',
    objectFit: 'object-fit', imageFill: 'image-fill',
    maskImage: '-webkit-mask-image', maskPosition: '-webkit-mask-position',
    maskSize: '-webkit-mask-size',
    filter: 'filter', backdropFilter: '-webkit-backdrop-filter',
    boxShadow: 'box-shadow',
    boxShadowH: '--bs-h', boxShadowV: '--bs-v',
    boxShadowBlur: '--bs-blur', boxShadowSpread: '--bs-spread', boxShadowColor: '--bs-color',
    transform: 'transform', transformOrigin: 'transform-origin',
    transitionProperty: 'transition-property', transitionDuration: 'transition-duration',
    transitionDelay: 'transition-delay', transitionTimingFunction: 'transition-timing-function',
    animationName: 'animation-name', animationDuration: 'animation-duration',
    animationDelay: 'animation-delay', animationTimingFunction: 'animation-timing-function',
    animationIterationCount: 'animation-iteration-count', animationFillMode: 'animation-fill-mode',
    animationPlayState: 'animation-play-state', animationDirection: 'animation-direction',
    gridTemplateColumns: 'grid-template-columns', gridTemplateRows: 'grid-template-rows',
    gridGap: 'grid-gap', gridColumnsGap: 'grid-column-gap', gridRowsGap: 'grid-row-gap',
    gridRowStart: 'grid-row-start', gridRowEnd: 'grid-row-end',
    gridColumnStart: 'grid-column-start', gridColumnEnd: 'grid-column-end',
    gridAutoFlow: 'grid-auto-flow',
    scrollbarColor: 'scrollbar-color', scrollbarWidth: 'scrollbar-width',
    overscrollEffect: 'overscroll-behavior',
    // progress 弧形进度条的专有样式。浏览器不认识这些属性名，直接挂在 style 上会被丢掉，
    // 所以映射成自定义属性；绘制时用 getComputedStyle 读回来，
    // 这样内联样式和 class 样式里的 start-angle / stroke-width 都能拿到。
    startAngle: '--ohos-start-angle', totalAngle: '--ohos-total-angle',
    centerX: '--ohos-center-x', centerY: '--ohos-center-y',
    radius: '--ohos-radius', strokeWidth: '--ohos-stroke-width',
  };

  const COLOR_PROPS = new Set([
    'color', 'backgroundColor', 'borderColor', 'borderTopColor', 'borderBottomColor',
    'borderLeftColor', 'borderRightColor', 'boxShadowColor', 'imageFill',
    'scrollbarColor', 'progressColor', 'indicatorColor', 'indicatorSelectedColor',
    'selectedColor', 'placeholderColor', 'caretColor', 'maskColor',
  ]);

  const UNITLESS_PROPS = new Set([
    'opacity', 'flex', 'flexGrow', 'flexShrink', 'zIndex',
    'animationIterationCount', 'lines', 'columns', 'columnSpan',
    'gridRowStart', 'gridRowEnd', 'gridColumnStart', 'gridColumnEnd',
    'displayIndex', 'flexWeight',
  ]);

  const STRING_PROPS = new Set([
    'animationName', 'animationDuration', 'animationDelay',
    'animationTimingFunction', 'animationFillMode', 'animationPlayState',
    'animationDirection', 'transitionProperty', 'transitionDuration',
    'transitionDelay', 'transitionTimingFunction', 'fontFamily',
    'transform', 'transformOrigin', 'backgroundImage',
    'filter', 'backdropFilter', 'maskImage',
  ]);

  const LENGTH_PROPS = new Set([
    'width', 'height', 'maxWidth', 'maxHeight', 'minWidth', 'minHeight',
    'top', 'right', 'bottom', 'left', 'fontSize', 'lineHeight', 'letterSpacing',
    'textIndent', 'padding', 'paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom',
    'paddingStart', 'paddingEnd', 'margin', 'marginLeft', 'marginRight', 'marginTop', 'marginBottom',
    'marginStart', 'marginEnd', 'borderWidth', 'borderTopWidth', 'borderBottomWidth',
    'borderLeftWidth', 'borderRightWidth', 'borderRadius', 'borderTopLeftRadius',
    'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius',
    'flexBasis', 'gridGap', 'gridColumnsGap', 'gridRowsGap',
    'centerX', 'centerY', 'radius', 'strokeWidth',
  ]);

  function formatColor(val) {
    if (typeof val === 'number') {
      let alpha = (val >>> 24) & 0xFF;
      const red = (val >>> 16) & 0xFF;
      const green = (val >>> 8) & 0xFF;
      const blue = val & 0xFF;
      if (alpha === 0) alpha = 0xFF;
      if (alpha === 0xFF) {
        return '#' + red.toString(16).padStart(2, '0') + green.toString(16).padStart(2, '0') + blue.toString(16).padStart(2, '0');
      }
      return '#' + red.toString(16).padStart(2, '0') + green.toString(16).padStart(2, '0') + blue.toString(16).padStart(2, '0') + alpha.toString(16).padStart(2, '0');
    }
    if (typeof val === 'string') {
      const match8 = val.match(/^#([0-9a-fA-F]{8})$/);
      if (match8) {
        const hex = match8[1];
        const aa = hex.substring(0, 2);
        const rr = hex.substring(2, 4);
        const gg = hex.substring(4, 6);
        const bb = hex.substring(6, 8);
        if (aa === 'ff') return '#' + rr + gg + bb;
        return '#' + rr + gg + bb + aa;
      }
      const match6 = val.match(/^#([0-9a-fA-F]{6})$/);
      if (match6) return val;
    }
    return val;
  }

  function formatStyleValue(key, val) {
    if (val === undefined || val === null) return '';
    if ((key === 'justifyContent' || key === 'justify-content') && val === 'space-between') return 'var(--simulator-space-between, space-between)';
    if (typeof val === 'boolean') return val ? 'true' : 'false';
    if (COLOR_PROPS.has(key)) return formatColor(val);
    if (STRING_PROPS.has(key)) return String(val);
    if (key === 'animationIterationCount' && val === -1) return 'infinite';
    if (typeof val === 'number' && !UNITLESS_PROPS.has(key)) return val + 'px';
    // Lite Wearable 的长度值默认按像素解释，保留百分比和已有单位。
    if (LENGTH_PROPS.has(key) && typeof val === 'string' && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(val.trim())) return val.trim() + 'px';
    return String(val);
  }

  function buildBoxShadow(val) {
    if (!val || !Array.isArray(val)) return '';
    return val.map(p => {
      if (!p) return '';
      if (typeof p === 'object' && p.type) {
        if (p.type === 'Color') return formatColor(p.value);
        return p.value;
      }
      return p;
    }).filter(Boolean).join(' ');
  }

  function applyDefaultBorderStyles(el, styles) {
    if (!styles) return;
    const has = key => Object.prototype.hasOwnProperty.call(styles, key);
    const hasExplicitStyle = has('borderStyle') || ['Top', 'Right', 'Bottom', 'Left'].some(side => has('border' + side + 'Style'));
    const hasNonZeroWidth = key => {
      if (!has(key)) return false;
      const value = styles[key];
      if (typeof value === 'number') return value > 0;
      return value !== null && value !== undefined && !/^0(?:px)?$/.test(String(value).trim());
    };
    if (hasNonZeroWidth('borderWidth') && !hasExplicitStyle) el.style.borderStyle = 'solid';
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
      if (hasNonZeroWidth('border' + side + 'Width') && !hasExplicitStyle && !has('border' + side + 'Style')) {
        el.style['border-' + side.toLowerCase() + '-style'] = 'solid';
      }
    }
  }

  // 自定义属性（--xxx）不能像普通 CSS 属性那样直接挂在 style 对象上，必须走 setProperty。
  // resolveCssUrls 由调用方传入，用于换算 background-image 等值里的 url(...)。
  function applyStyleValue(el, cssProp, value, resolveCssUrls) {
    if (cssProp === 'background-image') value = resolveCssUrls(String(value));
    if (cssProp.startsWith('--')) el.style.setProperty(cssProp, value);
    else el.style[cssProp] = value;
  }

  function applyStyles(el, styles, resolveCssUrls) {
    if (!styles) return;
    for (const [key, val] of Object.entries(styles)) {
      if (key === 'boxShadow') { el.style['box-shadow'] = buildBoxShadow(val); continue; }
      if (key === 'boxShadowH' || key === 'boxShadowV' || key === 'boxShadowBlur' || key === 'boxShadowSpread' || key === 'boxShadowColor') continue;
      applyStyleValue(el, STYLE_PROP_MAP[key] || key, formatStyleValue(key, val), resolveCssUrls);
    }
    applyDefaultBorderStyles(el, styles);
  }

  return { STYLE_PROP_MAP, formatColor, formatStyleValue, buildBoxShadow, applyDefaultBorderStyles, applyStyleValue, applyStyles };
})();
