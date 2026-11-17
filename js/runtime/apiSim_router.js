/**
 * API Sim: system.router
 * Application-facing API for page navigation.
 * Delegates to DeviceFeaturePageNav.
 */
const ApiSimRouter = (() => {
  function push(params) {
    console.log('[router.push]', params.uri);
    const cb = DeviceFeaturePageNav.getNavigateCallback();
    if (cb) cb({ uri: params.uri, params: params.params || {} });
  }

  function replace(params) {
    console.log('[router.replace]', params.uri);
    const cb = DeviceFeaturePageNav.getNavigateCallback();
    if (cb) cb({ uri: params.uri, params: params.params || {} });
  }

  // 与 replace 效果相同，仅 API 名称不同
  // 兼容 @ohos.router 的 url 字段和 @system.router 的 uri 字段
  function replaceUrl(options) {
    const params = options || {};
    const uri = params.uri || params.url;
    console.log('[router.replaceUrl]', uri);
    const cb = DeviceFeaturePageNav.getNavigateCallback();
    if (cb) cb({ uri, params: params.params || {} });
  }

  function back() {
    console.log('[router.back]');
    const cb = DeviceFeaturePageNav.getNavigateCallback();
    if (cb) cb(null);
  }

  function clear() {
    console.log('[router.clear]');
  }

  function getLength() {
    return 1;
  }

  return { push, replace, replaceUrl, back, clear, getLength };
})();
