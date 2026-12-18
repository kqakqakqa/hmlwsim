/**
 * Device Feature: Touch
 * Simulates touch/click event forwarding + swipe gesture detection.
 * No corresponding apiSim — pure input device feature, events dispatched via CustomEvent.
 */
const DeviceFeatureTouch = (() => {
  let _enabled = false;

  let _gesture = null;
  let _suppressClick = false;
  let _pendingClick = null;
  let _lastHitTarget = null;
  let _watchContent = null;

  const LONG_PRESS_DELAY = 500;
  // 真机上静止按下不会触发 touchstart，手指稍微移动（几个像素）就开始 touch 生命周期。
  const MOVE_THRESHOLD = 3;
  const SWIPE_THRESHOLD = 60;

  function screenRoot() {
    return _watchContent.shadowRoot || _watchContent;
  }

  function elementsAt(clientX, clientY) {
    const root = screenRoot();
    if (root && typeof root.elementsFromPoint === 'function') return root.elementsFromPoint(clientX, clientY);
    if (typeof document.elementsFromPoint === 'function') return document.elementsFromPoint(clientX, clientY);
    return [];
  }

  // 真机上没有绑定屏幕触摸事件的元素不参与命中：从最上层往下找到第一个有绑定的元素。
  function hitTargetAt(clientX, clientY, fallback) {
    const stack = elementsAt(clientX, clientY);
    for (const node of stack) {
      if (node && node.nodeType === 1 && node._simulatorTouchBound) return node;
    }
    return fallback;
  }

  // 点击、长按和 touch 均使用手表屏幕坐标，而不是浏览器窗口坐标。
  function coordinates(e, target) {
    const screen = _watchContent.getBoundingClientRect();
    const bounds = target.getBoundingClientRect();
    const device = DeviceFeatureDisplay.getDeviceInfo();
    const scaleX = device.windowWidth / screen.width;
    const scaleY = device.windowHeight / screen.height;
    return {
      globalX: (e.clientX - screen.left) * scaleX,
      globalY: (e.clientY - screen.top) * scaleY,
      localX: (e.clientX - bounds.left) * scaleX,
      localY: (e.clientY - bounds.top) * scaleY,
    };
  }

  function emit(type, gesture, extra = {}) {
    if (!gesture.target.isConnected) return;
    const event = new CustomEvent(type, { bubbles: true, cancelable: true });
    Object.assign(event, coordinates(gesture.last, gesture.target), extra);
    gesture.target.dispatchEvent(event);
  }

  function cancel() {
    const gesture = _gesture;
    if (!gesture) return;
    _gesture = null;
    _suppressClick = true;
    _pendingClick = null;
    clearTimeout(gesture.timer);
    restoreSwiperSnap(gesture);
    if (gesture.touchStarted) emit('touchcancel', gesture);
    if (gesture.longPressed && !gesture.longPressReleased) emit('longpressrelease', gesture);
  }

  function update(gesture, e) {
    gesture.last = { clientX: e.clientX, clientY: e.clientY };
    const point = coordinates(e, gesture.target);
    if (Math.hypot(point.globalX - gesture.start.globalX, point.globalY - gesture.start.globalY) > MOVE_THRESHOLD) {
      gesture.moved = true;
      clearTimeout(gesture.timer);
      // 仅确认拖动后补发 touchstart，静止点击和长按不启动 touch 生命周期。
      if (!gesture.touchStarted) {
        gesture.touchStarted = true;
        // 长按转为拖动时立即释放长按，松手时不再重复释放。
        if (gesture.longPressed) {
          gesture.longPressReleased = true;
          emit('longpressrelease', gesture);
        }
        emit('touchstart', gesture);
      }
    }
  }

  function isVerticalScroller(node) {
    return node.tagName === 'LIST'
      ? getComputedStyle(node).flexDirection.startsWith('column')
      : node.getAttribute('vertical') === 'true';
  }

  function isScrollableInDirection(node, direction) {
    if (node.tagName !== 'LIST' && node.tagName !== 'SWIPER') return false;
    return isVerticalScroller(node) === (direction === 'vertical');
  }

  function dragOwner(clientX, clientY, direction) {
    // 真机实测：拖动从最上层往下命中，先遇到能滚的 list/swiper 就由它滚动；
    // 先遇到绑定了屏幕触摸事件的元素，就只滚动它自身或其祖先里的滚动容器（例如 list-item 所属的 list、
    // 轮播页内元素所属的 swiper），祖先里没有就不滚动，不会落到下层同级的列表/轮播上。
    const stack = elementsAt(clientX, clientY);
    for (const node of stack) {
      if (!node || node.nodeType !== 1) continue;
      if (isScrollableInDirection(node, direction)) return node;
      if (!node._simulatorTouchBound) continue;
      let ancestor = node.parentElement;
      while (ancestor) {
        if (isScrollableInDirection(ancestor, direction)) return ancestor;
        ancestor = ancestor.parentElement;
      }
      return null;
    }
    return null;
  }

  function dragDirection(dx, dy) {
    return Math.abs(dx) >= Math.abs(dy) ? 'horizontal' : 'vertical';
  }

  function scrollDragOwner(gesture, point) {
    if (!gesture.dragResolved) {
      const dx = point.globalX - gesture.start.globalX;
      const dy = point.globalY - gesture.start.globalY;
      gesture.dragOwner = dragOwner(gesture.last.clientX, gesture.last.clientY, dragDirection(dx, dy));
      gesture.dragResolved = true;
      const owner = gesture.dragOwner;
      if (owner && owner.tagName === 'SWIPER') {
        gesture.snapValue = owner.style.getPropertyValue('scroll-snap-type');
        gesture.snapPriority = owner.style.getPropertyPriority('scroll-snap-type');
        // 拖动期间禁用吸附，否则每次修改滚动位置都会被浏览器拉回整页。
        owner.style.setProperty('scroll-snap-type', 'none', 'important');
      }
    }
    const owner = gesture.dragOwner;
    if (!owner || !owner.isConnected) return;
    const isVertical = isVerticalScroller(owner);
    if (isVertical) owner.scrollTop -= point.globalY - gesture.previousY;
    else owner.scrollLeft -= point.globalX - gesture.previousX;
    gesture.previousX = point.globalX;
    gesture.previousY = point.globalY;
  }

  function restoreSwiperSnap(gesture) {
    const owner = gesture.dragOwner;
    if (!owner || owner.tagName !== 'SWIPER') return;
    if (gesture.snapValue) owner.style.setProperty('scroll-snap-type', gesture.snapValue, gesture.snapPriority);
    else owner.style.removeProperty('scroll-snap-type');
  }

  function finishSwiperDrag(gesture) {
    const owner = gesture.dragOwner;
    if (owner && owner.tagName === 'SWIPER') DeviceFeatureDisplay.syncSwiperIndex(owner);
  }

  const TAN_15 = Math.tan(15 * Math.PI / 180);

  function init() {
    const watchContent = document.getElementById('watch-content');
    if (!watchContent) return;

    _watchContent = watchContent;
    const root = watchContent.shadowRoot || watchContent;
    watchContent.style.touchAction = 'none';

    root.addEventListener('wheel', (e) => {
      if (!e.shiftKey) return;
      const target = e.target && e.target.closest
        ? e.target.closest('list, swiper')
        : null;
      if (!target || target.tagName === 'SWIPER' && target.getAttribute('vertical') === 'true'
        || target.tagName === 'LIST' && isVerticalScroller(target)) return;
      target.scrollLeft += e.deltaY || e.deltaX;
      e.preventDefault();
      e.stopPropagation();
    }, { capture: true, passive: false });

    root.addEventListener('pointerdown', (e) => {
      if (!_enabled || _gesture || !e.isPrimary || e.button !== 0) return;
      _suppressClick = false;
      _pendingClick = null;
      const target = hitTargetAt(e.clientX, e.clientY, e.target);
      _lastHitTarget = target;
      const gesture = {
        target,
        pointerId: e.pointerId,
        start: coordinates(e, target),
        last: { clientX: e.clientX, clientY: e.clientY },
        moved: false,
        touchStarted: false,
        longPressed: false,
      };
      gesture.previousX = gesture.start.globalX;
      gesture.previousY = gesture.start.globalY;
      _gesture = gesture;
      gesture.timer = setTimeout(() => {
        if (_gesture !== gesture || !gesture.target.isConnected) return;
        gesture.longPressed = true;
        emit('longpress', gesture);
      }, LONG_PRESS_DELAY);
    }, { capture: true, passive: true });

    window.addEventListener('pointermove', (e) => {
      const gesture = _gesture;
      if (!gesture || e.pointerId !== gesture.pointerId) return;
      if (!gesture.target.isConnected) { cancel(); return; }
      update(gesture, e);
      if (gesture.touchStarted) {
        const point = coordinates(e, gesture.target);
        scrollDragOwner(gesture, point);
        emit('touchmove', gesture);
      }
    }, { capture: true, passive: true });

    window.addEventListener('pointerup', (e) => {
      const gesture = _gesture;
      if (!gesture || e.pointerId !== gesture.pointerId) return;
      update(gesture, e);
      if (gesture.touchStarted) scrollDragOwner(gesture, coordinates(e, gesture.target));
      _gesture = null;
      clearTimeout(gesture.timer);
      // 只有拖动会取消 click；真机上长按松手后 click 仍会触发。
      _suppressClick = gesture.moved;
      if (gesture.touchStarted) emit('touchend', gesture);
      _pendingClick = _suppressClick ? null : { target: gesture.target, at: Date.now() };

      const point = coordinates(e, gesture.target);
      const dx = point.globalX - gesture.start.globalX;
      const dy = point.globalY - gesture.start.globalY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      const dominant = Math.max(absDx, absDy);

      let isSwipe = false;
      if (dominant >= SWIPE_THRESHOLD) {
        if (absDx >= absDy) {
          isSwipe = absDy / absDx < TAN_15;
        } else {
          isSwipe = absDx / absDy < TAN_15;
        }
      }

      // 真机实测：轮播页内绑了 swipe 的元素先收到 swipe，随后轮播才切页并派发 change。
      if (isSwipe) {
        const direction = absDx >= absDy
          ? (dx > 0 ? 'right' : 'left')
          : (dy > 0 ? 'down' : 'up');
        emit('swipe', gesture, { direction, distance: dominant, dx, dy });
      }
      finishSwiperDrag(gesture);
      restoreSwiperSnap(gesture);
      if (gesture.longPressed && !gesture.longPressReleased) emit('longpressrelease', gesture);
    }, { capture: true, passive: true });

    window.addEventListener('pointercancel', (e) => {
      if (!_gesture || e.pointerId !== _gesture.pointerId) return;
      update(_gesture, e);
      cancel();
    }, { capture: true, passive: true });
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancel();
    });

    // 拖动后不能再误触发 click；click 的目标是穿透后的命中元素，而不是浏览器直接命中的元素。
    root.addEventListener('click', (e) => {
      if (!_enabled || (_suppressClick && e.detail > 0)) {
        _suppressClick = false;
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      if (e._simulatorSynthetic) {
        Object.assign(e, coordinates(e, e.target));
        return;
      }
      const pending = _pendingClick;
      _pendingClick = null;
      if (pending && Date.now() - pending.at < 1000 && pending.target.isConnected && pending.target !== e.target) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const click = new MouseEvent('click', {
          bubbles: true, cancelable: true, composed: true, view: window,
          detail: e.detail || 1, clientX: e.clientX, clientY: e.clientY,
          screenX: e.screenX, screenY: e.screenY, button: 0,
        });
        click._simulatorSynthetic = true;
        pending.target.dispatchEvent(click);
        return;
      }
      Object.assign(e, coordinates(e, e.target));
    }, true);
    root.addEventListener('dblclick', (e) => {
      if (!_enabled || _suppressClick) return;
      const target = _lastHitTarget && _lastHitTarget.isConnected ? _lastHitTarget : e.target;
      emit('doubleclick', {
        target,
        last: { clientX: e.clientX, clientY: e.clientY },
      });
    }, true);
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    root.addEventListener('dragstart', (e) => e.preventDefault());
    root.addEventListener('touchstart', (e) => {
      if (e.isTrusted) e.stopImmediatePropagation();
    }, true);
    root.addEventListener('touchmove', (e) => {
      if (e.isTrusted) e.stopImmediatePropagation();
    }, true);
    root.addEventListener('touchend', (e) => {
      if (e.isTrusted) e.stopImmediatePropagation();
    }, true);
    root.addEventListener('touchcancel', (e) => {
      if (e.isTrusted) e.stopImmediatePropagation();
    }, true);
  }

  function enable() { _enabled = true; }
  function disable() {
    _enabled = false;
    _suppressClick = true;
    _pendingClick = null;
    _lastHitTarget = null;
    if (_gesture) {
      clearTimeout(_gesture.timer);
      restoreSwiperSnap(_gesture);
    }
    _gesture = null;
  }

  return { init, enable, disable };
})();
