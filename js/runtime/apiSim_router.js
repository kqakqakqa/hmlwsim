/**
 * API Sim: system.router
 * Application-facing API for page navigation.
 * Delegates to DeviceFeaturePageNav.
 */
const ApiSimRouter = (() => {
  // 已经有一次跳转写进来、还没真正跳走。写进来之后就锁住，到跳走那一刻才放开：
  // 同一页里后续再调 replace/push/back 一律丢弃（真机行为：第一次写的那个说了算）。
  let _locked = false;

  // 导航请求一律异步派发：调用方发完请求就继续走自己的流程，导航在下一个 tick 才开始。
  // 同步派发会让「调用 replace 的那一页」在导航过程中被塞进去，出现新页面先渲染、
  // 旧页面返回后又把自己画上去把它盖掉的情况（典型场景：页面在模块顶层就 replace）。
  function dispatch(pageInfo) {
    if (_locked) return;
    _locked = true;
    setTimeout(() => {
      // 先放开锁再交给 pageNav：这样被跳过去的那一页在自己的生命周期里还能继续发起跳转
      _locked = false;
      const cb = DeviceFeaturePageNav.getNavigateCallback();
      if (cb) cb(pageInfo);
    }, 0);
  }

  function push(params) {
    console.log('[router.push]', params.uri);
    dispatch({ uri: params.uri, params: params.params || {} });
  }

  function replace(params) {
    console.log('[router.replace]', params.uri);
    dispatch({ uri: params.uri, params: params.params || {} });
  }

  // 与 replace 效果相同，仅 API 名称不同
  // 兼容 @ohos.router 的 url 字段和 @system.router 的 uri 字段
  function replaceUrl(options) {
    const params = options || {};
    const uri = params.uri || params.url;
    console.log('[router.replaceUrl]', uri);
    dispatch({ uri, params: params.params || {} });
  }

  function back() {
    console.log('[router.back]');
    dispatch(null);
  }

  function clear() {
    console.log('[router.clear]');
  }

  function getLength() {
    return 1;
  }

  return { push, replace, replaceUrl, back, clear, getLength };
})();
