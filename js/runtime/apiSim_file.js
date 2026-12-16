/**
 * API Sim: system.file
 * Application-facing API for file operations.
 * Delegates to DeviceFeatureVirtualFS with parameter formatting.
 */
const ApiSimFile = (() => {
  function readText(params) {
    DeviceFeatureVirtualFS.readText(params.uri, {
      position: params.position,
      length: params.length,
      success: params.success,
      fail: params.fail,
      complete: params.complete,
    });
  }

  function readArrayBuffer(params) {
    DeviceFeatureVirtualFS.readArrayBuffer(params.uri, {
      position: params.position,
      length: params.length,
      success: params.success,
      fail: params.fail,
      complete: params.complete,
    });
  }

  function writeText(params) {
    DeviceFeatureVirtualFS.writeText(params.uri, params.text, params.append, {
      success: params.success,
      fail: params.fail,
      complete: params.complete,
    });
  }

  // 官方文档 FileWriteArrayBufferOption：buffer 为 Uint8Array，position 默认 0，append=true 时 position 无效
  function writeArrayBuffer(params) {
    DeviceFeatureVirtualFS.writeArrayBuffer(params.uri, params.buffer, params.position, params.append, {
      success: params.success,
      fail: params.fail,
      complete: params.complete,
    });
  }

  function list(params) {
    DeviceFeatureVirtualFS.list(params.uri, {
      success: params.success,
      fail: params.fail,
      complete: params.complete,
    });
  }

  function mkdir(params) {
    DeviceFeatureVirtualFS.mkdir(params.uri, params.recursive, {
      success: params.success,
      fail: params.fail,
      complete: params.complete,
    });
  }

  function rmdir(params) {
    DeviceFeatureVirtualFS.rmdir(params.uri, params.recursive, {
      success: params.success,
      fail: params.fail,
      complete: params.complete,
    });
  }

  function delete_(params) {
    DeviceFeatureVirtualFS.deleteFile(params.uri, {
      success: params.success,
      fail: params.fail,
      complete: params.complete,
    });
  }

  function move(params) {
    DeviceFeatureVirtualFS.move(params.srcUri, params.dstUri, {
      success: params.success,
      fail: params.fail,
      complete: params.complete,
    });
  }

  function copy(params) {
    DeviceFeatureVirtualFS.copy(params.srcUri, params.dstUri, {
      success: params.success,
      fail: params.fail,
      complete: params.complete,
    });
  }

  function get(params) {
    DeviceFeatureVirtualFS.get(params.uri, params.recursive, {
      success: params.success,
      fail: params.fail,
      complete: params.complete,
    });
  }

  return { readText, readArrayBuffer, writeText, writeArrayBuffer, list, mkdir, rmdir, delete: delete_, move, copy, get };
})();
