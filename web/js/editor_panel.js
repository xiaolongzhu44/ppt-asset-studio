(function (global) {
  'use strict';

  var PPTStudio = (global.PPTStudio = global.PPTStudio || {});

  var SUBTYPE_LABELS = {
    flowchart: [
      { id: 'horizontal_steps', name: '横向步骤流' },
      { id: 'vertical_timeline', name: '纵向时间轴' },
      { id: 'cycle_loop', name: '环形闭环' },
      { id: 'pyramid_funnel', name: '金字塔/漏斗' },
      { id: 'matrix_2x2', name: '四象限矩阵' },
      { id: 'compare_split', name: '双栏对比' },
      { id: 'org_tree', name: '层级结构树' }
    ],
    arrow: [
      { id: 'curved_arc', name: '弧形曲线' },
      { id: 'stepped_growth', name: '阶梯增长' },
      { id: 'bidirectional', name: '双向交互' },
      { id: 'loop_cycle', name: '循环反馈' },
      { id: 'ribbon_chevron', name: '渐变丝带' },
      { id: 'bracket_callout', name: '大括号标注' },
      { id: 'dashed_pointer', name: '虚线批注' }
    ],
    chart: [
      { id: 'bar', name: '柱状图' },
      { id: 'line_area', name: '折线面积图' },
      { id: 'donut', name: '环形占比图' },
      { id: 'radar', name: '雷达图' },
      { id: 'waterfall', name: '瀑布图' },
      { id: 'kpi_progress', name: 'KPI 进度' }
    ]
  };

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var val = attrs[key];
        if (val === undefined || val === null) return;
        if (key === 'className') {
          node.className = val;
        } else if (key === 'textContent') {
          node.textContent = val;
        } else if (key === 'checked' || key === 'disabled' || key === 'value' || key === 'selected') {
          node[key] = val;
        } else if (key.indexOf('on') === 0 && typeof val === 'function') {
          node.addEventListener(key.slice(2).toLowerCase(), val);
        } else {
          node.setAttribute(key, String(val));
        }
      });
    }
    if (children) {
      var list = Array.isArray(children) ? children : [children];
      list.forEach(function (child) {
        if (child === null || child === undefined) return;
        if (typeof child === 'string') {
          node.appendChild(document.createTextNode(child));
        } else {
          node.appendChild(child);
        }
      });
    }
    return node;
  }

  function createCollapsibleSection(id, title, isCollapsed, onToggle, bodyChildren) {
    var section = el('section', {
      id: id,
      className: 'inspector-section' + (isCollapsed ? ' collapsed' : '')
    });

    var chevronSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    chevronSvg.setAttribute('viewBox', '0 0 16 16');
    chevronSvg.setAttribute('width', '14');
    chevronSvg.setAttribute('height', '14');
    chevronSvg.setAttribute('fill', 'none');
    chevronSvg.setAttribute('stroke', 'currentColor');
    chevronSvg.setAttribute('stroke-width', '1.8');
    chevronSvg.setAttribute('stroke-linecap', 'round');
    chevronSvg.setAttribute('stroke-linejoin', 'round');
    chevronSvg.setAttribute('class', 'section-chevron');
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M4 6L8 10L12 6');
    chevronSvg.appendChild(path);

    var headerBtn = el(
      'button',
      {
        type: 'button',
        className: 'section-header',
        'aria-expanded': String(!isCollapsed),
        onClick: function () {
          var next = !section.classList.contains('collapsed');
          section.classList.toggle('collapsed', next);
          headerBtn.setAttribute('aria-expanded', String(!next));
          if (onToggle) onToggle(next);
        }
      },
      [
        el('span', { className: 'section-header-left' }, [
          el('span', { className: 'section-dot' }),
          el('span', { textContent: title })
        ]),
        chevronSvg
      ]
    );

    var content = el('div', { className: 'section-content' }, bodyChildren);
    section.appendChild(headerBtn);
    section.appendChild(content);
    return section;
  }

  function createSubtypeSwitcher(category, currentSubType, onSelect) {
    var options = SUBTYPE_LABELS[category] || [];
    if (!options.length) return null;

    var grid = el('div', { className: 'subtype-grid' });
    options.forEach(function (opt) {
      var btn = el('button', {
        type: 'button',
        className: 'subtype-btn' + (currentSubType === opt.id ? ' active' : ''),
        textContent: opt.name,
        'data-subtype': opt.id,
        onClick: function () {
          onSelect(opt.id);
        }
      });
      grid.appendChild(btn);
    });

    return el('div', { className: 'field-group' }, [
      el('div', { className: 'field-label', textContent: '布局与样式类型' }),
      grid
    ]);
  }

  function createTextField(labelText, value, placeholder, dataField, onInput) {
    var input = el('input', {
      type: 'text',
      className: 'text-input',
      value: value || '',
      placeholder: placeholder || '',
      'data-field': dataField,
      onInput: function (e) {
        onInput(e.target.value);
      }
    });
    return el('div', { className: 'field-group' }, [
      el('label', { className: 'field-label', textContent: labelText }),
      input
    ]);
  }

  function createRangeField(labelText, value, min, max, step, suffix, dataField, onInput) {
    var numVal = value !== undefined && value !== null ? Number(value) : min;
    var badge = el('span', {
      className: 'field-value-badge',
      textContent: String(numVal) + (suffix || '')
    });
    var slider = el('input', {
      type: 'range',
      className: 'range-input',
      min: min,
      max: max,
      step: step,
      value: numVal,
      'data-field': dataField,
      onInput: function (e) {
        var v = Number(e.target.value);
        badge.textContent = String(v) + (suffix || '');
        onInput(v);
      }
    });
    return el('div', { className: 'field-group' }, [
      el('div', { className: 'field-label' }, [
        el('span', { textContent: labelText }),
        badge
      ]),
      slider
    ]);
  }

  function createToggleItem(labelText, checked, dataField, onChange) {
    var checkbox = el('input', {
      type: 'checkbox',
      checked: Boolean(checked),
      'data-field': dataField,
      onChange: function (e) {
        onChange(Boolean(e.target.checked));
      }
    });
    return el('label', { className: 'toggle-item' }, [
      el('span', { textContent: labelText }),
      checkbox
    ]);
  }

  function createSelectField(labelText, value, options, dataField, onChange) {
    var select = el('select', {
      className: 'select-input',
      'data-field': dataField,
      onChange: function (e) {
        onChange(e.target.value);
      }
    });
    options.forEach(function (opt) {
      select.appendChild(
        el('option', {
          value: opt.value,
          textContent: opt.label,
          selected: opt.value === value
        })
      );
    });
    return el('div', { className: 'field-group' }, [
      el('label', { className: 'field-label', textContent: labelText }),
      select
    ]);
  }

  function createEditorPanel(container, callbacks) {
    var collapsedState = {
      content: false,
      style: false
    };

    function emitChange(mutator, opts) {
      if (callbacks && typeof callbacks.onStateChange === 'function') {
        callbacks.onStateChange(mutator, opts || { rebuildInspector: false });
      }
    }

    function buildFlowchartContent(state) {
      var children = [];

      var switcher = createSubtypeSwitcher('flowchart', state.subType, function (nextSubType) {
        emitChange(
          function (s) {
            s.subType = nextSubType;
          },
          { rebuildInspector: true, recordHistory: true }
        );
      });
      if (switcher) children.push(switcher);

      children.push(
        createTextField('主标题', state.title, '输入流程图标题...', 'title', function (val) {
          emitChange(function (s) {
            s.title = val;
          });
        })
      );
      children.push(
        createTextField('副标题', state.subtitle, '输入补充说明（可选）...', 'subtitle', function (val) {
          emitChange(function (s) {
            s.subtitle = val;
          });
        })
      );

      children.push(
        el('div', { className: 'toggle-grid' }, [
          createToggleItem('显示编号', state.showNumbers !== false, 'showNumbers', function (checked) {
            emitChange(
              function (s) {
                s.showNumbers = checked;
              },
              { recordHistory: true }
            );
          })
        ])
      );

      var nodes = Array.isArray(state.nodes) ? state.nodes : [];
      var stack = el('div', { className: 'items-stack', id: 'flowchart-nodes-list' });

      nodes.forEach(function (node, idx) {
        var card = el('div', { className: 'node-card', 'data-node-index': idx });
        var head = el('div', { className: 'node-card-head' }, [
          el('span', { className: 'node-index-badge', textContent: '节点 #' + (idx + 1) }),
          el('div', { className: 'node-actions' }, [
            el('button', {
              type: 'button',
              className: 'icon-btn',
              title: '上移',
              textContent: '↑',
              disabled: idx === 0,
              onClick: function () {
                emitChange(
                  function (s) {
                    var arr = s.nodes;
                    var tmp = arr[idx - 1];
                    arr[idx - 1] = arr[idx];
                    arr[idx] = tmp;
                  },
                  { rebuildInspector: true, recordHistory: true }
                );
              }
            }),
            el('button', {
              type: 'button',
              className: 'icon-btn',
              title: '下移',
              textContent: '↓',
              disabled: idx === nodes.length - 1,
              onClick: function () {
                emitChange(
                  function (s) {
                    var arr = s.nodes;
                    var tmp = arr[idx + 1];
                    arr[idx + 1] = arr[idx];
                    arr[idx] = tmp;
                  },
                  { rebuildInspector: true, recordHistory: true }
                );
              }
            }),
            el('button', {
              type: 'button',
              className: 'icon-btn danger',
              title: '删除节点',
              textContent: '×',
              disabled: nodes.length <= 1,
              onClick: function () {
                emitChange(
                  function (s) {
                    s.nodes.splice(idx, 1);
                  },
                  { rebuildInspector: true, recordHistory: true }
                );
              }
            })
          ])
        ]);

        var rowTop = el('div', { className: 'field-row' }, [
          el('input', {
            type: 'text',
            className: 'text-input',
            value: node.label || '',
            placeholder: '节点名称',
            'data-node-field': 'label',
            onInput: function (e) {
              var v = e.target.value;
              emitChange(function (s) {
                if (s.nodes[idx]) s.nodes[idx].label = v;
              });
            }
          }),
          el('input', {
            type: 'text',
            className: 'text-input',
            value: node.tag || '',
            placeholder: '标签 / 阶段',
            'data-node-field': 'tag',
            onInput: function (e) {
              var v = e.target.value;
              emitChange(function (s) {
                if (s.nodes[idx]) s.nodes[idx].tag = v;
              });
            }
          })
        ]);

        var descInput = el('input', {
          type: 'text',
          className: 'text-input',
          value: node.desc || '',
          placeholder: '节点详细描述...',
          'data-node-field': 'desc',
          onInput: function (e) {
            var v = e.target.value;
            emitChange(function (s) {
              if (s.nodes[idx]) s.nodes[idx].desc = v;
            });
          }
        });

        card.appendChild(head);
        card.appendChild(rowTop);
        card.appendChild(descInput);
        stack.appendChild(card);
      });

      var listHeader = el('div', { className: 'list-header-row' }, [
        el('span', { className: 'field-label', textContent: '流程节点列表 (' + nodes.length + ')' }),
        el('button', {
          id: 'btn-add-node',
          type: 'button',
          className: 'add-item-btn',
          textContent: '+ 添加节点',
          onClick: function () {
            emitChange(
              function (s) {
                if (!Array.isArray(s.nodes)) s.nodes = [];
                var n = s.nodes.length + 1;
                s.nodes.push({
                  label: '新增步骤 ' + n,
                  desc: '补充该阶段核心要点',
                  tag: 'Step ' + n
                });
              },
              { rebuildInspector: true, recordHistory: true }
            );
          }
        })
      ]);

      children.push(listHeader);
      children.push(stack);
      return children;
    }

    function buildArrowContent(state) {
      var children = [];

      var switcher = createSubtypeSwitcher('arrow', state.subType, function (nextSubType) {
        emitChange(
          function (s) {
            s.subType = nextSubType;
          },
          { rebuildInspector: true, recordHistory: true }
        );
      });
      if (switcher) children.push(switcher);

      children.push(
        createTextField('主标注文字', state.label, '例如：核心突破 / 增长飞轮', 'label', function (val) {
          emitChange(function (s) {
            s.label = val;
          });
        })
      );

      children.push(
        createTextField('副标注说明', state.subLabel, '补充描述或数据指标...', 'subLabel', function (val) {
          emitChange(function (s) {
            s.subLabel = val;
          });
        })
      );

      children.push(
        el('div', { className: 'field-row' }, [
          createSelectField(
            '指向方向',
            state.direction || 'right',
            [
              { value: 'right', label: '向右 →' },
              { value: 'left', label: '向左 ←' },
              { value: 'up', label: '向上 ↑' },
              { value: 'down', label: '向下 ↓' }
            ],
            'direction',
            function (val) {
              emitChange(
                function (s) {
                  s.direction = val;
                },
                { recordHistory: true }
              );
            }
          ),
          createSelectField(
            '箭头端样式',
            state.headStyle || 'classic',
            [
              { value: 'classic', label: '经典箭头' },
              { value: 'stealth', label: '锐角燕尾' },
              { value: 'triangle', label: '实心三角' },
              { value: 'rounded', label: '圆润箭头' }
            ],
            'headStyle',
            function (val) {
              emitChange(
                function (s) {
                  s.headStyle = val;
                },
                { recordHistory: true }
              );
            }
          )
        ])
      );

      children.push(
        createRangeField(
          '弯曲弧度',
          state.curvature !== undefined ? state.curvature : 35,
          -100,
          100,
          1,
          '',
          'curvature',
          function (val) {
            emitChange(function (s) {
              s.curvature = val;
            });
          }
        )
      );

      children.push(
        createRangeField(
          '线条粗细',
          state.strokeWidth !== undefined ? state.strokeWidth : 6,
          2,
          24,
          1,
          'px',
          'strokeWidth',
          function (val) {
            emitChange(function (s) {
              s.strokeWidth = val;
            });
          }
        )
      );

      children.push(
        el('div', { className: 'toggle-grid' }, [
          createToggleItem('虚线路径', Boolean(state.dashed), 'dashed', function (checked) {
            emitChange(
              function (s) {
                s.dashed = checked;
              },
              { recordHistory: true }
            );
          }),
          createToggleItem('渐变填充', state.useGradient !== false, 'useGradient', function (checked) {
            emitChange(
              function (s) {
                s.useGradient = checked;
              },
              { recordHistory: true }
            );
          })
        ])
      );

      return children;
    }

    function buildChartContent(state) {
      var children = [];

      var switcher = createSubtypeSwitcher('chart', state.subType, function (nextSubType) {
        emitChange(
          function (s) {
            s.subType = nextSubType;
          },
          { rebuildInspector: true, recordHistory: true }
        );
      });
      if (switcher) children.push(switcher);

      children.push(
        createTextField('图表主标题', state.title, '输入图表标题...', 'title', function (val) {
          emitChange(function (s) {
            s.title = val;
          });
        })
      );

      children.push(
        createTextField('副标题', state.subtitle, '数据来源或时间范围...', 'subtitle', function (val) {
          emitChange(function (s) {
            s.subtitle = val;
          });
        })
      );

      children.push(
        el('div', { className: 'field-row' }, [
          createTextField('系列名称', state.seriesName, '如：营收额', 'seriesName', function (val) {
            emitChange(function (s) {
              s.seriesName = val;
            });
          }),
          createTextField('数值单位', state.unit, '如：万元 / %', 'unit', function (val) {
            emitChange(function (s) {
              s.unit = val;
            });
          })
        ])
      );

      children.push(
        el('div', { className: 'toggle-grid' }, [
          createToggleItem('显示数值', state.showValues !== false, 'showValues', function (checked) {
            emitChange(
              function (s) {
                s.showValues = checked;
              },
              { recordHistory: true }
            );
          }),
          createToggleItem('显示图例', state.showLegend !== false, 'showLegend', function (checked) {
            emitChange(
              function (s) {
                s.showLegend = checked;
              },
              { recordHistory: true }
            );
          }),
          createToggleItem('显示网格', state.showGrid !== false, 'showGrid', function (checked) {
            emitChange(
              function (s) {
                s.showGrid = checked;
              },
              { recordHistory: true }
            );
          }),
          createToggleItem('平滑曲线', state.smooth !== false, 'smooth', function (checked) {
            emitChange(
              function (s) {
                s.smooth = checked;
              },
              { recordHistory: true }
            );
          })
        ])
      );

      var rows = Array.isArray(state.data) ? state.data : [];
      var tableList = el('div', { className: 'data-table-list', id: 'chart-data-list' });

      rows.forEach(function (row, idx) {
        var rowCard = el('div', { className: 'data-row-card', 'data-row-index': idx }, [
          el('input', {
            type: 'text',
            className: 'text-input',
            value: row.label || '',
            placeholder: '项目名称',
            'data-row-field': 'label',
            onInput: function (e) {
              var v = e.target.value;
              emitChange(function (s) {
                if (s.data[idx]) s.data[idx].label = v;
              });
            }
          }),
          el('input', {
            type: 'number',
            className: 'number-input',
            value: row.value !== undefined ? row.value : 0,
            step: 'any',
            'data-row-field': 'value',
            onInput: function (e) {
              var num = parseFloat(e.target.value);
              emitChange(function (s) {
                if (s.data[idx]) s.data[idx].value = isNaN(num) ? 0 : num;
              });
            }
          }),
          el('label', { className: 'highlight-check-label', title: '高亮该数据项' }, [
            el('input', {
              type: 'checkbox',
              checked: Boolean(row.highlight),
              'data-row-field': 'highlight',
              onChange: function (e) {
                var checked = Boolean(e.target.checked);
                emitChange(
                  function (s) {
                    if (s.data[idx]) s.data[idx].highlight = checked;
                  },
                  { recordHistory: true }
                );
              }
            }),
            el('span', { textContent: '高亮' })
          ]),
          el('button', {
            type: 'button',
            className: 'icon-btn danger',
            title: '删除数据行',
            textContent: '×',
            disabled: rows.length <= 1,
            onClick: function () {
              emitChange(
                function (s) {
                  s.data.splice(idx, 1);
                },
                { rebuildInspector: true, recordHistory: true }
              );
            }
          })
        ]);
        tableList.appendChild(rowCard);
      });

      children.push(
        el('div', { className: 'list-header-row' }, [
          el('span', { className: 'field-label', textContent: '数据明细表 (' + rows.length + ')' }),
          el('button', {
            id: 'btn-add-data-row',
            type: 'button',
            className: 'add-item-btn',
            textContent: '+ 添加数据行',
            onClick: function () {
              emitChange(
                function (s) {
                  if (!Array.isArray(s.data)) s.data = [];
                  var n = s.data.length + 1;
                  s.data.push({
                    label: '新指标 ' + n,
                    value: Math.round(35 + n * 12),
                    highlight: false
                  });
                },
                { rebuildInspector: true, recordHistory: true }
              );
            }
          })
        ])
      );
      children.push(tableList);
      return children;
    }

    function buildStyleContent(state) {
      var children = [];
      var themes = Array.isArray(PPTStudio.THEMES) ? PPTStudio.THEMES : [];
      var activeThemeObj =
        typeof PPTStudio.getTheme === 'function'
          ? PPTStudio.getTheme(state.themeId, state.customPrimary || undefined)
          : null;

      var swatchGrid = el('div', { className: 'theme-swatches', id: 'theme-swatches-grid' });
      themes.forEach(function (theme) {
        var isActive = state.themeId === theme.id;
        var colors = Array.isArray(theme.palette) && theme.palette.length
          ? theme.palette.slice(0, 4)
          : [theme.primary, theme.secondary, theme.accent].filter(Boolean);

        var dots = el(
          'span',
          { className: 'swatch-dots' },
          colors.map(function (c) {
            return el('span', {
              className: 'swatch-dot',
              style: 'background-color:' + c
            });
          })
        );

        var btn = el(
          'button',
          {
            type: 'button',
            className: 'theme-swatch-btn' + (isActive ? ' active' : ''),
            'data-theme-id': theme.id,
            onClick: function () {
              emitChange(
                function (s) {
                  s.themeId = theme.id;
                },
                { rebuildInspector: true, recordHistory: true }
              );
            }
          },
          [dots, el('span', { className: 'swatch-name', textContent: theme.name || theme.id })]
        );
        swatchGrid.appendChild(btn);
      });

      children.push(
        el('div', { className: 'field-group' }, [
          el('div', { className: 'field-label', textContent: 'PPT 主题配色方案' }),
          swatchGrid
        ])
      );

      var pickerValue =
        state.customPrimary ||
        (activeThemeObj && activeThemeObj.primary) ||
        '#4f46e5';

      var colorInput = el('input', {
        id: 'input-custom-primary',
        type: 'color',
        className: 'color-picker-input',
        value: pickerValue,
        title: '自定义主题主色',
        onInput: function (e) {
          var color = e.target.value;
          emitChange(function (s) {
            s.customPrimary = color;
          });
        }
      });

      var resetColorBtn = el('button', {
        id: 'btn-clear-custom-color',
        type: 'button',
        className: 'mini-btn',
        textContent: '恢复默认',
        onClick: function () {
          emitChange(
            function (s) {
              s.customPrimary = '';
            },
            { rebuildInspector: true, recordHistory: true }
          );
        }
      });

      children.push(
        el('div', { className: 'custom-color-row' }, [
          el('span', { className: 'field-label', textContent: '自定义主色' }),
          el('div', { className: 'custom-color-controls' }, [colorInput, resetColorBtn])
        ])
      );

      children.push(
        el('div', { className: 'toggle-grid' }, [
          createToggleItem('透明背景', state.transparentBg !== false, 'transparentBg', function (checked) {
            emitChange(
              function (s) {
                s.transparentBg = checked;
              },
              { recordHistory: true }
            );
          }),
          createToggleItem('柔和阴影', state.showShadow !== false, 'showShadow', function (checked) {
            emitChange(
              function (s) {
                s.showShadow = checked;
              },
              { recordHistory: true }
            );
          })
        ])
      );

      children.push(
        createRangeField(
          '卡片圆角',
          state.cornerRadius !== undefined ? state.cornerRadius : 14,
          0,
          28,
          1,
          'px',
          'cornerRadius',
          function (val) {
            emitChange(function (s) {
              s.cornerRadius = val;
            });
          }
        )
      );

      children.push(
        createRangeField(
          '字体缩放',
          state.fontScale !== undefined ? state.fontScale : 1,
          0.75,
          1.4,
          0.05,
          'x',
          'fontScale',
          function (val) {
            emitChange(function (s) {
              s.fontScale = val;
            });
          }
        )
      );

      return children;
    }

    function render(state) {
      if (!container || !state) return;
      var scrollTop = container.scrollTop;
      container.innerHTML = '';

      var contentChildren = [];
      if (state.category === 'flowchart') {
        contentChildren = buildFlowchartContent(state);
      } else if (state.category === 'arrow') {
        contentChildren = buildArrowContent(state);
      } else if (state.category === 'chart') {
        contentChildren = buildChartContent(state);
      } else {
        contentChildren = buildFlowchartContent(state);
      }

      var contentSection = createCollapsibleSection(
        'section-content',
        '内容数据',
        collapsedState.content,
        function (next) {
          collapsedState.content = next;
        },
        contentChildren
      );

      var styleSection = createCollapsibleSection(
        'section-style',
        '视觉样式',
        collapsedState.style,
        function (next) {
          collapsedState.style = next;
        },
        buildStyleContent(state)
      );

      container.appendChild(contentSection);
      container.appendChild(styleSection);
      container.scrollTop = scrollTop;
    }

    function expandAndFocus(sectionId) {
      var target = container.querySelector('#' + sectionId);
      if (!target) return;
      if (target.classList.contains('collapsed')) {
        target.classList.remove('collapsed');
        var btn = target.querySelector('.section-header');
        if (btn) btn.setAttribute('aria-expanded', 'true');
        if (sectionId === 'section-content') collapsedState.content = false;
        if (sectionId === 'section-style') collapsedState.style = false;
      }
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    return {
      render: render,
      expandAndFocus: expandAndFocus
    };
  }

  PPTStudio.createEditorPanel = createEditorPanel;
})(window);
