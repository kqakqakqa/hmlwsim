/**
 * DOM Renderer - 虚拟 DOM 渲染：_c 建节点、_i 条件渲染、_l 列表渲染、属性更新与事件绑定。
 * 做成工厂：每次 create() 绑定一个沙箱实例的响应式系统、图片/CSS 地址解析器和最近的 ViewModel。
 */
const SandboxRenderer = (() => {
  // 真机上绑定了这些屏幕触摸事件的元素才参与命中，没绑定的元素对触摸穿透。
  const TOUCH_EVENT_NAMES = new Set([
    'click', 'doubleclick', 'longpress', 'longpressrelease',
    'touchstart', 'touchmove', 'touchend', 'touchcancel', 'swipe',
  ]);

  function create({ reactive, proxyItem, resolveImageSrc, resolveCssUrls, getLastViewModel }) {
    const _reactive = reactive;
    const _proxyItem = proxyItem;
    const _resolveImageSrc = resolveImageSrc;
    const { STYLE_PROP_MAP, formatStyleValue, applyDefaultBorderStyles } = SandboxStyle;

    // 样式应用需要带上本沙箱实例的 CSS url 解析器（background-image 里的 url(...) 要换算成可显示地址）。
    function applyStyleValue(el, cssProp, value) { SandboxStyle.applyStyleValue(el, cssProp, value, resolveCssUrls); }
    function applyStyles(el, styles) { SandboxStyle.applyStyles(el, styles, resolveCssUrls); }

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
      // 没有属性的元素编译产物会省掉 props，写成 _c(tag, children)，第二个参数直接就是子节点数组。
      if (Array.isArray(props) && children === undefined) { children = props; props = {}; }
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
            // 真机上只有绑定了屏幕触摸事件的元素才参与命中；key 属于表冠输入，不影响触摸穿透。
            if (TOUCH_EVENT_NAMES.has(event)) el._simulatorTouchBound = true;
            el.addEventListener(event, (e) => {
              // 真机上 swipe 由最近的处理组件消费，不再触发祖先的滑动返回。
              if (phase === 'stop' || phase === 'captureStop' || (event === 'swipe' && phase !== 'capture')) e.stopPropagation();
              const viewModel = getLastViewModel();
              handler.call(viewModel ? viewModel._data : {}, e);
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

    return { c: _c, i: _i, l: _l };
  }

  return { create };
})();
