/**
 * Device Feature: Virtual Filesystem
 * Simulates real device file system structure:
 * - internal://app/ → /user/ace/data/[bundleName]/
 * - /user/ace/run/[bundleName]/ → extracted HAP files
 * Supports .. path traversal
 */
const DeviceFeatureVirtualFS = (() => {
  const store = new Map();
  // 显式创建过的目录（空目录也要能存在、能被 get/delete/rmdir 看到）；
  // 有文件或子目录在下面的路径同样视为存在的目录，见 dirExists()。
  const dirs = new Set();
  const LS_PREFIX = 'hmlwsim_fs_';
  const LS_BINARY_PREFIX = 'hmlwsim_binary_';
  const LS_DIR_PREFIX = 'hmlwsim_dir_';
  let _bundleName = '';
  // 模块目录：应用代码与资源放在 assets/js/<模块目录>/ 下，由包内 config.json 决定（如 MainAbility），不能写死成 default。
  let _moduleDir = 'default';

  function setBundleName(name) {
    _bundleName = name;
    if (name) addDir('user/ace/data/' + name);
  }

  function getBundleName() {
    return _bundleName;
  }

  function setModuleDir(name) {
    const dir = String(name || '').replace(/^[./\\]+/, '');
    _moduleDir = dir || 'default';
  }

  function getModuleDir() {
    return _moduleDir;
  }

  /**
   * Initialize from localStorage
   */
  function init() {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(LS_BINARY_PREFIX)) {
        const path = key.substring(LS_BINARY_PREFIX.length);
        const binary = atob(localStorage.getItem(key));
        store.set(path, Uint8Array.from(binary, ch => ch.charCodeAt(0)).buffer);
      } else if (key.startsWith(LS_DIR_PREFIX)) {
        dirs.add(key.substring(LS_DIR_PREFIX.length));
      } else if (key.startsWith(LS_PREFIX)) {
        const path = key.substring(LS_PREFIX.length);
        store.set(path, localStorage.getItem(key));
      }
    }
  }

  /**
   * Resolve .. path segments
   */
  function resolvePath(path) {
    const parts = path.split('/').filter(Boolean);
    const resolved = [];
    for (const part of parts) {
      if (part === '..') {
        resolved.pop();
      } else if (part !== '.') {
        resolved.push(part);
      }
    }
    return resolved.join('/');
  }

  /**
   * Normalize URI to internal path
   * internal://app/xxx → /user/ace/data/[bundleName]/xxx
   * Supports .. traversal
   */
  function normalizePath(uri) {
    let normalized = uri.replace(/\\/g, '/');
    
    // Handle internal://app/ protocol
    if (normalized.startsWith('internal://app')) {
      const rest = normalized.substring('internal://app'.length);
      const path = rest.startsWith('/') ? rest.substring(1) : rest;
      if (_bundleName) {
        return resolvePath('/user/ace/data/' + _bundleName + '/' + path);
      }
      return resolvePath(path);
    }
    
    // Handle absolute paths (including /user/ace/run/...)
    if (normalized.startsWith('/')) {
      return resolvePath(normalized);
    }
    
    return resolvePath(normalized);
  }

  function parentOf(path) {
    const i = path.lastIndexOf('/');
    return i < 0 ? '' : path.substring(0, i);
  }

  function addDir(path) {
    if (!path) return;
    dirs.add(path);
    try { localStorage.setItem(LS_DIR_PREFIX + path, '1'); } catch (e) {}
  }

  function childrenUnder(path) {
    const prefix = path ? path + '/' : '';
    const result = [];
    for (const key of store.keys()) {
      if (key.startsWith(prefix) && key.length > prefix.length) result.push(key);
    }
    for (const d of dirs) {
      if (d.startsWith(prefix) && d.length > prefix.length) result.push(d);
    }
    return result;
  }

  function dirExists(path) {
    if (!path) return true;
    if (dirs.has(path)) return true;
    return childrenUnder(path).length > 0;
  }

  /**
   * Convert internal path back to URI
   */
  function toInternalPath(normalized) {
    if (_bundleName) {
      const dataPrefix = 'user/ace/data/' + _bundleName + '/';
      if (normalized.startsWith(dataPrefix)) {
        return 'internal://app/' + normalized.substring(dataPrefix.length);
      }
    }
    return 'internal://app/' + normalized;
  }

  /**
   * Read text file
   */
  function readText(uri, callbacks) {
    const path = normalizePath(uri);
    const content = store.get(path);
    if (content !== undefined) {
      const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : new Uint8Array(content);
      const start = callbacks && callbacks.position !== undefined ? Math.max(0, callbacks.position) : 0;
      const end = callbacks && callbacks.length !== undefined && callbacks.length !== null
        ? Math.min(bytes.length, start + Math.max(0, callbacks.length))
        : bytes.length;
      const text = new TextDecoder('utf-8').decode(bytes.slice(start, end));
      if (callbacks && typeof callbacks.success === 'function') callbacks.success({ text });
    } else {
      if (callbacks && typeof callbacks.fail === 'function') callbacks.fail('File not found', 301);
    }
    if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
  }

  /**
   * Read binary file
   */
  function readArrayBuffer(uri, callbacks) {
    readArrayBufferAt(normalizePath(uri), callbacks);
  }

  /**
   * 资源引用（HML 里 image 的 src）的路径解析。
   * 除了 ../ 开头的是相对当前页面目录，其余全部相对 app.js 所在目录，
   * 也就是 assets/js/<模块目录>/ —— 包括 /imgUri.png、imgUri.png、common/imgUri.png、
   * 以及 /../../x.png 这种带前导 / 再上跳的写法。
   * 模块目录取包内 config.json 的模块名（setModuleDir），不能写死成 default。
   * 这是资源语义，不是文件系统语义，所以不能塞进 normalizePath
   * （那样 File API 会凭空多出一个基准目录）。
   */
  function resolveResourcePath(uri, pageDir) {
    const raw = uri.replace(/\\/g, '/');
    if (raw.startsWith('internal://')) return normalizePath(raw);
    if (!_bundleName) return normalizePath(raw);
    const root = '/user/ace/run/' + _bundleName + '/assets/js/' + _moduleDir + '/';
    if (raw.startsWith('../')) return resolvePath(root + (pageDir || '') + raw);
    return resolvePath(root + raw.replace(/^\/+/, ''));
  }

  /**
   * Read a packaged resource (image src) by its resource path
   */
  function readResourceArrayBuffer(uri, pageDir, callbacks) {
    readArrayBufferAt(resolveResourcePath(uri, pageDir), callbacks);
  }

  function readArrayBufferAt(path, callbacks) {
    const content = store.get(path);
    if (content !== undefined) {
      const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : new Uint8Array(content);
      const start = callbacks && callbacks.position !== undefined ? Math.max(0, callbacks.position) : 0;
      const end = callbacks && callbacks.length !== undefined && callbacks.length !== null
        ? Math.min(bytes.length, start + Math.max(0, callbacks.length))
        : bytes.length;
      if (callbacks && typeof callbacks.success === 'function') callbacks.success({ buffer: bytes.slice(start, end) });
    } else {
      if (callbacks && typeof callbacks.fail === 'function') callbacks.fail('File not found', 301);
    }
    if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
  }

  /**
   * Write text file
   */
  function writeText(uri, text, append, callbacks) {
    const path = normalizePath(uri);
    let content = text;
    if (append) {
      const previous = store.get(path) || '';
      if (previous instanceof ArrayBuffer) {
        const tail = new TextEncoder().encode(text);
        const bytes = new Uint8Array(previous.byteLength + tail.length);
        bytes.set(new Uint8Array(previous));
        bytes.set(tail, previous.byteLength);
        content = bytes.buffer;
      } else {
        content = previous + text;
      }
    }
    store.set(path, content);
    persist(path, content);
    if (callbacks && typeof callbacks.success === 'function') callbacks.success();
    if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
  }

  /**
   * 写二进制文件（@system.file.writeArrayBuffer 的底层实现）。
   * 按官方文档 FileWriteArrayBufferOption：buffer 为 Uint8Array；position 是写入起始偏移
   * （默认 0，从该位置覆盖写，前后原有内容保留）；append 为 true 时追加到文件末尾、position 无效；
   * 文件不存在则创建。success 回调无参数。
   */
  function writeArrayBuffer(uri, buffer, position, append, callbacks) {
    if (!(buffer instanceof Uint8Array)) {
      if (callbacks && typeof callbacks.fail === 'function') callbacks.fail('Invalid parameter', 202);
      if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
      return;
    }
    const path = normalizePath(uri);
    const previous = store.get(path);
    let prevBytes;
    if (previous === undefined) prevBytes = new Uint8Array(0);
    else if (typeof previous === 'string') prevBytes = new TextEncoder().encode(previous);
    else prevBytes = new Uint8Array(previous);
    let result;
    if (append) {
      result = new Uint8Array(prevBytes.length + buffer.length);
      result.set(prevBytes, 0);
      result.set(buffer, prevBytes.length);
    } else {
      const offset = position !== undefined && position !== null && position > 0 ? Math.floor(position) : 0;
      result = new Uint8Array(Math.max(prevBytes.length, offset + buffer.length));
      result.set(prevBytes, 0);
      result.set(buffer, offset);
    }
    const data = result.buffer;
    store.set(path, data);
    persist(path, data);
    if (callbacks && typeof callbacks.success === 'function') callbacks.success();
    if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
  }

  /**
   * Write file (alias for writeText without append, used by app.js)
   */
  function writeFile(uri, text) {
    const path = normalizePath(uri);
    store.set(path, text);
    persist(path, text);
  }

  /**
   * List directory
   */
  function list(uri, callbacks) {
    const dirPath = normalizePath(uri).replace(/\\/g, '/');
    const fileList = [];

    for (const path of store.keys()) {
      if (path.startsWith(dirPath)) {
        const relative = path.substring(dirPath.length);
        if (relative.includes('/') || relative.includes('\\')) {
          const parts = relative.replace(/\\/g, '/').split('/').filter(Boolean);
          if (parts.length === 1) {
            fileList.push({ uri: parts[parts.length - 1], type: 0 }); // 0 = file
          } else {
            const dirName = parts[0];
            const dirEntry = fileList.find(f => f.uri.endsWith(dirName));
            if (!dirEntry) {
              fileList.push({
                uri: dirName,
                type: 1 // 1 = directory
              });
            }
          }
        } else if (relative && !relative.includes('/') && !relative.includes('\\')) {
          fileList.push({ uri: relative, type: 0 });
        }
      }
    }

    if (callbacks && typeof callbacks.success === 'function') callbacks.success({ fileList });
    if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
  }

  /**
   * Create directory
   * 真机行为：目录真实存在，空目录也能被 get/delete/rmdir 看到；已存在时 fail。
   * recursive=true 会补建缺失的上级目录，recursive=false 时上级目录必须已存在。
   */
  function mkdir(uri, recursive, callbacks) {
    const path = normalizePath(uri);
    if (!path || store.has(path) || dirExists(path)) {
      if (callbacks && typeof callbacks.fail === 'function') callbacks.fail('Directory already exists', 300);
      if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
      return;
    }
    const parent = parentOf(path);
    if (parent && !dirExists(parent)) {
      if (!recursive) {
        if (callbacks && typeof callbacks.fail === 'function') callbacks.fail('No such file or directory', 202);
        if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
        return;
      }
      const parts = path.split('/');
      let cur = '';
      for (let i = 0; i < parts.length - 1; i++) {
        cur = cur ? cur + '/' + parts[i] : parts[i];
        if (!dirExists(cur)) addDir(cur);
      }
    }
    addDir(path);
    if (callbacks && typeof callbacks.success === 'function') callbacks.success();
    if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
  }

  /**
   * Delete file or empty directory
   * 真机行为：文件删除成功；空目录可删除；不存在的路径、非空目录都 fail(..., 301)。
   */
  function deleteFile(uri, callbacks) {
    const path = normalizePath(uri);
    if (store.has(path)) {
      store.delete(path);
      try {
        localStorage.removeItem(LS_PREFIX + path);
        localStorage.removeItem(LS_BINARY_PREFIX + path);
      } catch (e) {}
      if (callbacks && typeof callbacks.success === 'function') callbacks.success();
      if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
      return;
    }
    if (dirExists(path)) {
      if (childrenUnder(path).length > 0) {
        if (callbacks && typeof callbacks.fail === 'function') callbacks.fail('Directory not empty', 301);
        if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
        return;
      }
      dirs.delete(path);
      try { localStorage.removeItem(LS_DIR_PREFIX + path); } catch (e) {}
      if (callbacks && typeof callbacks.success === 'function') callbacks.success();
      if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
      return;
    }
    if (callbacks && typeof callbacks.fail === 'function') callbacks.fail('File not found', 301);
    if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
  }

  /**
   * Remove directory
   * 真机行为：非空目录在 recursive 为 false 时 fail(..., 301) 且内容保留；
   * recursive 为 true 时连同子文件、子目录一起删除。
   */
  function rmdir(uri, recursive, callbacks) {
    const path = normalizePath(uri);
    if (!path || store.has(path) || !dirExists(path)) {
      if (callbacks && typeof callbacks.fail === 'function') callbacks.fail('File not found', 301);
      if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
      return;
    }
    const children = childrenUnder(path);
    if (children.length > 0 && !recursive) {
      if (callbacks && typeof callbacks.fail === 'function') callbacks.fail('Directory not empty', 301);
      if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
      return;
    }
    const prefix = path + '/';
    const removedFiles = [];
    for (const key of store.keys()) {
      if (key.startsWith(prefix)) removedFiles.push(key);
    }
    for (const key of removedFiles) {
      store.delete(key);
      try {
        localStorage.removeItem(LS_PREFIX + key);
        localStorage.removeItem(LS_BINARY_PREFIX + key);
      } catch (e) {}
    }
    const removedDirs = [];
    for (const d of dirs) {
      if (d === path || d.startsWith(prefix)) removedDirs.push(d);
    }
    for (const d of removedDirs) {
      dirs.delete(d);
      try { localStorage.removeItem(LS_DIR_PREFIX + d); } catch (e) {}
    }
    if (callbacks && typeof callbacks.success === 'function') callbacks.success();
    if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
  }

  /**
   * Move file
   */
  function move(srcUri, dstUri, callbacks) {
    const srcPath = normalizePath(srcUri);
    const dstPath = normalizePath(dstUri);
    const content = store.get(srcPath);
    if (content === undefined) {
      if (callbacks && typeof callbacks.fail === 'function') callbacks.fail('Source not found', 301);
      if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
      return;
    }
    store.set(dstPath, content);
    persist(dstPath, content);
    store.delete(srcPath);
    try {
      localStorage.removeItem(LS_PREFIX + srcPath);
      localStorage.removeItem(LS_BINARY_PREFIX + srcPath);
    } catch (e) {}
    if (callbacks && typeof callbacks.success === 'function') callbacks.success();
    if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
  }

  /**
   * Copy file
   */
  function copy(srcUri, dstUri, callbacks) {
    const srcPath = normalizePath(srcUri);
    const dstPath = normalizePath(dstUri);
    const content = store.get(srcPath);
    if (content === undefined) {
      if (callbacks && typeof callbacks.fail === 'function') callbacks.fail('Source not found', 301);
      if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
      return;
    }
    store.set(dstPath, content);
    persist(dstPath, content);
    if (callbacks && typeof callbacks.success === 'function') callbacks.success();
    if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
  }

  /**
   * Get metadata for a file or an implicit directory.
   */
  function get(uri, recursive, callbacks) {
    const path = normalizePath(uri).replace(/\\/g, '/');
    const content = store.get(path);
    const children = [];
    const prefix = path ? path + '/' : '';

    if (content === undefined) {
      const entries = childrenUnder(path);
      for (const storedPath of entries) {
        const relative = storedPath.substring(prefix.length);
        if (!relative) continue;
        const name = relative.split('/')[0];
        if (!children.some(child => child.name === name)) children.push({ name, path: prefix + name });
      }
    }

    if (content !== undefined || dirExists(path) || path === '') {
      const isFile = content !== undefined;
      const result = {
        uri: toInternalPath(path),
        length: isFile ? (content instanceof ArrayBuffer ? content.byteLength : new TextEncoder().encode(content).length) : 0,
        lastModifiedTime: 0,
        type: isFile ? 'file' : 'dir',
      };
      if (!isFile && recursive) {
        result.subFiles = children.map(child => {
          let childResult;
          get(child.path, true, { success(value) { childResult = value; } });
          return childResult;
        });
      }
      if (callbacks && typeof callbacks.success === 'function') callbacks.success(result);
    } else if (callbacks && typeof callbacks.fail === 'function') {
      callbacks.fail('File not found', 301);
    }
    if (callbacks && typeof callbacks.complete === 'function') callbacks.complete();
  }

  /**
   * Import files from unpacked app to /user/ace/run/[bundleName]/ path
   */
  function importFiles(files, bundleName) {
    const prefix = bundleName ? '/user/ace/run/' + bundleName + '/' : '';
    for (const [path, content] of Object.entries(files)) {
      if (!(content instanceof ArrayBuffer) && typeof content !== 'string') continue;
      const packagePath = path.replace(/\\/g, '/');
      const normalized = resolvePath(prefix + packagePath);
      store.set(normalized, content);
      persist(normalized, content);
      // 安装时将 rawfile 释放到应用沙盒，文件内容仍保留原始字节。
      if (packagePath.startsWith('assets/entry/resources/rawfile/')) {
        const relative = packagePath.substring('assets/entry/resources/'.length);
        const dataPath = bundleName ? resolvePath('/user/ace/data/' + bundleName + '/' + relative) : relative;
        store.set(dataPath, content);
        persist(dataPath, content);
      }
    }
  }

  function persist(path, content) {
    try {
      localStorage.removeItem(LS_PREFIX + path);
      localStorage.removeItem(LS_BINARY_PREFIX + path);
      const binary = content instanceof ArrayBuffer;
      localStorage.setItem((binary ? LS_BINARY_PREFIX : LS_PREFIX) + path,
        binary ? arrayBufferToBase64(content) : content);
    } catch (e) {}
  }

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function clear() {
    store.clear();
    dirs.clear();
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(LS_PREFIX) || key.startsWith(LS_BINARY_PREFIX) || key.startsWith(LS_DIR_PREFIX)) keys.push(key);
    }
    keys.forEach(k => localStorage.removeItem(k));
  }

  return { init, setBundleName, getBundleName, setModuleDir, getModuleDir, readText, readArrayBuffer, readResourceArrayBuffer, writeText, writeArrayBuffer, writeFile, list, mkdir, rmdir, deleteFile, move, copy, get, importFiles, clear };
})();
