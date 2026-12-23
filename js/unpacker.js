/**
 * Unpacker - 拆包：.app / .hap / .bin → JS / HML / CSS / 资源
 */
const Unpacker = (() => {

  /**
   * 拆一个应用包（ArrayBuffer），返回结构化数据。
   * 三种输入形态最终都归约成同一份「hap 内部文件路径 → 内容」，后续解析只认这一份：
   *   .app = ZIP，里面装着 .hap（可能还有 pack.info）
   *   .hap = ZIP，未签名时是 config.json + assets/... 文件树，已签名时只有一个 signed.bin
   *   .bin = 裸二进制，magic 0xBE + 包名 + 文件条目列表
   * @param {ArrayBuffer} buffer - 文件内容
   * @returns {Promise<Object>} Parsed app data
   */
  async function unpack(buffer) {
    const packed = await readPackage(buffer);
    // 读到空文件表说明文件被截断了，早点报错比后面找不到页面好排查
    if (!Object.keys(packed.files).length) throw new Error('包内没有任何文件，文件可能已损坏');

    const result = {
      bundleName: packed.packInfo.bundleName || packed.bundleName || 'unknown',
      version: packed.packInfo.version || '1.0.0',
      versionCode: packed.packInfo.versionCode || 1,
      deviceType: packed.packInfo.deviceType || 'liteWearable',
      moduleDir: 'default',
      pages: [],
      appJs: null,
      config: null,
      manifest: null,
      modules: {},
      resources: {},
      rawfiles: {},
      hapFiles: {},
    };

    // 无论来自 ZIP 还是 bin，这里拿到的都是扁平的文件表，按路径逐个归类
    for (const [path, content] of Object.entries(packed.files)) {
      // 所有条目都留给 VirtualFS，它把这里的 key 当真实文件树路径用
      result.hapFiles[path] = content;
      const readText = () => decodeText(content);

      if (path === 'config.json') {
        result.config = JSON.parse(readText());
        if (result.config.app) {
          result.bundleName = result.config.app.bundleName || result.bundleName;
          if (result.config.app.version) {
            result.version = result.config.app.version.name || result.version;
            result.versionCode = result.config.app.version.code || result.versionCode;
          }
        }
        if (result.config.module && result.config.module.deviceType) {
          result.deviceType = result.config.module.deviceType[0] || result.deviceType;
        }
        if (result.config.module && result.config.module.js) {
          const jsConfig = result.config.module.js[0];
          if (jsConfig && jsConfig.pages) {
            result.pages = jsConfig.pages;
          }
        }
        // 资源实际在 assets/js/<模块目录>/ 下，目录名以包内 config.json 为准（如 ".MainAbility" → "MainAbility"），
        // 不能假定叫 default；只有包里没写模块名时才回退到 default。
        if (result.config.module) {
          const jsConfig = result.config.module.js && result.config.module.js[0];
          let moduleDir = jsConfig && jsConfig.name ? String(jsConfig.name) : '';
          if (!moduleDir && Array.isArray(result.config.module.abilities)) {
            const mainAbility = result.config.module.abilities.find(a => a.name === result.config.module.mainAbility) || result.config.module.abilities[0];
            moduleDir = mainAbility && mainAbility.srcPath ? String(mainAbility.srcPath) : '';
          }
          moduleDir = moduleDir.replace(/^[./\\]+/, '');
          if (moduleDir) result.moduleDir = moduleDir;
        }
        result._configRaw = JSON.stringify(result.config).substring(0, 2000);
      } else {
        const abilityMatch = path.match(/^assets\/js\/([^/]+)\//);
        if (abilityMatch) {
          const prefix = abilityMatch[0];
          const relPath = path.substring(prefix.length);
          if (relPath === 'manifest.json') {
            result.manifest = JSON.parse(readText());
          } else if (relPath === 'app.js') {
            result.appJs = readText();
          } else if (relPath.endsWith('.js') && !relPath.endsWith('.bc')) {
            result.modules[relPath] = readText();
          } else if (relPath.endsWith('.hml')) {
            result.modules[relPath] = readText();
          } else if (relPath.endsWith('.css')) {
            result.modules[relPath] = readText();
          } else if (relPath.startsWith('common/')) {
            // common 下的东西读写都用 ArrayBuffer，别转成文本
            result.modules[relPath] = content;
          }
        } else if (path.startsWith('assets/entry/resources/')) {
          result.resources[path.replace('assets/entry/resources/', '')] = content;
        }
      }
    }

    return result;
  }

  /**
   * 把任意一种输入拆成 { files, bundleName, packInfo }
   * files 的 key 一律是 hap 内部路径（如 assets/js/default/app.js）
   */
  async function readPackage(buffer) {
    const bytes = new Uint8Array(buffer);

    // 裸 .bin 首字节是魔数 0xBE，不是 ZIP，先认出来免得 JSZip 抛错
    if (isBinPackage(bytes)) {
      const bin = parseBin(bytes);
      return { files: bin.files, bundleName: bin.bundleName, packInfo: {} };
    }

    let outerZip;
    try {
      outerZip = await JSZip.loadAsync(buffer);
    } catch (e) {
      throw new Error('无法识别文件格式：既不是 .app / .hap（ZIP），也不是 .bin');
    }

    const names = Object.keys(outerZip.files).filter(n => !outerZip.files[n].dir);

    // .app：ZIP 里装着 .hap，另外可能带一份 pack.info。
    // 根上有 config.json 说明这个 ZIP 自己就是文件树 hap，不能按 .app 处理
    const hapName = names.includes('config.json') ? null : names.filter(n => n.endsWith('.hap')).pop();
    if (hapName) {
      const packInfo = outerZip.files['pack.info']
        ? parsePackInfo(await outerZip.files['pack.info'].async('text'))
        : {};
      const hapZip = await JSZip.loadAsync(await outerZip.files[hapName].async('arraybuffer'));
      return { files: await collectHapFiles(hapZip), bundleName: null, packInfo };
    }

    // 剩下的情况：这个 ZIP 本身就是 hap
    return { files: await collectHapFiles(outerZip), bundleName: null, packInfo: {} };
  }

  /**
   * 从一个 hap 的 ZIP 里取文件表。
   * 未签名的 hap 是正常文件树；已签名的 hap 里只有一个 signed.bin，
   * 真正的文件树在那个 bin 里，得转去按 bin 格式解。
   */
  async function collectHapFiles(hapZip) {
    const names = Object.keys(hapZip.files).filter(n => !hapZip.files[n].dir);

    // 文件树 hap 的根上一定有 config.json，没有就说明是被包成 bin 的那种
    if (!names.includes('config.json')) {
      const binName = names.filter(n => n.endsWith('.bin')).pop();
      if (binName) {
        const binBytes = new Uint8Array(await hapZip.files[binName].async('arraybuffer'));
        if (isBinPackage(binBytes)) return parseBin(binBytes).files;
      }
    }

    const files = {};
    for (const name of names) {
      files[name] = await hapZip.files[name].async('arraybuffer');
    }
    return files;
  }

  const BIN_MAGIC = 0xBE;
  // 文件名 / 相对路径的长度上限，用来判断「这 4 个字节到底是不是一个合法条目」
  const MAX_NAME_BYTES = 4096;
  const textDecoder = new TextDecoder('utf-8');

  function isBinPackage(bytes) {
    return bytes.length > 1 && bytes[0] === BIN_MAGIC;
  }

  /**
   * 解裸 .bin，格式全是大端：
   *   magic(1B) + 包名长度(4B) + 包名
   *   + 重复：文件名长度(4B) + 文件名 + 相对路径长度(4B) + 相对路径 + 内容长度(8B) + 内容
   * 已签名的 bin 在条目后面还挂着签名块（proBlock / signBlock / p7b / CMS / signHead），
   * 这里靠「读不出一条合法条目就停」把它们自然截掉，不需要单独认签名块。
   */
  function parseBin(bytes) {
    const files = {};
    if (bytes.length < 5) return { files, bundleName: '' }; // magic + 包名长度都不够，直接当空包

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 1;

    const bundleNameLen = view.getInt32(off);
    off += 4;
    const bundleName = bundleNameLen > 0 && bundleNameLen <= MAX_NAME_BYTES
      ? decodeText(bytes.subarray(off, off + bundleNameLen))
      : '';
    off += Math.max(bundleNameLen, 0);

    while (off + 4 <= bytes.length) {
      const nameLen = view.getInt32(off);
      if (nameLen <= 0 || nameLen > MAX_NAME_BYTES || off + 4 + nameLen > bytes.length) break;
      off += 4;
      const fileName = decodeText(bytes.subarray(off, off + nameLen));
      off += nameLen;

      if (off + 4 > bytes.length) break;
      const pathLen = view.getInt32(off);
      if (pathLen < 0 || pathLen > MAX_NAME_BYTES || off + 4 + pathLen > bytes.length) break;
      off += 4;
      const relPath = decodeText(bytes.subarray(off, off + pathLen));
      off += pathLen;

      if (off + 8 > bytes.length) break;
      const contentLen = readUint64(view, off);
      off += 8;
      if (off + contentLen > bytes.length) break;

      // bin 里的相对路径形如 "" 或 "/assets/js/default"，去掉前导斜杠拼成文件树路径
      const dir = relPath.replace(/^\/+/, '');
      files[dir ? dir + '/' + fileName : fileName] = bytes.slice(off, off + contentLen).buffer;
      off += contentLen;
    }

    return { files, bundleName };
  }

  function readUint64(view, off) {
    return view.getUint32(off) * 4294967296 + view.getUint32(off + 4);
  }

  function decodeText(data) {
    return textDecoder.decode(data instanceof ArrayBuffer ? new Uint8Array(data) : data);
  }

  /**
   * Parse pack.info text format
   * Format: key=value lines
   */
  function parsePackInfo(text) {
    const result = {};
    const lines = text.split('\n');
    for (const line of lines) {
      const idx = line.indexOf('=');
      if (idx > 0) {
        const key = line.substring(0, idx).trim();
        const value = line.substring(idx + 1).trim();
        if (key === 'bundleName') result.bundleName = value;
        if (key === 'versionName') result.version = value;
        if (key === 'versionCode') result.versionCode = parseInt(value) || 1;
        if (key === 'deviceType') result.deviceType = value;
      }
    }
    return result;
  }

  /**
   * Load a package from a File object (drag-and-drop or file input)
   * 支持 .app / .hap / .bin，形态靠内容嗅探，不看扩展名
   */
  async function loadFromFile(file) {
    const buffer = await file.arrayBuffer();
    return unpack(buffer);
  }

  return { unpack, loadFromFile };
})();
