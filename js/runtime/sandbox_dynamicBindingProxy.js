/**
 * Dynamic Binding Proxy - 数据动态绑定的代理机制：依赖收集、订阅通知与对象/数组 Proxy 包装。
 * 每次 create() 返回一套独立状态（订阅表、清理函数、代理缓存），对应一个沙箱实例。
 */
const SandboxReactive = (() => {
  function create() {
    const reactive = {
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

    const itemKeys = new WeakMap();
    let itemKeySeq = 0;
    const proxyCache = new WeakMap();

    function proxyItem(item) {
      if (item === null || typeof item !== 'object') return item;
      if (proxyCache.has(item)) return proxyCache.get(item);
      if (item.__itemKey) return item;
      if (!itemKeys.has(item)) itemKeys.set(item, '_i' + (itemKeySeq++));
      const key = itemKeys.get(item);
      const proxy = new Proxy(item, {
        set(target, prop, value) { if (prop === '__rp' || prop === '__itemKey') { target[prop] = value; return true; } const old = target[prop]; target[prop] = value; if (old !== value) reactive.notify(key); return true; },
        get(target, prop) { if (prop === '__rp') return true; if (prop === '__itemKey') return key; reactive.record(key); return target[prop]; }
      });
      proxyCache.set(item, proxy);
      return proxy;
    }

    function wrapReactive(obj, notifyKey) {
      if (obj === null || typeof obj !== 'object') return obj;
      if (obj.__rp) return obj;
      if (obj.__rpProxy) return obj.__rpProxy;
      const proxy = new Proxy(obj, {
        get(target, prop) {
          if (prop === '__rp') return true;
          if (prop === '__rpProxy') return proxy;
          reactive.record(notifyKey);
          const val = target[prop];
          if (Array.isArray(target) && typeof prop === 'string' && /^\d+$/.test(prop) && val !== null && typeof val === 'object') return proxyItem(val);
          return val;
        },
        set(target, prop, value) {
          if (prop === '__rp' || prop === '__rpProxy') { Object.defineProperty(target, prop, { value, enumerable: false, configurable: true, writable: true }); return true; }
          target[prop] = value;
          reactive.notify(notifyKey);
          return true;
        }
      });
      Object.defineProperty(obj, '__rpProxy', { value: proxy, enumerable: false, configurable: true, writable: true });
      return proxy;
    }

    return { reactive, proxyItem, wrapReactive };
  }

  return { create };
})();
