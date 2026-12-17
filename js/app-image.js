/**
 * App Image - 把应用里的图片 src 换算成浏览器可显示的 URL：
 * 先走 VirtualFS 资源读取，读不到再按打包资源兜底；.bin 图片解码也在本文件。
 */
const AppImage = (() => {
  /**
   * Parse a Huawei .bin image (from ace-loader lite-image2bin) into a data URL.
   * Format: [4B magic=0x100][4B packed width|height][BGRA pixels]
   * @returns {string|null} data:image/png URL or null if parse fails
   */
  function parseBinImage(arrayBuffer) {
    try {
      const dv = new DataView(arrayBuffer);
      if (dv.byteLength < 8) return null;
      const magic = dv.getUint32(0, true);
      if (magic !== 256) return null;
      const packed = dv.getUint32(4, true);
      // 与 PNG 转 BIN 的写入格式一致：低 16 位为宽，高 16 位为高。
      const width = packed & 0xFFFF;
      const height = (packed >>> 16) & 0xFFFF;
      if (width <= 0 || height <= 0 || width > 4096 || height > 4096) return null;
      const pixelBytes = width * height * 4;
      if (dv.byteLength < 8 + pixelBytes) return null;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      const imgData = ctx.createImageData(width, height);
      const dst = imgData.data;
      let off = 8;
      for (let i = 0; i < dst.length; i += 4) {
        dst[i]     = dv.getUint8(off + 2, true);
        dst[i + 1] = dv.getUint8(off + 1, true);
        dst[i + 2] = dv.getUint8(off, true);
        dst[i + 3] = dv.getUint8(off + 3, true);
        off += 4;
      }
      ctx.putImageData(imgData, 0, 0);
      return canvas.toDataURL('image/png');
    } catch (e) {
      console.warn('[App] Failed to parse .bin image:', e);
      return null;
    }
  }

  function setup(appData) {
    function makeBlobUrl(data, mimeType) {
      const blob = data instanceof ArrayBuffer
        ? new Blob([data], { type: mimeType })
        : new Blob([data], { type: mimeType });
      return URL.createObjectURL(blob);
    }

    function guessMimeType(ext) {
      ext = (ext || '').toLowerCase();
      if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
      if (ext === 'bmp') return 'image/bmp';
      if (ext === 'gif') return 'image/gif';
      if (ext === 'webp') return 'image/webp';
      return 'image/png';
    }

    function tryParseBin(data) {
      if (!data || data.byteLength <= 0) return null;
      const ab = data instanceof ArrayBuffer ? data : data.buffer;
      return parseBinImage(ab);
    }

    function tryData(data, ext) {
      if (!data) return null;
      // ArrayBuffer - binary data
      if (data instanceof ArrayBuffer) {
        const parsed = parseBinImage(data);
        if (parsed) return parsed;
        const mimeType = guessMimeType(ext);
        const blob = new Blob([data], { type: mimeType });
        return URL.createObjectURL(blob);
      }
      // Base64 string
      if (typeof data === 'string' && data.length > 0 && !data.startsWith('data:')) {
        if (/^[A-Za-z0-9+/=]+$/.test(data) && data.length > 100) {
          try {
            const binary = atob(data);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
              bytes[i] = binary.charCodeAt(i);
            }
            const ab = bytes.buffer;
            const parsed = parseBinImage(ab);
            if (parsed) return parsed;
            const mimeType = guessMimeType(ext);
            const blob = new Blob([ab], { type: mimeType });
            return URL.createObjectURL(blob);
          } catch (e) {}
        }
        return null;
      }
      return tryParseBin(data) || makeBlobUrl(data, guessMimeType(ext));
    }

    function findSameBase(store, dir, baseName, preferredKey) {
      const candidates = [];
      for (const key of Object.keys(store)) {
        if (dir && !key.startsWith(dir)) continue;
        const fileName = dir ? key.substring(dir.length) : key;
        const nameNoExt = fileName.replace(/\.[^.]+$/, '');
        if (nameNoExt === baseName) candidates.push(key);
      }
      const preferred = candidates.find(k => k === preferredKey);
      return preferred || candidates[0] || null;
    }

    function splitPath(normalized) {
      const extMatch = normalized.match(/\.(\w+)$/);
      const ext = extMatch ? extMatch[1].toLowerCase() : '';
      const base = extMatch ? normalized.substring(0, normalized.length - extMatch[0].length) : normalized;
      const slashIdx = base.lastIndexOf('/');
      const dir = slashIdx >= 0 ? base.substring(0, slashIdx + 1) : '';
      const baseName = slashIdx >= 0 ? base.substring(slashIdx + 1) : base;
      return { ext, dir, baseName, base };
    }

    // image 的 src 分两类：带 scheme 的 URI（internal://app/xxx，和 File API 走同一套 normalizePath），
    // 和不带 scheme 的资源路径（只有 ../ 开头相对当前页面目录，其余都相对 app.js 所在目录）。
    // 换算规则在 VFS 里，这里只负责把读到的字节转成浏览器能显示的 URL；
    // 读不到再回落到下面的打包资源查找。
    function readVfsImage(src, pageDir) {
      if (typeof DeviceFeatureVirtualFS === 'undefined') return null;
      let bytes = null;
      DeviceFeatureVirtualFS.readResourceArrayBuffer(src, pageDir, {
        success(res) { bytes = res.buffer; },
        fail() { },
      });
      return bytes;
    }

    const imageResolver = (src, pageDir) => {
      if (!src) return src;
      // 已经解析过的直接返回，避免每次页面重绘都重新读一遍、再建一个新的 blob URL。
      if (/^(blob:|data:)/.test(src)) return src;
      const normalized = src.replace(/\\/g, '/').replace(/^\//, '');
      const { ext, dir, baseName, base } = splitPath(normalized);

      const bytes = readVfsImage(src, pageDir);
      if (bytes) {
        const url = tryData(bytes, ext);
        if (url) return url;
      }

      // Try to find image in hapFiles first (full path)
      if (appData.hapFiles) {
        // Try exact match with various prefixes
        const possiblePaths = [
          normalized,
          'assets/entry/resources/' + normalized,
          'assets/entry/resources/base/media/' + normalized,
          'assets/js/default/' + normalized,
          'assets/js/' + normalized,
        ];
        for (const p of possiblePaths) {
          const data = appData.hapFiles[p];
          if (data) return tryData(data, ext);
        }

        // Try to find by base name in hapFiles
        for (const [key, data] of Object.entries(appData.hapFiles)) {
          const keyBase = key.replace(/\.[^.]+$/, '').split('/').pop();
          if (keyBase === baseName) return tryData(data, ext);
        }
      }

      // Modules: exact match first, then same base name (prefer same ext)
      let data = appData.modules[normalized];
      if (data) return tryData(data, ext);

      const modKey = findSameBase(appData.modules, dir, baseName, normalized);
      if (modKey) {
        data = appData.modules[modKey];
        if (data) return tryData(data, modKey.match(/\.(\w+)$/)?.[1]);
      }

      // Resources: try each prefix, exact match then same base name
      const noCommon = normalized.replace(/^common\//, '');
      const resourcePaths = ['base/media/', 'rawfile/'];
      for (const prefix of resourcePaths) {
        const resExact = prefix + noCommon;
        data = appData.resources?.[resExact];
        if (data) return makeBlobUrl(data, guessMimeType(ext));

        const resPreferred = prefix + noCommon;
        const resKey = findSameBase(appData.resources, prefix, baseName, resPreferred);
        if (resKey) {
          data = appData.resources[resKey];
          if (data) return makeBlobUrl(data, guessMimeType(resKey.match(/\.(\w+)$/)?.[1]));
        }
      }

      return src;
    };
    Sandbox.setImageSrcResolver(imageResolver);
    DeviceFeatureDisplay.setImageSrcResolver(imageResolver);
  }

  return { setup, parseBinImage };
})();
