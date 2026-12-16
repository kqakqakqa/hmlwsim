/**
 * JS Sandbox - Factory pattern. Each create() returns a fresh instance.
 * Old instances are destroyed (timers cancelled, state cleared, DOM disconnected).
 */
function createSandbox() {
  let _imports = {};
  let _appExports = null;
  let _moduleCache = new Map();
  let _onAppTerminate = null;
  let _lastViewModel = null;
  let _lastError = null;
  let _imageSrcResolver = null;
  // ../ 开头的资源路径相对当前页面目录，initPage 时记下来，渲染 image 时带给解析器。
  let _currentPageDir = '';
  const _activeTimers = new Set();
  const _globalKeys = [];
  let _destroyed = false;

  const _reactive = {
    _currentDeps: null,
    _subscriptions: new Map(),
    _cleanupFns: [],

    track(fn) {
      this._currentDeps = new Set();
      let value;
      try { value = fn(); } catch (e) { console.error('[Reactive] track error:', e); }
      const deps = this._currentDeps;
      this._currentDeps = null;
      return { value, deps };
    },
    record(key) { if (this._currentDeps) this._currentDeps.add(key); },
    subscribe(deps, callback) {
      const keys = [];
      for (const key of deps) {
        if (!this._subscriptions.has(key)) this._subscriptions.set(key, new Set());
        this._subscriptions.get(key).add(callback);
        keys.push(key);
      }
      return () => { for (const key of keys) { const s = this._subscriptions.get(key); if (s) s.delete(callback); } };
    },
    notify(key) { const s = this._subscriptions.get(key); if (s) s.forEach(cb => cb()); },
    removeKey(key) { this._subscriptions.delete(key); },
    addCleanup(fn) { this._cleanupFns.push(fn); },
    cleanup() { this._cleanupFns.forEach(fn => fn()); this._cleanupFns.length = 0; this._subscriptions.clear(); }
  };

  function _cancelAllTimers() {
    for (const id of _activeTimers) {
      window.clearTimeout(id);
      window.clearInterval(id);
    }
    _activeTimers.clear();
  }

  function cleanupGlobals() {
    for (const key of _globalKeys) {
      try { delete window[key]; } catch (_) { }
    }
    _globalKeys.length = 0;
  }

  function cleanupReactive() { _reactive.cleanup(); }

  function destroy() {
    _destroyed = true;
    _cancelAllTimers();
    cleanupGlobals();
    cleanupReactive();
    _imports = {};
    _appExports = null;
    _moduleCache.clear();
    _onAppTerminate = null;
    _lastViewModel = null;
    _lastError = null;
    _imageSrcResolver = null;
    _currentPageDir = '';
  }

  function setOnAppTerminate(cb) { _onAppTerminate = cb; }
  function setImageSrcResolver(resolver) { _imageSrcResolver = resolver; }

  function _resolveImageSrc(src) {
    if (typeof src === 'string' && _imageSrcResolver) return _imageSrcResolver(src, _currentPageDir);
    return src;
  }

  // CSS 里的 url(...)（background-image）和 image 的 src 一样是应用资源路径，
  // 浏览器却按页面地址把它解析成 http://localhost/common/xxx.png（404）。
  // 所以样式表文本和内联样式里的 url(...) 都要经同一套资源解析换成可显示的 blob/data URL。
  function _resolveCssUrls(css) {
    if (typeof css !== 'string' || css.indexOf('url(') < 0) return css;
    const cache = new Map();
    return css.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/g, (match, quote, target) => {
      const raw = target.trim();
      if (!raw) return match;
      if (!cache.has(raw)) cache.set(raw, _resolveImageSrc(raw));
      const resolved = cache.get(raw);
      return resolved && resolved !== raw ? `url("${resolved}")` : match;
    });
  }

  // componentView*.js 是可选增强（progress / qrcode / chart 用 canvas 自绘）。
  // 万一它没加载上（比如浏览器用了旧的 index.html 缓存），不能让整页渲染直接抛错 ——
  // 那样连 $refs 都会丢，应用侧读 $refs.xxx 会接着炸。缺了就退化成普通元素。
  let _componentViewWarned = false;

  function _componentView(tag) {
    if (typeof ComponentView === 'undefined') {
      if (!_componentViewWarned) {
        _componentViewWarned = true;
        console.warn('[Sandbox] ComponentView 未加载，progress / qrcode / chart 会退化成普通元素；请强制刷新页面（Ctrl+Shift+R）。');
      }
      return null;
    }
    return ComponentView.has(tag) ? ComponentView : null;
  }

  function _updateAttr(el, tag, key, val) {
    // progress / qrcode / chart 的属性（percent、value、datasets ...）只是绘制参数，
    // 交给对应控件记录并重绘；其余属性（ref、show 等）照常走下面。
    const componentView = _componentView(tag);
    if (componentView && componentView.setAttr(el, key, val)) return;
    if (key === 'ref') {
      el.setAttribute('data-ref', String(val));
    } else if (key === 'show') {
      el.style.display = val ? '' : 'none';
    } else if (tag === 'text' && key === 'value') {
      el.textContent = String(val);
    } else if (tag === 'marquee' && key === 'value') {
      if (el._marqueeContent) el._marqueeContent.textContent = String(val);
      else el.textContent = String(val);
      _updateMarquee(el);
    } else if (tag === 'image' && key === 'src') {
      el.setAttribute('src', _resolveImageSrc(String(val)));
    } else if (tag === 'swiper' && key === 'index') {
      el.setAttribute('index', String(val));
      DeviceFeatureDisplay.setSwiperIndex(el, val);
    } else if (tag === 'input') {
      if (key === 'type') el.setAttribute('type', String(val));
      else if (key === 'checked') el.checked = !!val;
      else el.setAttribute(key, String(val));
    } else {
      el.setAttribute(key, String(val));
    }
  }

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
  function applyStyleValue(el, cssProp, value) {
    if (cssProp === 'background-image') value = _resolveCssUrls(String(value));
    if (cssProp.startsWith('--')) el.style.setProperty(cssProp, value);
    else el.style[cssProp] = value;
  }

  function applyStyles(el, styles) {
    if (!styles) return;
    for (const [key, val] of Object.entries(styles)) {
      if (key === 'boxShadow') { el.style['box-shadow'] = buildBoxShadow(val); continue; }
      if (key === 'boxShadowH' || key === 'boxShadowV' || key === 'boxShadowBlur' || key === 'boxShadowSpread' || key === 'boxShadowColor') continue;
      applyStyleValue(el, STYLE_PROP_MAP[key] || key, formatStyleValue(key, val));
    }
    applyDefaultBorderStyles(el, styles);
  }

  function _updateMarquee(el) {
    const content = el._marqueeContent;
    if (!content) return;
    requestAnimationFrame(() => {
      const distance = Math.max(0, content.scrollWidth - el.clientWidth);
      el.style.setProperty('--marquee-translation', -distance + 'px');
      content.style.animationPlayState = distance > 0 ? 'running' : 'paused';
    });
  }

  function _c(tag, props, children) {
    props = props || {};
    children = children || [];
    // progress 在真机上不是 HTML 元素，用原生 <progress> 渲染只能得到一条浏览器样式的横条，
    // 弧形样式和 color / stroke-width 全都无效，所以统一换成 div 自己画。
    const htmlTag = tag === 'image' ? 'img' : (tag === 'marquee' || tag === 'progress' ? 'div' : tag);
    const el = document.createElement(htmlTag);
    if (tag === 'image') el.setAttribute('draggable', 'false');
    if (tag === 'marquee') {
      el.setAttribute('data-simulator-marquee', 'true');
      const content = document.createElement('span');
      content.className = 'marquee-content';
      el._marqueeContent = content;
      el.appendChild(content);
    }
    // 必须在下面的 attrs 循环之前挂上，属性才有地方存。
    const componentView = _componentView(tag);
    if (componentView) componentView.attach(el, tag);

    if (props.staticStyle) applyStyles(el, props.staticStyle);
    const resolvedStyles = Object.assign({}, props.staticStyle || {});

    if (props.dynamicStyle) {
      for (const [key, fn] of Object.entries(props.dynamicStyle)) {
        if (typeof fn === 'function') {
          const { value: val, deps } = _reactive.track(fn);
          const cssProp = STYLE_PROP_MAP[key] || key;
          if (val !== undefined && val !== null) {
            applyStyleValue(el, cssProp, formatStyleValue(key, val));
            resolvedStyles[key] = val;
          }
          else requestAnimationFrame(() => { try { const v = fn(); if (v !== undefined && v !== null) { applyStyleValue(el, cssProp, formatStyleValue(key, v)); resolvedStyles[key] = v; applyDefaultBorderStyles(el, resolvedStyles); } } catch (_) { } });
          if (deps.size > 0) {
            _reactive.addCleanup(_reactive.subscribe(deps, () => { try { const v = fn(); if (v !== undefined && v !== null) { applyStyleValue(el, cssProp, formatStyleValue(key, v)); resolvedStyles[key] = v; applyDefaultBorderStyles(el, resolvedStyles); } } catch (e) { } }));
          }
        } else {
          applyStyleValue(el, STYLE_PROP_MAP[key] || key, formatStyleValue(key, fn));
          resolvedStyles[key] = fn;
        }
      }
    }
    applyDefaultBorderStyles(el, resolvedStyles);

    if (props.staticClass && Array.isArray(props.staticClass)) props.staticClass.forEach(cls => el.classList.add(cls));
    else if (typeof props.staticClass === 'string' && props.staticClass) props.staticClass.split(/\s+/).filter(Boolean).forEach(cls => el.classList.add(cls));

    if (props.dynamicClass) {
      const fn = props.dynamicClass;
      if (typeof fn === 'function') {
        const { value: clsResult, deps } = _reactive.track(fn);
        if (typeof clsResult === 'string' && clsResult) clsResult.split(/\s+/).filter(Boolean).forEach(cls => el.classList.add(cls));
        else if (typeof clsResult === 'object' && clsResult !== null) for (const [cls, flag] of Object.entries(clsResult)) { if (flag) el.classList.add(cls); }
        if (deps.size > 0) {
          _reactive.addCleanup(_reactive.subscribe(deps, () => {
            el.className = '';
            if (props.staticClass) { if (Array.isArray(props.staticClass)) props.staticClass.forEach(cls => el.classList.add(cls)); else props.staticClass.split(/\s+/).filter(Boolean).forEach(cls => el.classList.add(cls)); }
            const r = fn();
            if (typeof r === 'string' && r) r.split(/\s+/).filter(Boolean).forEach(cls => el.classList.add(cls));
            else if (typeof r === 'object' && r !== null) for (const [c, f] of Object.entries(r)) { if (f) el.classList.add(c); }
          }));
        }
      }
    }

    if (props.attrs) {
      for (const [key, val] of Object.entries(props.attrs)) {
        if (typeof val === 'function') {
          const { value: resolved, deps } = _reactive.track(val);
          _updateAttr(el, tag, key, resolved);
          if (deps.size > 0 && key !== 'ref') _reactive.addCleanup(_reactive.subscribe(deps, () => _updateAttr(el, tag, key, val())));
        } else {
          _updateAttr(el, tag, key, val);
        }
      }
    }

    function bindEvent(obj, eventKey, phase) {
      if (!obj) return;
      for (const [event, handler] of Object.entries(obj)) {
        if (typeof handler === 'function') {
          // 真机中子元素声明拖动处理后便消费手势，不需要应用调用 stopPropagation。
          if (event === 'swipe' || event === 'touchstart' || event === 'touchmove') {
            if (!el._simulatorDragEvents) el._simulatorDragEvents = new Set();
            el._simulatorDragEvents.add(event);
          }
          el.addEventListener(event, (e) => {
            // 真机上 swipe 由最近的处理组件消费，不再触发祖先的滑动返回。
            if (phase === 'stop' || phase === 'captureStop' || (event === 'swipe' && phase !== 'capture')) e.stopPropagation();
            handler.call(_lastViewModel ? _lastViewModel._data : {}, e);
          }, phase === 'capture' || phase === 'captureStop');
        }
      }
    }
    bindEvent(props.onBubbleEvents, null, null);
    bindEvent(props.on, null, null);
    bindEvent(props.catchBubbleEvents, null, 'stop');
    bindEvent(props.onCaptureEvents, null, 'capture');
    bindEvent(props.catchCaptureEvents, null, 'captureStop');

    const childContainer = tag === 'marquee' ? el._marqueeContent : el;
    if (Array.isArray(children)) {
      let lastSibling = null;
      children.forEach(child => {
        if (child === null || child === undefined) return;
        // 用上一组的占位注释当兄弟指针，保证各组占位按声明顺序排列，组内容才能在更新后落回原位。
        if (child && child._l) { child.mount(childContainer, lastSibling); if (child.state.anchorNode) lastSibling = child.state.anchorNode; }
        else if (typeof child === 'string' || typeof child === 'number') { const t = document.createTextNode(String(child)); childContainer.appendChild(t); lastSibling = t; }
        else if (child instanceof Node) { childContainer.appendChild(child); lastSibling = child; }
      });
    }
    if (tag === 'marquee') _updateMarquee(el);
    return el;
  }

  function _i(condition, renderFn) {
    const getCondition = typeof condition === 'function' ? condition : () => condition;
    const { value: initialVal, deps } = _reactive.track(getCondition);
    const state = { nodes: [], parent: null, anchorNode: null };

    function clearNodes() { for (const n of state.nodes) { if (n.parentNode) n.parentNode.removeChild(n); } state.nodes.length = 0; }
    function insertNodes() {
      if (!state.parent || !state.anchorNode || state.nodes.length === 0) return;
      const frag = document.createDocumentFragment();
      state.nodes.forEach(n => frag.appendChild(n));
      state.parent.insertBefore(frag, state.anchorNode);
    }
    function renderContent() {
      const oldNodes = state.nodes;
      state.nodes = [];
      try { const node = renderFn(); if (node !== null && node !== undefined) { if (node instanceof Node) state.nodes.push(node); else if (typeof node === 'string' || typeof node === 'number') state.nodes.push(document.createTextNode(String(node))); } } catch (e) { console.error('[Sandbox] _i render error:', e); }
      insertNodes();
      for (const n of oldNodes) { if (n.parentNode) n.parentNode.removeChild(n); }
    }
    function mount(parent, ref) {
      state.parent = parent;
      // 注释节点长期占住这一组的位置。条件反复切换时内容每次都是全新节点，
      // 拿旧节点或兄弟节点定位都会失效，只有这个不动的占位能保证还插回原处。
      state.anchorNode = document.createComment('');
      if (ref && ref.parentNode === parent) parent.insertBefore(state.anchorNode, ref.nextSibling);
      else parent.insertBefore(state.anchorNode, parent.firstChild);
      insertNodes();
    }

    if (initialVal) renderContent();
    if (deps.size > 0) {
      let wasVisible = !!initialVal;
      _reactive.addCleanup(_reactive.subscribe(deps, () => { const v = !!getCondition(); if (v === wasVisible) return; wasVisible = v; if (v) renderContent(); else clearNodes(); }));
    }
    return { _l: true, state, mount };
  }

  const _itemKeys = new WeakMap();
  let _itemKeySeq = 0;
  const _proxyCache = new WeakMap();

  function _proxyItem(item) {
    if (item === null || typeof item !== 'object') return item;
    if (_proxyCache.has(item)) return _proxyCache.get(item);
    if (item.__itemKey) return item;
    if (!_itemKeys.has(item)) _itemKeys.set(item, '_i' + (_itemKeySeq++));
    const key = _itemKeys.get(item);
    const proxy = new Proxy(item, {
      set(target, prop, value) { if (prop === '__rp' || prop === '__itemKey') { target[prop] = value; return true; } const old = target[prop]; target[prop] = value; if (old !== value) _reactive.notify(key); return true; },
      get(target, prop) { if (prop === '__rp') return true; if (prop === '__itemKey') return key; _reactive.record(key); return target[prop]; }
    });
    _proxyCache.set(item, proxy);
    return proxy;
  }

  function _l(array, renderFn) {
    const getArray = typeof array === 'function' ? array : () => array;
    const { value: arr, deps } = _reactive.track(getArray);
    const state = { nodes: [], parent: null, anchorNode: null, itemKeys: new Set() };

    function insertNodes() {
      if (!state.parent || !state.anchorNode || state.nodes.length === 0) return;
      const frag = document.createDocumentFragment();
      state.nodes.forEach(n => frag.appendChild(n));
      state.parent.insertBefore(frag, state.anchorNode);
    }
    function mount(parent, ref) {
      state.parent = parent;
      // 注释节点长期占住这一组列表的位置。列表每次更新都是整组重建，
      // 旧节点和旧兄弟节点都会消失，只有这个不动的占位能保证新节点插回原处。
      state.anchorNode = document.createComment('');
      if (ref && ref.parentNode === parent) parent.insertBefore(state.anchorNode, ref.nextSibling);
      else parent.insertBefore(state.anchorNode, parent.firstChild);
      insertNodes();
    }
    function renderItems(items) {
      for (const k of state.itemKeys) _reactive.removeKey(k);
      state.itemKeys.clear();
      const oldNodes = state.nodes;
      state.nodes = [];
      if (items && Array.isArray(items)) {
        items.forEach((item, idx) => {
          try {
            const reactiveItem = (item !== null && typeof item === 'object') ? _proxyItem(item) : item;
            if (typeof reactiveItem === 'object' && reactiveItem !== null && reactiveItem.__itemKey) state.itemKeys.add(reactiveItem.__itemKey);
            const node = renderFn(reactiveItem, idx);
            if (node !== null && node !== undefined) {
              if (node instanceof Node) state.nodes.push(node);
              else if (typeof node === 'string' || typeof node === 'number') state.nodes.push(document.createTextNode(String(node)));
            }
          } catch (e) { console.error('[Sandbox] _l item render error:', e); }
        });
      }
      insertNodes();
      for (const n of oldNodes) { if (n.parentNode) n.parentNode.removeChild(n); }
    }
    renderItems(arr);
    if (deps.size > 0) _reactive.addCleanup(_reactive.subscribe(deps, () => renderItems(getArray())));
    return { _l: true, state, mount };
  }

  function _wrapReactive(obj, notifyKey) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj.__rp) return obj;
    if (obj.__rpProxy) return obj.__rpProxy;
    const proxy = new Proxy(obj, {
      get(target, prop) {
        if (prop === '__rp') return true;
        if (prop === '__rpProxy') return proxy;
        _reactive.record(notifyKey);
        const val = target[prop];
        if (Array.isArray(target) && typeof prop === 'string' && /^\d+$/.test(prop) && val !== null && typeof val === 'object') return _proxyItem(val);
        return val;
      },
      set(target, prop, value) {
        if (prop === '__rp' || prop === '__rpProxy') { Object.defineProperty(target, prop, { value, enumerable: false, configurable: true, writable: true }); return true; }
        target[prop] = value;
        _reactive.notify(notifyKey);
        return true;
      }
    });
    Object.defineProperty(obj, '__rpProxy', { value: proxy, enumerable: false, configurable: true, writable: true });
    return proxy;
  }

  function ViewModel(definition) {
    definition = definition || {};
    const data = definition.data || {};
    const renderFn = definition.render || null;
    const styleSheet = definition.styleSheet || null;

    function vm() { return vm; }
    vm._data = data;
    vm._renderFn = renderFn;
    vm._styleSheet = styleSheet;
    vm._onUpdate = null;
    vm.data = new Proxy(data, {
      get: (target, prop) => { _reactive.record(prop); const val = target[prop]; if (val !== null && typeof val === 'object' && !val.__rp) return _wrapReactive(val, prop); return val; },
      set: (target, prop, value) => { const old = target[prop]; if (value !== null && typeof value === 'object' && !value.__rp) value = _wrapReactive(value, prop); target[prop] = value; if (old !== value || Array.isArray(value)) _reactive.notify(prop); return true; }
    });
    data.data = vm.data;

    for (const [key, val] of Object.entries(definition)) {
      if (key !== 'data' && key !== 'render' && key !== 'styleSheet') {
        if (typeof val === 'function') { vm[key] = val.bind(vm.data); vm.data[key] = val.bind(vm.data); }
        else vm[key] = val;
      }
    }

    vm.render = function () {
      if (!vm._renderFn) return document.createElement('div');
      _lastViewModel = vm;
      try {
        const result = vm._renderFn.call(vm.data);
        if (result && result._l) { const frag = document.createDocumentFragment(); result.state.nodes.forEach(n => frag.appendChild(n)); return frag; }
        return result;
      } catch (e) { console.error('[ViewModel] render error:', e); return document.createElement('div'); }
    };

    vm.getStyleSheet = function () {
      if (!styleSheet) return '';
      let css = '';
      const classSelectors = styleSheet.classSelectors || {};
      for (const [cls, styles] of Object.entries(classSelectors)) {
        css += `.${cls} { `;
        for (const [prop, val] of Object.entries(styles)) {
          if (prop === 'boxShadow') { css += `box-shadow: ${buildBoxShadow(val)}; `; continue; }
          if (prop === 'boxShadowH' || prop === 'boxShadowV' || prop === 'boxShadowBlur' || prop === 'boxShadowSpread' || prop === 'boxShadowColor') continue;
          css += `${STYLE_PROP_MAP[prop] || prop}: ${formatStyleValue(prop, val)}; `;
        }
        const hasExplicitStyle = Object.prototype.hasOwnProperty.call(styles, 'borderStyle') || ['Top', 'Right', 'Bottom', 'Left'].some(side => Object.prototype.hasOwnProperty.call(styles, 'border' + side + 'Style'));
        const hasNonZeroWidth = key => {
          if (!Object.prototype.hasOwnProperty.call(styles, key)) return false;
          const value = styles[key];
          if (typeof value === 'number') return value > 0;
          return value !== null && value !== undefined && !/^0(?:px)?$/.test(String(value).trim());
        };
        if (hasNonZeroWidth('borderWidth') && !hasExplicitStyle) css += 'border-style: solid; ';
        for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
          if (hasNonZeroWidth('border' + side + 'Width') && !hasExplicitStyle && !Object.prototype.hasOwnProperty.call(styles, 'border' + side + 'Style')) css += `border-${side.toLowerCase()}-style: solid; `;
        }
        css += '}\n';
      }
      const idSelectors = styleSheet.idSelectors || {};
      for (const [id, styles] of Object.entries(idSelectors)) {
        css += `#${id} { `;
        for (const [prop, val] of Object.entries(styles)) {
          if (prop === 'boxShadow') { css += `box-shadow: ${buildBoxShadow(val)}; `; continue; }
          if (prop === 'boxShadowH' || prop === 'boxShadowV' || prop === 'boxShadowBlur' || prop === 'boxShadowSpread' || prop === 'boxShadowColor') continue;
          css += `${STYLE_PROP_MAP[prop] || prop}: ${formatStyleValue(prop, val)}; `;
        }
        const hasExplicitStyle = Object.prototype.hasOwnProperty.call(styles, 'borderStyle') || ['Top', 'Right', 'Bottom', 'Left'].some(side => Object.prototype.hasOwnProperty.call(styles, 'border' + side + 'Style'));
        const hasNonZeroWidth = key => {
          if (!Object.prototype.hasOwnProperty.call(styles, key)) return false;
          const value = styles[key];
          if (typeof value === 'number') return value > 0;
          return value !== null && value !== undefined && !/^0(?:px)?$/.test(String(value).trim());
        };
        if (hasNonZeroWidth('borderWidth') && !hasExplicitStyle) css += 'border-style: solid; ';
        for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
          if (hasNonZeroWidth('border' + side + 'Width') && !hasExplicitStyle && !Object.prototype.hasOwnProperty.call(styles, 'border' + side + 'Style')) css += `border-${side.toLowerCase()}-style: solid; `;
        }
        css += '}\n';
      }
      const keyframes = styleSheet['@keyframes'] || {};
      for (const [name, steps] of Object.entries(keyframes)) {
        css += `@keyframes ${name} { `;
        if (Array.isArray(steps)) {
          steps.forEach(step => {
            const time = step.time !== undefined ? step.time + '%' : '0%';
            css += `${time} { `;
            for (const [prop, val] of Object.entries(step)) {
              if (prop === 'time') continue;
              if (prop === 'boxShadow') { css += `box-shadow: ${buildBoxShadow(val)}; `; continue; }
              css += `${STYLE_PROP_MAP[prop] || prop}: ${formatStyleValue(prop, val)}; `;
            }
            css += '} ';
          });
        }
        css += '}\n';
      }
      return _resolveCssUrls(css);
    };

    _lastViewModel = vm;
    return vm;
  }

  function _trackSetTimeout(fn, ms) {
    const id = window.setTimeout(() => { _activeTimers.delete(id); if (_destroyed) return; fn(); }, ms);
    _activeTimers.add(id);
    return id;
  }
  function _trackSetInterval(fn, ms) {
    const id = window.setInterval(() => { if (_destroyed) return; fn(); }, ms);
    _activeTimers.add(id);
    return id;
  }
  function _trackClearTimeout(id) { window.clearTimeout(id); _activeTimers.delete(id); }
  function _trackClearInterval(id) { window.clearInterval(id); _activeTimers.delete(id); }

  function createContext(appData) {
    return {
      console: {
        log: (...args) => console.log('[App]', ...args),
        info: (...args) => console.log('[App:info]', ...args),
        warn: (...args) => console.warn('[App:warn]', ...args),
        error: (...args) => console.error('[App:error]', ...args),
      },
      requireNative: (moduleName) => {
        if (moduleName === 'system.configuration') return {};
        return ApiRegistry.resolve(moduleName);
      },
      FeatureAbility: ApiSimWearengine,
      _c: _c, _i: _i, _l: _l,
      ViewModel: ViewModel,
      setTimeout: _trackSetTimeout, setInterval: _trackSetInterval,
      clearTimeout: _trackClearTimeout, clearInterval: _trackClearInterval,
      Promise: window.Promise,
      Math: window.Math, Date: window.Date, JSON: window.JSON,
      parseInt: window.parseInt, parseFloat: window.parseFloat, isNaN: window.isNaN,
      encodeURI: window.encodeURI, encodeURIComponent: window.encodeURIComponent,
      decodeURI: window.decodeURI, decodeURIComponent: window.decodeURIComponent,
      String: window.String, Number: window.Number, Boolean: window.Boolean,
      Array: window.Array, Object: window.Object, RegExp: window.RegExp,
      Error: window.Error,
    };
  }

  function resolveImportPath(fromPath, importPath) {
    if (importPath.startsWith('@system.') || importPath.startsWith('system.')) return importPath;
    const fromParts = fromPath.split('/');
    fromParts.pop();
    for (const part of importPath.replace(/\.js$/, '').split('/')) {
      if (part === '..') fromParts.pop();
      else if (part !== '.') fromParts.push(part);
    }
    return fromParts.join('/');
  }

  function setGlobal(key, value) { window[key] = value; _globalKeys.push(key); }

  function setupGlobals(appData) {
    const ctx = createContext(appData);
    setGlobal('requireNative', ctx.requireNative);
    setGlobal('FeatureAbility', ApiSimWearengine);
    setGlobal('_c', ctx._c);
    setGlobal('_i', ctx._i);
    setGlobal('_l', ctx._l);
    setGlobal('ViewModel', ctx.ViewModel);
  }

  function arrayBufferToText(ab) { return new TextDecoder().decode(ab); }

  function executeModule(code, moduleKey, appData) {
    if (_moduleCache.has(moduleKey)) return _moduleCache.get(moduleKey);
    if (!code && appData.hapFiles) {
      for (const p of [moduleKey, 'assets/js/default/' + moduleKey, 'assets/js/' + moduleKey]) {
        const raw = appData.hapFiles[p];
        if (raw) { code = raw instanceof ArrayBuffer ? arrayBufferToText(raw) : raw; break; }
      }
    }
    if (!code) { console.error(`[Sandbox] Module not found: ${moduleKey}`); const f = {}; _moduleCache.set(moduleKey, f); return f; }

    let processedCode = code.replace(/\/\/# sourceMappingURL=.*$/gm, '');
    const isCompiledBundle = processedCode.trimStart().startsWith('(function(');

    if (!isCompiledBundle) {
      processedCode = processedCode.replace(
        /import\s+(\w+)\s+from\s+['"]([^'"]+)['"];/g,
        (_, v, p) => {
          if (p.startsWith('@system.') || p.startsWith('system.')) { const mod = p.startsWith('@') ? p.slice(1) : p; return `var ${v} = requireNative('${mod}');`; }
          return `var ${v} = __require('${p}');`;
        }
      );
      processedCode = processedCode.replace(/export\s+default\s+/, 'window.__esm_result = ');
    }

    try {
      setupGlobals(appData);
      if (!isCompiledBundle) setGlobal('__require', (importPath) => executeModule(null, resolveImportPath(moduleKey, importPath), appData));
      const result = new Function('return ' + processedCode)();
      const finalResult = result !== undefined ? result : window.__esm_result;
      delete window.__esm_result;
      _moduleCache.set(moduleKey, finalResult);
      return finalResult;
    } catch (e) {
      _lastError = e;
      console.error(`[Sandbox] Error in module ${moduleKey}:`, e);
      const fallback = {};
      _moduleCache.set(moduleKey, fallback);
      return fallback;
    }
  }

  function initApp(appJsCode, appData) {
    _moduleCache.clear();
    DeviceFeatureAppLifecycle.setAppData(appData);
    DeviceFeaturePageNav.setAppData(appData);
    _imports = {
      app: ApiSimApp, battery: ApiSimBattery, brightness: ApiSimBrightness,
      device: ApiSimDevice, file: ApiSimFile, storage: ApiSimStorage,
      vibrator: ApiSimVibrator, wearengine: ApiSimWearengine,
    };
    const result = executeModule(appJsCode, 'app', appData);
    _appExports = result;
    if (result) {
      const appObj = result.data || result;
      if (typeof appObj.setImports === 'function') appObj.setImports(_imports);
      setGlobal('$app', appObj);
      const _origGetImports = window.$app.getImports ? window.$app.getImports.bind(window.$app) : null;
      window.$app.getImports = function () {
        const base = _origGetImports ? _origGetImports() : {};
        base.app = _imports.app;
        return base;
      };
    }
    return result;
  }

  function initPage(pageCode, pagePath, appData) {
    _moduleCache.delete(pagePath);
    // pagePath 形如 pages/index/index，../ 开头的资源路径以它的目录为基准。
    _currentPageDir = pagePath.replace(/[^/]*$/, '');
    return executeModule(pageCode, pagePath, appData);
  }

  function setViewModelUpdateCallback(cb) { if (_lastViewModel) _lastViewModel._onUpdate = cb; }

  return {
    initApp, initPage, setOnAppTerminate, setImageSrcResolver,
    setViewModelUpdateCallback, cleanupReactive, destroy,
    getImports: () => _imports,
    getAppExports: () => _appExports,
    getLastViewModel: () => _lastViewModel,
    getLastError: () => _lastError,
    resolveCssUrls: _resolveCssUrls,
  };
}

var Sandbox = createSandbox();
