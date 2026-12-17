/**
 * Screenshot - 手表预览的截图保存与复制到剪贴板。
 */
const Screenshot = (() => {
  let _log = () => {};

  function init(log) {
    _log = log || _log;
    setupScreenshot();
  }

  function setupScreenshot() {
    const saveBtn = document.getElementById('screenshot-save-btn');
    const clipboardBtn = document.getElementById('screenshot-clipboard-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', saveScreenshot);
    }
    if (clipboardBtn) {
      clipboardBtn.addEventListener('click', copyScreenshotToClipboard);
    }
  }

  function captureScreenshot() {
    const watchFrame = document.getElementById('watch-frame');
    if (!watchFrame) {
      _log('Nothing to capture.', 'warn');
      return Promise.reject(new Error('Nothing to capture.'));
    }
    if (typeof html2canvas === 'undefined') {
      _log('Libraries still loading, please wait...', 'warn');
      return Promise.reject(new Error('Libraries still loading.'));
    }

    return html2canvas(watchFrame, {
      onclone: (clonedDocument) => {
        clonedDocument.getElementById('app').style.overflow = 'visible';
        clonedDocument.getElementById('watch-shell').style.setProperty('--preview-scale', 1);
      },
      scale: 2,
      backgroundColor: null,
      useCORS: true,
      logging: false,
    });
  }

  function saveScreenshot() {
    captureScreenshot().then(canvas => {
      const link = document.createElement('a');
      link.download = 'screenshot_' + Date.now() + '.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      _log('Screenshot saved.', 'info');
    }).catch(err => {
      if (err.message !== 'Nothing to capture.' && err.message !== 'Libraries still loading.') {
        _log('Screenshot failed: ' + err.message, 'error');
      }
    });
  }

  function copyScreenshotToClipboard() {
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      _log('Clipboard image support is unavailable in this browser.', 'warn');
      return;
    }

    captureScreenshot().then(canvas => new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        if (blob) {
          resolve(navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob })
          ]));
        } else {
          reject(new Error('Failed to create screenshot image.'));
        }
      }, 'image/png');
    })).then(() => {
      _log('Screenshot copied to clipboard.', 'info');
    }).catch(err => {
      if (err.message !== 'Nothing to capture.' && err.message !== 'Libraries still loading.') {
        _log('Copy screenshot failed: ' + err.message, 'error');
      }
    });
  }

  return { init, captureScreenshot };
})();
