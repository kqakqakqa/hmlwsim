/**
 * App Image - 把应用里的图片 src 换算成浏览器可显示的 URL：
 * 先走 VirtualFS 资源读取，读不到再按打包资源兜底；.bin 图片解码也在本文件。
 */
const AppImage = (() => {
  /**
   * Parse a Huawei .bin image (from ace-loader lite-image2bin) into a data URL.
   * 支持版本 1 的四种未压缩像素格式，头部为 [4B 格式及标志][2B 宽][2B 高]（小端）：
   *   0x100 ARGB8888：BGRA；0x101 XRGB8888：BGRX，不透明。
   *   0x102 RGB888：BGR，不透明；0x103 RGB565：小端 5/6/5，不透明。
   * @returns {string|null} data:image/png URL or null if parse fails
   */
  function parseBinImage(arrayBuffer) {
    try {
      const dv = new DataView(arrayBuffer);
      if (dv.byteLength < 8) return null;
      const magic = dv.getUint32(0, true);
      const bytesPerPixel = [4, 4, 3, 2][magic - 0x100];
      if (!bytesPerPixel) return null;
      const packed = dv.getUint32(4, true);
      const width = packed & 0xFFFF;
      const height = (packed >>> 16) & 0xFFFF;
      if (width <= 0 || height <= 0 || width > 4096 || height > 4096) return null;
      if (dv.byteLength < 8 + width * height * bytesPerPixel) return null;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      const imgData = ctx.createImageData(width, height);
      const dst = imgData.data;
      let off = 8;
      if (magic === 259) {
        // RGB565：把 5/6/5 位按高位复制补满到 8 位，alpha 固定不透明
        for (let i = 0; i < dst.length; i += 4) {
          const v = dv.getUint16(off, true);
          off += 2;
          const r = (v >>> 11) & 0x1F;
          const g = (v >>> 5) & 0x3F;
          const b = v & 0x1F;
          dst[i]     = (r << 3) | (r >>> 2);
          dst[i + 1] = (g << 2) | (g >>> 4);
          dst[i + 2] = (b << 3) | (b >>> 2);
          dst[i + 3] = 255;
        }
      } else {
        for (let i = 0; i < dst.length; i += 4) {
          dst[i]     = dv.getUint8(off + 2, true);
          dst[i + 1] = dv.getUint8(off + 1, true);
          dst[i + 2] = dv.getUint8(off, true);
          dst[i + 3] = magic === 0x100 ? dv.getUint8(off + 3) : 255;
          off += bytesPerPixel;
        }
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

    // 图片文件名的扩展名候选顺序：png > bin > png.bin。
    // .png.bin 是构建把 PNG 转成 .bin 后保留原后缀的双后缀形态，必须排在单后缀 bin 之后。
    function imageStem(fileName) {
      if (/\.png\.bin$/i.test(fileName)) return fileName.slice(0, -8);
      if (/\.(png|bin)$/i.test(fileName)) return fileName.replace(/\.(png|bin)$/i, '');
      return null;
    }

    function imageVariants(fileName) {
      const stem = imageStem(fileName);
      if (stem === null) {
        const extMatch = fileName.match(/\.(\w+)$/);
        return [{ name: fileName, ext: extMatch ? extMatch[1].toLowerCase() : '' }];
      }
      return [
        { name: stem + '.png', ext: 'png' },
        { name: stem + '.bin', ext: 'bin' },
        { name: stem + '.png.bin', ext: 'bin' },
      ];
    }

    function variantPaths(path) {
      const slashIdx = path.lastIndexOf('/');
      const dir = slashIdx >= 0 ? path.slice(0, slashIdx + 1) : '';
      const fileName = slashIdx >= 0 ? path.slice(slashIdx + 1) : path;
      return imageVariants(fileName).map(v => ({ path: dir + v.name, name: v.name, ext: v.ext }));
    }

    function extForFile(fileName) {
      return imageVariants(fileName).find(v => v.name === fileName)?.ext
        || (fileName.match(/\.(\w+)$/) || [])[1]?.toLowerCase() || '';
    }

    function findSameBase(store, dir, fileName, preferredKey) {
      // 先按扩展名优先级找同名文件：png > bin > png.bin
      for (const variant of imageVariants(fileName)) {
        const found = [];
        for (const key of Object.keys(store)) {
          if (dir && !key.startsWith(dir)) continue;
          const name = dir ? key.substring(dir.length) : key;
          if (name === variant.name) found.push(key);
        }
        if (found.length) return found.find(k => k === preferredKey) || found[0];
      }
      // 候选都没有时退回原来的“去掉一层扩展名”匹配，兼容其他扩展名
      const baseName = fileName.replace(/\.[^.]+$/, '');
      const candidates = [];
      for (const key of Object.keys(store)) {
        if (dir && !key.startsWith(dir)) continue;
        const name = dir ? key.substring(dir.length) : key;
        const nameNoExt = name.replace(/\.[^.]+$/, '');
        if (nameNoExt === baseName) candidates.push(key);
      }
      return candidates.find(k => k === preferredKey) || candidates[0] || null;
    }

    function splitPath(normalized) {
      const extMatch = normalized.match(/\.(\w+)$/);
      const ext = extMatch ? extMatch[1].toLowerCase() : '';
      const slashIdx = normalized.lastIndexOf('/');
      const dir = slashIdx >= 0 ? normalized.substring(0, slashIdx + 1) : '';
      const fileName = slashIdx >= 0 ? normalized.substring(slashIdx + 1) : normalized;
      const baseName = fileName.replace(/\.[^.]+$/, '');
      const base = slashIdx >= 0 ? normalized.substring(0, normalized.length - fileName.length) + baseName : baseName;
      return { ext, dir, baseName, fileName, base };
    }

    // image 的 src 分两类：带 scheme 的 URI（internal://app/xxx，和 File API 走同一套 normalizePath），
    // 和不带 scheme 的资源路径（只有 ../ 开头相对当前页面目录，其余都相对 app.js 所在目录）。
    // 换算规则在 VFS 里，这里只负责把读到的字节转成浏览器能显示的 URL；
    // 读不到再回落到下面的打包资源查找。
    function readVfsImage(candidates, pageDir) {
      if (typeof DeviceFeatureVirtualFS === 'undefined') return null;
      for (const cand of candidates) {
        let bytes = null;
        DeviceFeatureVirtualFS.readResourceArrayBuffer(cand.path, pageDir, {
          success(res) { bytes = res.buffer; },
          fail() { },
        });
        if (bytes) return { bytes, ext: cand.ext };
      }
      return null;
    }

    const imageResolver = (src, pageDir) => {
      if (!src) return src;
      // 已经解析过的直接返回，避免每次页面重绘都重新读一遍、再建一个新的 blob URL。
      if (/^(blob:|data:)/.test(src)) return src;
      const rawSrc = src.replace(/\\/g, '/');
      const normalized = rawSrc.replace(/^\//, '');
      const { dir, fileName } = splitPath(normalized);
      // 按 png > bin > png.bin 依次尝试；VFS 用原始写法（保留前导 / 或 ../），其余用去掉前导 / 的包内路径
      const vfsCandidates = variantPaths(rawSrc);
      const candidates = variantPaths(normalized);

      const vfsHit = readVfsImage(vfsCandidates, pageDir);
      if (vfsHit) {
        const url = tryData(vfsHit.bytes, vfsHit.ext);
        if (url) return url;
      }

      // Try to find image in hapFiles first (full path)
      if (appData.hapFiles) {
        // Try exact match with various prefixes
        // 模块目录用包内 config.json 里的模块名（如 MainAbility），不能写死 default
        const moduleDir = appData.moduleDir || 'default';
        const prefixes = [
          '',
          'assets/entry/resources/',
          'assets/entry/resources/base/media/',
          'assets/js/' + moduleDir + '/',
          'assets/js/',
        ];
        // 扩展名优先级在外层：先全部前缀找 .png，再找单后缀 .bin，最后才找双后缀 .png.bin
        for (const cand of candidates) {
          for (const prefix of prefixes) {
            const data = appData.hapFiles[prefix + cand.path];
            if (data) return tryData(data, cand.ext);
          }
        }

        // Try to find by file name in hapFiles，同样按 png > bin > png.bin
        for (const cand of candidates) {
          for (const [key, data] of Object.entries(appData.hapFiles)) {
            if (key.split('/').pop() === cand.name) return tryData(data, cand.ext);
          }
        }
      }

      // Modules: 先按扩展名优先级找同目录同名文件，再按文件名兜底（优先同扩展名）
      for (const cand of candidates) {
        const data = appData.modules[cand.path];
        if (data) return tryData(data, cand.ext);
      }

      const modKey = findSameBase(appData.modules, dir, fileName, normalized);
      if (modKey) {
        const data = appData.modules[modKey];
        if (data) return tryData(data, extForFile(modKey.split('/').pop()));
      }

      // Resources: 同样按 png > bin > png.bin 的优先级，先按前缀精确查，再按文件名兜底
      const resourcePaths = ['base/media/', 'rawfile/'];
      for (const cand of candidates) {
        const noCommon = cand.path.replace(/^common\//, '');
        for (const prefix of resourcePaths) {
          const data = appData.resources?.[prefix + noCommon];
          if (data) return tryData(data, cand.ext);
        }
      }

      const noCommonFileName = fileName.replace(/^common\//, '');
      for (const prefix of resourcePaths) {
        const resKey = findSameBase(appData.resources, prefix, noCommonFileName);
        if (resKey) {
          const data = appData.resources[resKey];
          if (data) return tryData(data, extForFile(resKey));
        }
      }

      return src;
    };
    Sandbox.setImageSrcResolver(imageResolver);
    DeviceFeatureDisplay.setImageSrcResolver(imageResolver);
  }

  return { setup, parseBinImage };
})();
