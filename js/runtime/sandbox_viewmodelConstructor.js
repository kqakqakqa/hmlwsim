/**
 * ViewModel Constructor - ViewModel 构造、渲染入口与样式表生成。
 * 依赖沙箱实例传入的响应式系统、CSS url 解析器，以及记录“最近一次渲染的 ViewModel”的回调。
 */
const SandboxViewModel = (() => {
  function create({ reactive, wrapReactive, resolveCssUrls, onViewModel }) {
    const { STYLE_PROP_MAP, formatStyleValue, buildBoxShadow } = SandboxStyle;

    function ViewModel(definition) {
      definition = definition || {};
      // Lite ViewModel data 工厂必须在创建响应式代理前执行。
      const data = typeof definition.data === 'function' ? definition.data() : definition.data || {};
      const renderFn = definition.render || null;
      const styleSheet = definition.styleSheet || null;

      function vm() { return vm; }
      vm._data = data;
      vm._renderFn = renderFn;
      vm._styleSheet = styleSheet;
      vm._onUpdate = null;
      vm.data = new Proxy(data, {
        get: (target, prop) => { reactive.record(prop); const val = target[prop]; if (val !== null && typeof val === 'object' && !val.__rp) return wrapReactive(val, prop); return val; },
        set: (target, prop, value) => { const old = target[prop]; if (value !== null && typeof value === 'object' && !value.__rp) value = wrapReactive(value, prop); target[prop] = value; if (old !== value || Array.isArray(value)) reactive.notify(prop); return true; }
      });
      data.data = vm.data;

      for (const [key, val] of Object.entries(definition)) {
        if (key !== 'data' && key !== 'render' && key !== 'styleSheet') {
          if (typeof val === 'function') { vm[key] = val.bind(vm.data); vm.data[key] = val.bind(vm.data); }
          else vm[key] = val;
        }
      }

      vm.render = function () {
        if (!vm._renderFn) return document.createElement('div');
        onViewModel(vm);
        try {
          const result = vm._renderFn.call(vm.data);
          if (result && result._l) { const frag = document.createDocumentFragment(); result.state.nodes.forEach(n => frag.appendChild(n)); return frag; }
          return result;
        } catch (e) { console.error('[ViewModel] render error:', e); return document.createElement('div'); }
      };

      vm.getStyleSheet = function () {
        if (!styleSheet) return '';
        let css = '';
        const classSelectors = styleSheet.classSelectors || {};
        for (const [cls, styles] of Object.entries(classSelectors)) {
          css += `.${cls} { `;
          for (const [prop, val] of Object.entries(styles)) {
            if (prop === 'boxShadow') { css += `box-shadow: ${buildBoxShadow(val)}; `; continue; }
            if (prop === 'boxShadowH' || prop === 'boxShadowV' || prop === 'boxShadowBlur' || prop === 'boxShadowSpread' || prop === 'boxShadowColor') continue;
            css += `${STYLE_PROP_MAP[prop] || prop}: ${formatStyleValue(prop, val)}; `;
          }
          const hasExplicitStyle = Object.prototype.hasOwnProperty.call(styles, 'borderStyle') || ['Top', 'Right', 'Bottom', 'Left'].some(side => Object.prototype.hasOwnProperty.call(styles, 'border' + side + 'Style'));
          const hasNonZeroWidth = key => {
            if (!Object.prototype.hasOwnProperty.call(styles, key)) return false;
            const value = styles[key];
            if (typeof value === 'number') return value > 0;
            return value !== null && value !== undefined && !/^0(?:px)?$/.test(String(value).trim());
          };
          if (hasNonZeroWidth('borderWidth') && !hasExplicitStyle) css += 'border-style: solid; ';
          for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
            if (hasNonZeroWidth('border' + side + 'Width') && !hasExplicitStyle && !Object.prototype.hasOwnProperty.call(styles, 'border' + side + 'Style')) css += `border-${side.toLowerCase()}-style: solid; `;
          }
          css += '}\n';
        }
        const idSelectors = styleSheet.idSelectors || {};
        for (const [id, styles] of Object.entries(idSelectors)) {
          css += `#${id} { `;
          for (const [prop, val] of Object.entries(styles)) {
            if (prop === 'boxShadow') { css += `box-shadow: ${buildBoxShadow(val)}; `; continue; }
            if (prop === 'boxShadowH' || prop === 'boxShadowV' || prop === 'boxShadowBlur' || prop === 'boxShadowSpread' || prop === 'boxShadowColor') continue;
            css += `${STYLE_PROP_MAP[prop] || prop}: ${formatStyleValue(prop, val)}; `;
          }
          const hasExplicitStyle = Object.prototype.hasOwnProperty.call(styles, 'borderStyle') || ['Top', 'Right', 'Bottom', 'Left'].some(side => Object.prototype.hasOwnProperty.call(styles, 'border' + side + 'Style'));
          const hasNonZeroWidth = key => {
            if (!Object.prototype.hasOwnProperty.call(styles, key)) return false;
            const value = styles[key];
            if (typeof value === 'number') return value > 0;
            return value !== null && value !== undefined && !/^0(?:px)?$/.test(String(value).trim());
          };
          if (hasNonZeroWidth('borderWidth') && !hasExplicitStyle) css += 'border-style: solid; ';
          for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
            if (hasNonZeroWidth('border' + side + 'Width') && !hasExplicitStyle && !Object.prototype.hasOwnProperty.call(styles, 'border' + side + 'Style')) css += `border-${side.toLowerCase()}-style: solid; `;
          }
          css += '}\n';
        }
        const keyframes = styleSheet['@keyframes'] || {};
        for (const [name, steps] of Object.entries(keyframes)) {
          css += `@keyframes ${name} { `;
          if (Array.isArray(steps)) {
            steps.forEach(step => {
              const time = step.time !== undefined ? step.time + '%' : '0%';
              css += `${time} { `;
              for (const [prop, val] of Object.entries(step)) {
                if (prop === 'time') continue;
                if (prop === 'boxShadow') { css += `box-shadow: ${buildBoxShadow(val)}; `; continue; }
                css += `${STYLE_PROP_MAP[prop] || prop}: ${formatStyleValue(prop, val)}; `;
              }
              css += '} ';
            });
          }
          css += '}\n';
        }
        return resolveCssUrls(css);
      };

      onViewModel(vm);
      return vm;
    }

    return ViewModel;
  }

  return { create };
})();
