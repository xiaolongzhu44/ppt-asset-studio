(function (global) {
  'use strict';

  var PPTStudio = (global.PPTStudio = global.PPTStudio || {});

  function deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (e) {
      if (Array.isArray(obj)) return obj.map(deepClone);
      var out = {};
      Object.keys(obj).forEach(function (k) {
        out[k] = deepClone(obj[k]);
      });
      return out;
    }
  }

  function buildStateFromPreset(preset) {
    var cloned = deepClone(preset || {});
    var nested = cloned.config && typeof cloned.config === 'object' ? cloned.config : {};
    var state = Object.assign({}, cloned, nested);
    delete state.config;

    var defaultThemeId =
      state.themeId ||
      (Array.isArray(PPTStudio.THEMES) && PPTStudio.THEMES[0] ? PPTStudio.THEMES[0].id : 'business_blue');

    state.presetId = cloned.id || state.presetId || '';
    state.presetName = cloned.name || state.title || state.label || '未命名素材';
    state.category = state.category || 'flowchart';
    state.themeId = defaultThemeId;
    state.customPrimary = state.customPrimary || '';
    state.transparentBg = state.transparentBg !== undefined ? Boolean(state.transparentBg) : true;
    state.showShadow = state.showShadow !== undefined ? Boolean(state.showShadow) : true;
    state.cornerRadius = state.cornerRadius !== undefined ? Number(state.cornerRadius) : 14;
    state.fontScale = state.fontScale !== undefined ? Number(state.fontScale) : 1;

    if (state.category === 'flowchart') {
      state.subType = state.subType || 'horizontal_steps';
      state.showNumbers = state.showNumbers !== undefined ? Boolean(state.showNumbers) : true;
      if (!Array.isArray(state.nodes)) state.nodes = [];
    } else if (state.category === 'arrow') {
      state.subType = state.subType || 'curved_arc';
      state.direction = state.direction || 'right';
      state.headStyle = state.headStyle || 'classic';
      state.curvature = state.curvature !== undefined ? Number(state.curvature) : 35;
      state.strokeWidth = state.strokeWidth !== undefined ? Number(state.strokeWidth) : 6;
      state.dashed = Boolean(state.dashed);
      state.useGradient = state.useGradient !== undefined ? Boolean(state.useGradient) : true;
    } else if (state.category === 'chart') {
      state.subType = state.subType || 'bar';
      state.showValues = state.showValues !== undefined ? Boolean(state.showValues) : true;
      state.showLegend = state.showLegend !== undefined ? Boolean(state.showLegend) : true;
      state.showGrid = state.showGrid !== undefined ? Boolean(state.showGrid) : true;
      state.smooth = state.smooth !== undefined ? Boolean(state.smooth) : true;
      if (!Array.isArray(state.data)) state.data = [];
    }

    return state;
  }

  function initApp() {
    var categories = Array.isArray(PPTStudio.CATEGORIES)
      ? PPTStudio.CATEGORIES
      : [
          { id: 'flowchart', name: '流程图与结构' },
          { id: 'arrow', name: '箭头与标注' },
          { id: 'chart', name: '数据图表' }
        ];
    var presets = Array.isArray(PPTStudio.PRESETS) ? PPTStudio.PRESETS : [];

    var dom = {
      topCategoryPills: document.getElementById('top-category-pills'),
      sidebarCategoryTabs: document.getElementById('sidebar-category-tabs'),
      presetSearch: document.getElementById('preset-search'),
      btnClearSearch: document.getElementById('btn-clear-search'),
      presetCountBadge: document.getElementById('preset-count-badge'),
      presetList: document.getElementById('preset-list'),
      canvasStage: document.getElementById('canvas-stage'),
      canvasPanLayer: document.getElementById('canvas-pan-layer'),
      svgPreviewFrame: document.getElementById('svg-preview-frame'),
      svgPreviewContainer: document.getElementById('svg-preview-container'),
      statusPresetName: document.getElementById('status-preset-name'),
      statusDimensions: document.getElementById('status-dimensions'),
      statusThemeName: document.getElementById('status-theme-name'),
      statusBgMode: document.getElementById('status-bg-mode'),
      inspectorBody: document.getElementById('inspector-body'),
      jumpContentBtn: document.getElementById('jump-content-btn'),
      jumpStyleBtn: document.getElementById('jump-style-btn'),
      btnZoomOut: document.getElementById('btn-zoom-out'),
      btnZoomIn: document.getElementById('btn-zoom-in'),
      btnZoomFit: document.getElementById('btn-zoom-fit'),
      zoomReadout: document.getElementById('zoom-readout'),
      btnUndo: document.getElementById('btn-undo'),
      btnReset: document.getElementById('btn-reset'),
      btnToggleChecker: document.getElementById('btn-toggle-checker'),
      exportScaleSelect: document.getElementById('export-scale-select'),
      btnExportSvg: document.getElementById('btn-export-svg'),
      btnExportPng: document.getElementById('btn-export-png'),
      btnCopyPng: document.getElementById('btn-copy-png'),
      toastContainer: document.getElementById('toast-container')
    };

    var appState = {
      activeFilterCategory: 'all',
      searchQuery: '',
      currentPresetId: presets[0] ? presets[0].id : '',
      assetState: presets[0] ? buildStateFromPreset(presets[0]) : buildStateFromPreset({}),
      lastRendered: { svg: '', width: 960, height: 540 },
      zoom: 1,
      panX: 0,
      panY: 0,
      isAutoFit: true,
      checkerEnabled: true,
      history: []
    };

    function showToast(message, type) {
      if (!dom.toastContainer) return;
      var toast = document.createElement('div');
      toast.className = 'toast toast-' + (type || 'info');
      toast.textContent = message;
      dom.toastContainer.appendChild(toast);
      setTimeout(function () {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 3200);
    }

    function getThemeForState(state) {
      if (typeof PPTStudio.getTheme === 'function') {
        return PPTStudio.getTheme(state.themeId, state.customPrimary || undefined);
      }
      return (Array.isArray(PPTStudio.THEMES) && PPTStudio.THEMES[0]) || { id: 'default', name: '默认蓝', primary: '#4f46e5' };
    }

    function renderAssetSafe(state) {
      var theme = getThemeForState(state);
      var result = { svg: '', width: 960, height: 540 };
      if (typeof PPTStudio.renderAsset === 'function') {
        result = PPTStudio.renderAsset(state, theme) || result;
      }
      return {
        svg: result.svg || '',
        width: Number(result.width) || 960,
        height: Number(result.height) || 540,
        theme: theme
      };
    }

    function updateTransform() {
      if (!dom.canvasPanLayer) return;
      dom.canvasPanLayer.style.transform =
        'translate(' + appState.panX + 'px, ' + appState.panY + 'px) scale(' + appState.zoom + ')';
      if (dom.zoomReadout) {
        dom.zoomReadout.textContent = Math.round(appState.zoom * 100) + '%';
      }
    }

    function fitToCanvas() {
      if (!dom.canvasStage) return;
      var stageW = Math.max(240, dom.canvasStage.clientWidth - 96);
      var stageH = Math.max(180, dom.canvasStage.clientHeight - 108);
      var assetW = appState.lastRendered.width || 960;
      var assetH = appState.lastRendered.height || 540;
      var ratio = Math.min(stageW / assetW, stageH / assetH, 1.25);
      appState.zoom = Math.max(0.35, Math.min(2.0, Number(ratio.toFixed(2))));
      appState.panX = 0;
      appState.panY = 0;
      appState.isAutoFit = true;
      updateTransform();
    }

    function setZoom(nextZoom) {
      appState.isAutoFit = false;
      appState.zoom = Math.max(0.5, Math.min(2.0, Number(nextZoom.toFixed(2))));
      updateTransform();
    }

    function updateUndoButton() {
      if (dom.btnUndo) {
        dom.btnUndo.disabled = appState.history.length === 0;
      }
    }

    function pushHistorySnapshot() {
      appState.history.push(deepClone(appState.assetState));
      if (appState.history.length > 30) {
        appState.history.shift();
      }
      updateUndoButton();
    }

    function renderCanvas() {
      var rendered = renderAssetSafe(appState.assetState);
      appState.lastRendered = {
        svg: rendered.svg,
        width: rendered.width,
        height: rendered.height
      };

      if (dom.svgPreviewContainer) {
        dom.svgPreviewContainer.innerHTML = rendered.svg;
      }

      if (dom.svgPreviewFrame) {
        dom.svgPreviewFrame.classList.toggle('has-card-backdrop', !appState.assetState.transparentBg);
      }

      if (dom.statusPresetName) {
        dom.statusPresetName.textContent =
          appState.assetState.title || appState.assetState.label || appState.assetState.presetName || '自定义素材';
      }
      if (dom.statusDimensions) {
        dom.statusDimensions.textContent = rendered.width + ' × ' + rendered.height + ' px';
      }
      if (dom.statusThemeName) {
        dom.statusThemeName.textContent = (rendered.theme && rendered.theme.name) || appState.assetState.themeId;
      }
      if (dom.statusBgMode) {
        dom.statusBgMode.textContent = appState.assetState.transparentBg ? '透明背景' : '带底色卡片';
      }

      if (appState.isAutoFit) {
        fitToCanvas();
      } else {
        updateTransform();
      }
    }

    function renderCategoryNavs() {
      if (dom.topCategoryPills) {
        dom.topCategoryPills.innerHTML = '';
        categories.forEach(function (cat) {
          var isActive =
            appState.activeFilterCategory === cat.id ||
            (appState.activeFilterCategory === 'all' && appState.assetState.category === cat.id);

          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cat-pill' + (isActive ? ' active' : '');
          btn.dataset.category = cat.id;
          btn.textContent = cat.name;
          btn.addEventListener('click', function () {
            selectCategory(cat.id, true);
          });
          dom.topCategoryPills.appendChild(btn);
        });
      }

      if (dom.sidebarCategoryTabs) {
        dom.sidebarCategoryTabs.innerHTML = '';
        var tabDefs = [{ id: 'all', name: '全部' }].concat(
          categories.map(function (c) {
            return {
              id: c.id,
              name: c.id === 'flowchart' ? '流程图' : c.id === 'arrow' ? '箭头' : c.id === 'chart' ? '图表' : c.name
            };
          })
        );
        tabDefs.forEach(function (tab) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.role = 'tab';
          btn.className = 'sidebar-tab' + (appState.activeFilterCategory === tab.id ? ' active' : '');
          btn.dataset.category = tab.id;
          btn.textContent = tab.name;
          btn.setAttribute('aria-selected', String(appState.activeFilterCategory === tab.id));
          btn.addEventListener('click', function () {
            selectCategory(tab.id, false);
          });
          dom.sidebarCategoryTabs.appendChild(btn);
        });
      }
    }

    function getFilteredPresets() {
      var q = appState.searchQuery.trim().toLowerCase();
      return presets.filter(function (p) {
        if (appState.activeFilterCategory !== 'all' && p.category !== appState.activeFilterCategory) {
          return false;
        }
        if (!q) return true;
        var haystack = [p.name, p.subType, p.category, p.description, p.title, p.label]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.indexOf(q) !== -1;
      });
    }

    function renderPresetGallery() {
      if (!dom.presetList) return;
      var filtered = getFilteredPresets();
      if (dom.presetCountBadge) {
        dom.presetCountBadge.textContent = String(filtered.length);
      }

      dom.presetList.innerHTML = '';
      if (filtered.length === 0) {
        var empty = document.createElement('div');
        empty.className = 'preset-empty';
        empty.textContent = '未找到匹配的模板，试试更换关键词或分类';
        dom.presetList.appendChild(empty);
        return;
      }

      filtered.forEach(function (preset) {
        var card = document.createElement('button');
        card.type = 'button';
        card.className = 'preset-card' + (preset.id === appState.currentPresetId ? ' active' : '');
        card.setAttribute('role', 'listitem');
        card.dataset.presetId = preset.id;
        card.dataset.category = preset.category;

        var thumb = document.createElement('div');
        thumb.className = 'preset-thumb';
        try {
          var previewState = buildStateFromPreset(preset);
          var theme = getThemeForState(previewState);
          var rendered =
            typeof PPTStudio.renderAsset === 'function' ? PPTStudio.renderAsset(previewState, theme) : null;
          if (rendered && rendered.svg) {
            thumb.innerHTML = rendered.svg;
            var svgNode = thumb.querySelector('svg');
            if (svgNode) {
              svgNode.removeAttribute('width');
              svgNode.removeAttribute('height');
              if (!svgNode.getAttribute('preserveAspectRatio')) {
                svgNode.setAttribute('preserveAspectRatio', 'xMidYMid meet');
              }
            }
          }
        } catch (err) {
          thumb.textContent = preset.name || '预览';
        }

        var meta = document.createElement('div');
        meta.className = 'preset-meta';

        var nameSpan = document.createElement('span');
        nameSpan.className = 'preset-name';
        nameSpan.textContent = preset.name || preset.id;

        var tagSpan = document.createElement('span');
        tagSpan.className = 'preset-tag';
        tagSpan.textContent =
          preset.category === 'flowchart' ? '结构' : preset.category === 'arrow' ? '箭头' : '图表';

        meta.appendChild(nameSpan);
        meta.appendChild(tagSpan);
        card.appendChild(thumb);
        card.appendChild(meta);

        card.addEventListener('click', function () {
          loadPreset(preset.id);
        });

        dom.presetList.appendChild(card);
      });
    }

    var editorPanel = PPTStudio.createEditorPanel(dom.inspectorBody, {
      onStateChange: function (mutator, opts) {
        opts = opts || {};
        if (opts.recordHistory) {
          pushHistorySnapshot();
        }
        mutator(appState.assetState);
        renderCanvas();
        if (opts.rebuildInspector) {
          editorPanel.render(appState.assetState);
        }
      }
    });

    function loadPreset(presetId) {
      var found = presets.find(function (p) {
        return p.id === presetId;
      });
      if (!found) return;
      if (appState.currentPresetId !== presetId) {
        pushHistorySnapshot();
      }
      appState.currentPresetId = found.id;
      appState.assetState = buildStateFromPreset(found);
      appState.isAutoFit = true;

      renderCategoryNavs();
      renderPresetGallery();
      editorPanel.render(appState.assetState);
      renderCanvas();
    }

    function selectCategory(catId, switchActivePreset) {
      appState.activeFilterCategory = catId;
      if (switchActivePreset && catId !== 'all' && appState.assetState.category !== catId) {
        var firstInCat = presets.find(function (p) {
          return p.category === catId;
        });
        if (firstInCat) {
          loadPreset(firstInCat.id);
          return;
        }
      }
      renderCategoryNavs();
      renderPresetGallery();
    }

    // Search filter events
    if (dom.presetSearch) {
      dom.presetSearch.addEventListener('input', function (e) {
        appState.searchQuery = e.target.value || '';
        if (dom.btnClearSearch) {
          dom.btnClearSearch.classList.toggle('hidden', !appState.searchQuery);
        }
        renderPresetGallery();
      });
    }
    if (dom.btnClearSearch) {
      dom.btnClearSearch.addEventListener('click', function () {
        appState.searchQuery = '';
        if (dom.presetSearch) dom.presetSearch.value = '';
        dom.btnClearSearch.classList.add('hidden');
        renderPresetGallery();
      });
    }

    // Inspector quick jump pills
    if (dom.jumpContentBtn) {
      dom.jumpContentBtn.addEventListener('click', function () {
        dom.jumpContentBtn.classList.add('active');
        if (dom.jumpStyleBtn) dom.jumpStyleBtn.classList.remove('active');
        editorPanel.expandAndFocus('section-content');
      });
    }
    if (dom.jumpStyleBtn) {
      dom.jumpStyleBtn.addEventListener('click', function () {
        dom.jumpStyleBtn.classList.add('active');
        if (dom.jumpContentBtn) dom.jumpContentBtn.classList.remove('active');
        editorPanel.expandAndFocus('section-style');
      });
    }

    // Zoom & Pan controls
    if (dom.btnZoomOut) {
      dom.btnZoomOut.addEventListener('click', function () {
        setZoom(appState.zoom - 0.15);
      });
    }
    if (dom.btnZoomIn) {
      dom.btnZoomIn.addEventListener('click', function () {
        setZoom(appState.zoom + 0.15);
      });
    }
    if (dom.btnZoomFit) {
      dom.btnZoomFit.addEventListener('click', fitToCanvas);
    }

    if (dom.canvasStage) {
      var dragState = null;
      dom.canvasStage.addEventListener('mousedown', function (e) {
        if (e.button !== 0) return;
        dragState = {
          startX: e.clientX,
          startY: e.clientY,
          origPanX: appState.panX,
          origPanY: appState.panY
        };
        dom.canvasStage.classList.add('panning');
      });
      global.addEventListener('mousemove', function (e) {
        if (!dragState) return;
        appState.isAutoFit = false;
        appState.panX = dragState.origPanX + (e.clientX - dragState.startX);
        appState.panY = dragState.origPanY + (e.clientY - dragState.startY);
        updateTransform();
      });
      global.addEventListener('mouseup', function () {
        if (!dragState) return;
        dragState = null;
        dom.canvasStage.classList.remove('panning');
      });
      dom.canvasStage.addEventListener(
        'wheel',
        function (e) {
          e.preventDefault();
          var delta = e.deltaY < 0 ? 0.08 : -0.08;
          setZoom(appState.zoom + delta);
        },
        { passive: false }
      );
      dom.canvasStage.addEventListener('dblclick', function () {
        fitToCanvas();
      });
    }

    global.addEventListener('resize', function () {
      if (appState.isAutoFit) {
        fitToCanvas();
      }
    });

    // Undo & Reset
    function performUndo() {
      if (appState.history.length === 0) return;
      appState.assetState = appState.history.pop();
      appState.currentPresetId = appState.assetState.presetId || appState.currentPresetId;
      updateUndoButton();
      renderCategoryNavs();
      renderPresetGallery();
      editorPanel.render(appState.assetState);
      renderCanvas();
      showToast('已撤销上一步操作', 'info');
    }

    if (dom.btnUndo) {
      dom.btnUndo.addEventListener('click', performUndo);
    }

    if (dom.btnReset) {
      dom.btnReset.addEventListener('click', function () {
        var found = presets.find(function (p) {
          return p.id === appState.currentPresetId;
        }) || presets[0];
        if (!found) return;
        pushHistorySnapshot();
        appState.assetState = buildStateFromPreset(found);
        appState.isAutoFit = true;
        editorPanel.render(appState.assetState);
        renderCanvas();
        showToast('已重置当前模板默认内容与样式', 'info');
      });
    }

    // Checkerboard toggle
    if (dom.btnToggleChecker && dom.canvasStage) {
      dom.btnToggleChecker.addEventListener('click', function () {
        appState.checkerEnabled = !appState.checkerEnabled;
        dom.canvasStage.classList.toggle('checker-enabled', appState.checkerEnabled);
        dom.btnToggleChecker.classList.toggle('active', appState.checkerEnabled);
        dom.btnToggleChecker.setAttribute('aria-pressed', String(appState.checkerEnabled));
      });
    }

    // Export actions
    function getExportFilenameBase() {
      return (
        appState.assetState.title ||
        appState.assetState.label ||
        appState.assetState.presetName ||
        'ppt-asset'
      );
    }

    function getExportScale() {
      return dom.exportScaleSelect ? Number(dom.exportScaleSelect.value) || 2 : 2;
    }

    if (dom.btnExportSvg) {
      dom.btnExportSvg.addEventListener('click', function () {
        var client = PPTStudio.exportClient;
        if (!client || !appState.lastRendered.svg) return;
        dom.btnExportSvg.disabled = true;
        client
          .saveSvg(getExportFilenameBase(), appState.lastRendered.svg)
          .then(function (res) {
            if (res && res.cancelled) return;
            if (res && res.ok === false) {
              showToast('导出 SVG 失败：' + (res.error || '未知错误'), 'error');
            } else {
              showToast('SVG 矢量图已导出（可直接拖入 PPT 取消组合编辑）', 'success');
            }
          })
          .catch(function (err) {
            showToast('导出 SVG 失败：' + (err && err.message ? err.message : err), 'error');
          })
          .finally(function () {
            dom.btnExportSvg.disabled = false;
          });
      });
    }

    if (dom.btnExportPng) {
      dom.btnExportPng.addEventListener('click', function () {
        var client = PPTStudio.exportClient;
        if (!client || !appState.lastRendered.svg) return;
        var scale = getExportScale();
        dom.btnExportPng.disabled = true;
        client
          .savePng(
            getExportFilenameBase(),
            appState.lastRendered.svg,
            appState.lastRendered.width,
            appState.lastRendered.height,
            scale
          )
          .then(function (res) {
            if (res && res.cancelled) return;
            if (res && res.ok === false) {
              showToast('导出 PNG 失败：' + (res.error || '未知错误'), 'error');
            } else {
              showToast('已导出 ' + scale + 'x 高清透明 PNG 图片', 'success');
            }
          })
          .catch(function (err) {
            showToast('导出 PNG 失败：' + (err && err.message ? err.message : err), 'error');
          })
          .finally(function () {
            dom.btnExportPng.disabled = false;
          });
      });
    }

    if (dom.btnCopyPng) {
      dom.btnCopyPng.addEventListener('click', function () {
        var client = PPTStudio.exportClient;
        if (!client || !appState.lastRendered.svg) return;
        var scale = getExportScale();
        dom.btnCopyPng.disabled = true;
        client
          .copyPngToClipboard({
            svg: appState.lastRendered.svg,
            width: appState.lastRendered.width,
            height: appState.lastRendered.height,
            scale: scale
          })
          .then(function (res) {
            if (res && res.ok === false) {
              showToast('复制到剪贴板失败：' + (res.error || '请检查权限'), 'error');
            } else if (res && res.method === 'preview-only') {
              showToast('已生成 ' + scale + 'x 透明 PNG（桌面版可直接 Ctrl+V 粘贴到 PPT）', 'info');
            } else {
              showToast('已复制 ' + scale + 'x 透明 PNG，去 PPT 按 Ctrl+V 直接粘贴！', 'success');
            }
          })
          .catch(function (err) {
            showToast('复制失败：' + (err && err.message ? err.message : err), 'error');
          })
          .finally(function () {
            dom.btnCopyPng.disabled = false;
          });
      });
    }

    // Keyboard shortcuts
    global.addEventListener('keydown', function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      var isEditing = tag === 'input' || tag === 'textarea' || tag === 'select';
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !isEditing) {
        e.preventDefault();
        performUndo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        setZoom(appState.zoom + 0.15);
      } else if ((e.ctrlKey || e.metaKey) && e.key === '-') {
        e.preventDefault();
        setZoom(appState.zoom - 0.15);
      } else if ((e.ctrlKey || e.metaKey) && e.key === '0') {
        e.preventDefault();
        fitToCanvas();
      }
    });

    // Expose debug/test helper on PPTStudio
    PPTStudio.app = {
      getState: function () {
        return deepClone(appState.assetState);
      },
      getLastRendered: function () {
        return deepClone(appState.lastRendered);
      },
      loadPreset: loadPreset,
      fitToCanvas: fitToCanvas
    };

    // Initial render
    renderCategoryNavs();
    renderPresetGallery();
    editorPanel.render(appState.assetState);
    renderCanvas();
    updateUndoButton();

    global.__PPTStudioReady = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})(window);
