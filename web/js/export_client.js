(function (global) {
  'use strict';

  var PPTStudio = (global.PPTStudio = global.PPTStudio || {});

  function getPywebviewApi() {
    if (global.pywebview && global.pywebview.api) {
      return global.pywebview.api;
    }
    return null;
  }

  function sanitizeFilename(name, ext) {
    var base = String(name || 'ppt-asset')
      .replace(/[\\/:*?"<>|]/g, '_')
      .replace(/\s+/g, '_')
      .trim();
    if (!base) base = 'ppt-asset';
    var suffix = '.' + ext.replace(/^\./, '').toLowerCase();
    if (!base.toLowerCase().endsWith(suffix)) {
      base += suffix;
    }
    return base;
  }

  function parseSvgDimensions(svgString, fallbackWidth, fallbackHeight) {
    var w = Number(fallbackWidth) || 0;
    var h = Number(fallbackHeight) || 0;

    if ((!w || !h) && typeof DOMParser !== 'undefined') {
      try {
        var doc = new DOMParser().parseFromString(svgString, 'image/svg+xml');
        var root = doc.documentElement;
        if (root && root.tagName && root.tagName.toLowerCase() === 'svg') {
          var vb = root.getAttribute('viewBox');
          if (vb) {
            var parts = vb.trim().split(/[\s,]+/).map(Number);
            if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
              if (!w) w = parts[2];
              if (!h) h = parts[3];
            }
          }
          if (!w) w = parseFloat(root.getAttribute('width')) || 0;
          if (!h) h = parseFloat(root.getAttribute('height')) || 0;
        }
      } catch (e) {
        // Ignore parse error, fallback below
      }
    }

    return {
      width: w > 0 ? w : 960,
      height: h > 0 ? h : 540
    };
  }

  function normalizeSvgForRaster(svgString, baseWidth, baseHeight, targetWidth, targetHeight) {
    if (!svgString || typeof svgString !== 'string') {
      throw new Error('无效的 SVG 内容');
    }

    var trimmed = svgString.trim();
    if (typeof DOMParser !== 'undefined' && typeof XMLSerializer !== 'undefined') {
      try {
        var parser = new DOMParser();
        var doc = parser.parseFromString(trimmed, 'image/svg+xml');
        var parseError = doc.querySelector('parsererror');
        var svgEl = doc.documentElement;
        if (!parseError && svgEl && svgEl.tagName.toLowerCase() === 'svg') {
          if (!svgEl.getAttribute('xmlns')) {
            svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
          }
          if (!svgEl.getAttribute('xmlns:xlink')) {
            svgEl.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
          }
          if (!svgEl.getAttribute('viewBox')) {
            svgEl.setAttribute('viewBox', '0 0 ' + baseWidth + ' ' + baseHeight);
          }
          svgEl.setAttribute('width', String(targetWidth));
          svgEl.setAttribute('height', String(targetHeight));

          // Ensure crisp embedded font-family defaults on root SVG for standalone canvas rasterization
          if (!svgEl.style.fontFamily) {
            svgEl.style.fontFamily = '"Microsoft YaHei", "PingFang SC", "Segoe UI", sans-serif';
          }
          return new XMLSerializer().serializeToString(svgEl);
        }
      } catch (err) {
        // Fall back to string manipulation below
      }
    }

    var result = trimmed;
    if (!/\bxmlns=/.test(result)) {
      result = result.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    if (!/\bviewBox=/.test(result)) {
      result = result.replace('<svg', '<svg viewBox="0 0 ' + baseWidth + ' ' + baseHeight + '"');
    }
    result = result
      .replace(/(<svg[^>]*?)\swidth="[^"]*"/i, '$1')
      .replace(/(<svg[^>]*?)\sheight="[^"]*"/i, '$1')
      .replace('<svg', '<svg width="' + targetWidth + '" height="' + targetHeight + '"');
    return result;
  }

  function loadImageFromUrl(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function (err) {
        reject(err || new Error('SVG 图像加载失败'));
      };
      img.src = url;
    });
  }

  /**
   * Convert an SVG string to a scaled PNG data URL (preserving alpha transparency).
   * @param {string} svgString
   * @param {number} width
   * @param {number} height
   * @param {number} scale
   * @returns {Promise<string>}
   */
  function svgToPngDataUrl(svgString, width, height, scale) {
    var safeScale = Number(scale) > 0 ? Number(scale) : 2;
    var dims = parseSvgDimensions(svgString, width, height);
    var baseW = dims.width;
    var baseH = dims.height;
    var targetW = Math.max(1, Math.round(baseW * safeScale));
    var targetH = Math.max(1, Math.round(baseH * safeScale));

    var normalizedSvg = normalizeSvgForRaster(svgString, baseW, baseH, targetW, targetH);

    var canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    var ctx = canvas.getContext('2d');
    if (!ctx) {
      return Promise.reject(new Error('无法创建 Canvas 2D 上下文'));
    }
    ctx.clearRect(0, 0, targetW, targetH);

    var blob = new Blob([normalizedSvg], { type: 'image/svg+xml;charset=utf-8' });
    var objectUrl = URL.createObjectURL(blob);

    return loadImageFromUrl(objectUrl)
      .then(function (img) {
        URL.revokeObjectURL(objectUrl);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        return canvas.toDataURL('image/png');
      })
      .catch(function () {
        URL.revokeObjectURL(objectUrl);
        var dataSvgUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(normalizedSvg);
        return loadImageFromUrl(dataSvgUrl).then(function (img) {
          ctx.drawImage(img, 0, 0, targetW, targetH);
          return canvas.toDataURL('image/png');
        });
      });
  }

  function triggerBrowserDownload(filename, hrefOrBlob) {
    var url = typeof hrefOrBlob === 'string' ? hrefOrBlob : URL.createObjectURL(hrefOrBlob);
    var link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (typeof hrefOrBlob !== 'string') {
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
    }
  }

  function dataUrlToBlob(dataUrl) {
    var parts = dataUrl.split(',');
    var mimeMatch = parts[0].match(/:(.*?);/);
    var mime = mimeMatch ? mimeMatch[1] : 'image/png';
    var binary = atob(parts[1]);
    var len = binary.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }

  function normalizeExportSvgString(svgString) {
    var trimmed = String(svgString || '').trim();
    if (!trimmed) return '';
    if (!/\bxmlns=/.test(trimmed)) {
      trimmed = trimmed.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    return trimmed;
  }

  /**
   * Export SVG file via pywebview or browser download fallback.
   */
  function saveSvg(defaultName, svgContent) {
    var filename = sanitizeFilename(defaultName, 'svg');
    var normalized = normalizeExportSvgString(svgContent);
    var api = getPywebviewApi();

    if (api && typeof api.save_svg === 'function') {
      return Promise.resolve(api.save_svg(filename, normalized));
    }

    var blob = new Blob([normalized], { type: 'image/svg+xml;charset=utf-8' });
    triggerBrowserDownload(filename, blob);
    return Promise.resolve({ ok: true, method: 'browser-download', path: filename });
  }

  /**
   * Export scaled PNG file via pywebview or browser download fallback.
   */
  function savePng(defaultName, svgString, width, height, scale) {
    var filename = sanitizeFilename(defaultName, 'png');
    return svgToPngDataUrl(svgString, width, height, scale).then(function (pngDataUrl) {
      var api = getPywebviewApi();
      if (api && typeof api.save_png === 'function') {
        return api.save_png(filename, pngDataUrl);
      }
      triggerBrowserDownload(filename, pngDataUrl);
      return { ok: true, method: 'browser-download', path: filename, dataUrl: pngDataUrl };
    });
  }

  /**
   * Copy scaled PNG to system clipboard (via Windows native pywebview bridge or Web Clipboard fallback).
   * Supports both copyPngToClipboard({ svg, width, height, scale }) and positional args.
   */
  function copyPngToClipboard(svgOrOptions, width, height, scale) {
    var opts =
      svgOrOptions && typeof svgOrOptions === 'object'
        ? svgOrOptions
        : { svg: svgOrOptions, width: width, height: height, scale: scale };

    return svgToPngDataUrl(opts.svg, opts.width, opts.height, opts.scale).then(function (pngDataUrl) {
      var api = getPywebviewApi();
      if (api && typeof api.copy_png_to_clipboard === 'function') {
        return Promise.resolve(api.copy_png_to_clipboard(pngDataUrl)).then(function (res) {
          if (res && res.ok === false) {
            return res;
          }
          return { ok: true, method: 'pywebview', dataUrl: pngDataUrl };
        });
      }

      if (
        global.navigator &&
        global.navigator.clipboard &&
        typeof global.navigator.clipboard.write === 'function' &&
        typeof global.ClipboardItem === 'function'
      ) {
        var blob = dataUrlToBlob(pngDataUrl);
        return global.navigator.clipboard
          .write([new global.ClipboardItem({ 'image/png': blob })])
          .then(function () {
            return { ok: true, method: 'web-clipboard', dataUrl: pngDataUrl };
          })
          .catch(function (err) {
            return {
              ok: false,
              method: 'web-clipboard',
              error: err && err.message ? err.message : '浏览器剪贴板权限受限',
              dataUrl: pngDataUrl
            };
          });
      }

      return {
        ok: true,
        method: 'preview-only',
        dataUrl: pngDataUrl,
        note: '当前为浏览器预览环境，已生成高清 PNG 数据'
      };
    });
  }

  function getAppInfo() {
    var api = getPywebviewApi();
    if (api && typeof api.get_app_info === 'function') {
      return Promise.resolve(api.get_app_info()).catch(function () {
        return { ok: true, version: '1.0.0', platform: 'browser', clipboard_supported: false };
      });
    }
    return Promise.resolve({
      ok: true,
      version: '1.0.0',
      platform: 'browser',
      clipboard_supported: !!(global.navigator && global.navigator.clipboard)
    });
  }

  var apiObj = {
    svgToPngDataUrl: svgToPngDataUrl,
    saveSvg: saveSvg,
    savePng: savePng,
    copyPngToClipboard: copyPngToClipboard,
    getAppInfo: getAppInfo,
    sanitizeFilename: sanitizeFilename
  };

  PPTStudio.exportClient = apiObj;
  global.export_client = apiObj;
})(window);
