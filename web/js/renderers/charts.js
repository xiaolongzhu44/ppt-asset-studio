(function (global) {
  "use strict";

  var PPTStudio = global.PPTStudio = global.PPTStudio || {};

  function getUtils() {
    return PPTStudio.svgUtils;
  }

  function cardSurfaceFill(theme) {
    return theme.isDark ? theme.surface : "#FFFFFF";
  }

  function normalizeData(data) {
    if (!Array.isArray(data)) return [];
    var out = [];
    for (var i = 0; i < data.length; i++) {
      var d = data[i] || {};
      var val = Number(d.value);
      out.push({
        label: d.label !== undefined && d.label !== null ? String(d.label) : "项目 " + (i + 1),
        value: Number.isFinite(val) ? val : 0,
        highlight: Boolean(d.highlight),
        isTotal: Boolean(d.isTotal)
      });
    }
    return out;
  }

  function renderEmptyState(width, height, theme, u) {
    var cx = width / 2;
    var cy = height / 2 + 10;
    return [
      u.roundedRect(cx - 180, cy - 60, 360, 120, 16, {
        fill: cardSurfaceFill(theme),
        stroke: theme.border,
        "stroke-width": "1.5",
        "stroke-dasharray": "6 5"
      }),
      u.renderTextLines(["暂无图表数据"], cx, cy - 4, 22, {
        fill: theme.text,
        "font-size": "18",
        "font-weight": "700",
        "text-anchor": "middle"
      }),
      u.renderTextLines(["请在右侧数据表中添加至少 1 行指标"], cx, cy + 24, 18, {
        fill: theme.mutedText,
        "font-size": "13",
        "text-anchor": "middle"
      })
    ].join("");
  }

  function renderTopLegend(xRight, y, items, theme, scale, u) {
    if (!items || !items.length) return "";
    var parts = [];
    var curX = xRight;
    var fontSize = Math.round(11.5 * scale);
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      var tw = u.measureText(it.label, fontSize);
      var itemW = tw + 22;
      curX -= itemW;
      parts.push('<circle cx="' + u.fmt(curX + 6) + '" cy="' + u.fmt(y - 4) + '" r="4.5" fill="' + u.esc(it.color) + '"/>');
      parts.push(u.renderTextLines([it.label], curX + 16, y, 16, {
        fill: theme.mutedText,
        "font-size": u.fmt(fontSize),
        "font-weight": "600"
      }));
      curX -= 16;
    }
    return parts.join("");
  }

  function renderBarChart(data, width, height, startY, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var padL = 78;
    var padR = 46;
    var padB = 64;
    var plotX = padL;
    var plotY = startY + 28;
    var plotW = width - padL - padR;
    var plotH = height - plotY - padB;

    var vals = data.map(function (d) { return d.value; });
    var minV = Math.min(0, Math.min.apply(null, vals));
    var maxV = Math.max(0, Math.max.apply(null, vals));
    var tickInfo = u.niceTicks(minV, maxV, 5);
    var span = Math.max(1e-6, tickInfo.max - tickInfo.min);

    function yFor(v) {
      return plotY + plotH - ((v - tickInfo.min) / span) * plotH;
    }

    var yZero = yFor(0);
    var parts = [];

    if (cfg.showLegend) {
      var hasHighlight = data.some(function (d) { return d.highlight; });
      var legendItems = [{ color: theme.primary, label: cfg.seriesName || "数值" }];
      if (hasHighlight) {
        legendItems.push({ color: theme.accent, label: "重点突出" });
      }
      parts.push(renderTopLegend(width - padR, startY + 8, legendItems, theme, scale, u));
    }

    // Gridlines and Y ticks
    var tickFontSize = Math.round(11.5 * scale);
    for (var t = 0; t < tickInfo.ticks.length; t++) {
      var tv = tickInfo.ticks[t];
      var ty = yFor(tv);
      if (cfg.showGrid) {
        parts.push('<line x1="' + u.fmt(plotX) + '" y1="' + u.fmt(ty) + '" x2="' + u.fmt(plotX + plotW) + '" y2="' + u.fmt(ty) + '" stroke="' + u.esc(theme.border) + '" stroke-width="1"' + (tv !== 0 ? ' stroke-dasharray="4 4"' : '') + "/>");
      }
      parts.push(u.renderTextLines([u.formatNumber(tv)], plotX - 12, ty + 4, 14, {
        fill: theme.mutedText,
        "font-size": u.fmt(tickFontSize),
        "text-anchor": "end"
      }));
    }

    // Zero baseline
    parts.push('<line x1="' + u.fmt(plotX) + '" y1="' + u.fmt(yZero) + '" x2="' + u.fmt(plotX + plotW) + '" y2="' + u.fmt(yZero) + '" stroke="' + u.esc(theme.mutedText) + '" stroke-opacity="0.45" stroke-width="1.4"/>');

    var n = data.length;
    var stepW = plotW / n;
    var barW = u.clamp(stepW * 0.52, 18, 72);
    var hasAnyHighlight = data.some(function (d) { return d.highlight; });

    for (var i = 0; i < n; i++) {
      var item = data[i];
      var cx = plotX + stepW * (i + 0.5);
      var bx = cx - barW / 2;
      var yVal = yFor(item.value);
      var barTop = Math.min(yVal, yZero);
      var barH = Math.max(2, Math.abs(yZero - yVal));

      var fill;
      if (item.highlight) {
        fill = theme.accent;
      } else if (hasAnyHighlight) {
        fill = u.hexToRgba(theme.primary, 0.72);
      } else {
        fill = "url(#" + idPrefix + "-grad-v)";
      }

      if (item.value >= 0) {
        parts.push(u.topRoundedRect(bx, barTop, barW, barH, cfg.cornerRadius, {
          fill: fill,
          filter: shadowAttr
        }));
      } else {
        parts.push(u.roundedRect(bx, barTop, barW, barH, Math.min(cfg.cornerRadius, 6), {
          fill: fill,
          filter: shadowAttr
        }));
      }

      if (cfg.showValues) {
        var valText = u.formatNumber(item.value) + (cfg.unit || "");
        var vSize = Math.round(12.5 * scale);
        var vy = item.value >= 0 ? barTop - 9 : barTop + barH + 17;
        parts.push(u.renderTextLines([valText], cx, vy, 14, {
          fill: item.highlight ? theme.accent : theme.text,
          "font-size": u.fmt(vSize),
          "font-weight": "700",
          "text-anchor": "middle"
        }));
      }

      var xSize = Math.round(12 * scale);
      var maxLblChars = Math.max(3, Math.floor((stepW - 8) / xSize));
      var lblLines = u.wrapText(item.label, maxLblChars).slice(0, 2);
      parts.push(u.renderTextLines(lblLines, cx, plotY + plotH + 22, xSize * 1.25, {
        fill: item.highlight ? theme.text : theme.mutedText,
        "font-size": u.fmt(xSize),
        "font-weight": item.highlight ? "700" : "500",
        "text-anchor": "middle"
      }));
    }

    return parts.join("");
  }

  function buildSmoothSplinePath(pts) {
    if (!pts.length) return "";
    if (pts.length === 1) return "M " + pts[0].x + " " + pts[0].y;
    var d = ["M", pts[0].x.toFixed(2), pts[0].y.toFixed(2)];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)];
      var p1 = pts[i];
      var p2 = pts[i + 1];
      var p3 = pts[Math.min(pts.length - 1, i + 2)];

      var cp1x = p1.x + (p2.x - p0.x) / 6;
      var cp1y = p1.y + (p2.y - p0.y) / 6;
      var cp2x = p2.x - (p3.x - p1.x) / 6;
      var cp2y = p2.y - (p3.y - p1.y) / 6;

      d.push(
        "C",
        cp1x.toFixed(2), cp1y.toFixed(2),
        cp2x.toFixed(2), cp2y.toFixed(2),
        p2.x.toFixed(2), p2.y.toFixed(2)
      );
    }
    return d.join(" ");
  }

  function renderLineAreaChart(data, width, height, startY, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var padL = 78;
    var padR = 52;
    var padB = 64;
    var plotX = padL;
    var plotY = startY + 28;
    var plotW = width - padL - padR;
    var plotH = height - plotY - padB;

    var vals = data.map(function (d) { return d.value; });
    var minV = Math.min(0, Math.min.apply(null, vals));
    var maxV = Math.max(0, Math.max.apply(null, vals));
    var tickInfo = u.niceTicks(minV, maxV, 5);
    var span = Math.max(1e-6, tickInfo.max - tickInfo.min);

    function yFor(v) {
      return plotY + plotH - ((v - tickInfo.min) / span) * plotH;
    }

    var yZero = yFor(0);
    var parts = [];

    if (cfg.showLegend) {
      parts.push(renderTopLegend(width - padR, startY + 8, [{ color: theme.primary, label: cfg.seriesName || "趋势变化" }], theme, scale, u));
    }

    var tickFontSize = Math.round(11.5 * scale);
    for (var t = 0; t < tickInfo.ticks.length; t++) {
      var tv = tickInfo.ticks[t];
      var ty = yFor(tv);
      if (cfg.showGrid) {
        parts.push('<line x1="' + u.fmt(plotX) + '" y1="' + u.fmt(ty) + '" x2="' + u.fmt(plotX + plotW) + '" y2="' + u.fmt(ty) + '" stroke="' + u.esc(theme.border) + '" stroke-width="1"' + (tv !== 0 ? ' stroke-dasharray="4 4"' : '') + "/>");
      }
      parts.push(u.renderTextLines([u.formatNumber(tv)], plotX - 12, ty + 4, 14, {
        fill: theme.mutedText,
        "font-size": u.fmt(tickFontSize),
        "text-anchor": "end"
      }));
    }

    var n = data.length;
    var pts = [];
    for (var i = 0; i < n; i++) {
      var px = n === 1 ? plotX + plotW / 2 : plotX + (plotW * i) / (n - 1);
      var py = yFor(data[i].value);
      pts.push({ x: px, y: py, item: data[i] });
    }

    if (n > 1) {
      var lineD;
      if (cfg.smooth) {
        lineD = buildSmoothSplinePath(pts);
      } else {
        lineD = "M " + pts.map(function (p) { return u.fmt(p.x) + " " + u.fmt(p.y); }).join(" L ");
      }
      var areaD = lineD + " L " + u.fmt(pts[n - 1].x) + " " + u.fmt(yZero) + " L " + u.fmt(pts[0].x) + " " + u.fmt(yZero) + " Z";
      parts.push('<path d="' + areaD + '" fill="url(#' + idPrefix + '-area-grad)"/>');
      parts.push('<path d="' + lineD + '" fill="none" stroke="url(#' + idPrefix + '-grad)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"' + (shadowAttr ? ' filter="' + shadowAttr + '"' : '') + "/>");
    } else {
      parts.push('<line x1="' + u.fmt(pts[0].x) + '" y1="' + u.fmt(yZero) + '" x2="' + u.fmt(pts[0].x) + '" y2="' + u.fmt(pts[0].y) + '" stroke="' + u.esc(theme.primary) + '" stroke-width="3" stroke-dasharray="4 4"/>');
    }

    // Points & labels
    for (var j = 0; j < pts.length; j++) {
      var pt = pts[j];
      var isHi = pt.item.highlight;
      var dotColor = isHi ? theme.accent : theme.primary;
      if (isHi) {
        parts.push('<circle cx="' + u.fmt(pt.x) + '" cy="' + u.fmt(pt.y) + '" r="11" fill="' + u.hexToRgba(theme.accent, 0.2) + '"/>');
      }
      parts.push('<circle cx="' + u.fmt(pt.x) + '" cy="' + u.fmt(pt.y) + '" r="' + (isHi ? "6.5" : "5.2") + '" fill="' + u.esc(cardSurfaceFill(theme)) + '" stroke="' + u.esc(dotColor) + '" stroke-width="3"/>');

      if (cfg.showValues) {
        var valText = u.formatNumber(pt.item.value) + (cfg.unit || "");
        var vSize = Math.round(12 * scale);
        var vy = pt.y > plotY + 26 ? pt.y - 14 : pt.y + 22;
        parts.push(u.renderTextLines([valText], pt.x, vy, 14, {
          fill: isHi ? theme.accent : theme.text,
          "font-size": u.fmt(vSize),
          "font-weight": "700",
          "text-anchor": "middle"
        }));
      }

      var xSize = Math.round(12 * scale);
      var slotW = n === 1 ? plotW : plotW / n;
      var maxLblChars = Math.max(3, Math.floor(slotW / xSize));
      var lblLines = u.wrapText(pt.item.label, maxLblChars).slice(0, 2);
      parts.push(u.renderTextLines(lblLines, pt.x, plotY + plotH + 24, xSize * 1.25, {
        fill: isHi ? theme.text : theme.mutedText,
        "font-size": u.fmt(xSize),
        "font-weight": isHi ? "700" : "500",
        "text-anchor": "middle"
      }));
    }

    return parts.join("");
  }

  function renderDonutChart(data, width, height, startY, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var cy = startY + (height - startY - 24) / 2;
    var cx = cfg.showLegend ? 295 : width / 2;
    var rOuter = 144;
    var rInner = 88;

    var total = 0;
    for (var i = 0; i < data.length; i++) {
      total += Math.max(0, data[i].value);
    }

    var parts = [];
    if (total <= 0) {
      parts.push('<circle cx="' + u.fmt(cx) + '" cy="' + u.fmt(cy) + '" r="' + u.fmt((rOuter + rInner) / 2) + '" fill="none" stroke="' + u.esc(theme.border) + '" stroke-width="' + u.fmt(rOuter - rInner) + '"/>');
    } else {
      var curAngle = 0;
      var nonZeroCount = data.filter(function (d) { return d.value > 0; }).length;
      for (var s = 0; s < data.length; s++) {
        var val = Math.max(0, data[s].value);
        if (val <= 0) continue;
        var sweep = (val / total) * 360;
        var color = theme.palette[s % theme.palette.length];
        var pop = data[s].highlight ? 8 : 0;
        var midAngle = curAngle + sweep / 2;
        var dx = pop ? Math.sin((midAngle * Math.PI) / 180) * pop : 0;
        var dy = pop ? -Math.cos((midAngle * Math.PI) / 180) * pop : 0;

        if (nonZeroCount === 1) {
          parts.push('<circle cx="' + u.fmt(cx + dx) + '" cy="' + u.fmt(cy + dy) + '" r="' + u.fmt((rOuter + rInner) / 2) + '" fill="none" stroke="' + u.esc(color) + '" stroke-width="' + u.fmt(rOuter - rInner) + '"' + (shadowAttr ? ' filter="' + shadowAttr + '"' : '') + "/>");
        } else {
          var gap = Math.min(2.2, sweep * 0.15);
          var sliceD = u.describeDonutSlice(cx + dx, cy + dy, rOuter, rInner, curAngle + gap / 2, curAngle + sweep - gap / 2);
          parts.push('<path d="' + sliceD + '" fill="' + u.esc(color) + '"' + (shadowAttr ? ' filter="' + shadowAttr + '"' : '') + "/>");

          if (cfg.showValues && sweep >= 24) {
            var pct = Math.round((val / total) * 100);
            var labelPos = u.polarToCartesian(cx + dx, cy + dy, (rOuter + rInner) / 2, midAngle);
            parts.push(u.renderTextLines([pct + "%"], labelPos.x, labelPos.y + 4, 14, {
              fill: u.contrastText(color),
              "font-size": u.fmt(Math.round(12 * scale)),
              "font-weight": "700",
              "text-anchor": "middle"
            }));
          }
        }
        curAngle += sweep;
      }
    }

    // Center KPI readout
    var kpiValText = u.formatNumber(total) + (cfg.unit || "");
    var kpiSize = Math.round((kpiValText.length > 7 ? 22 : 28) * scale);
    parts.push(u.renderTextLines([kpiValText], cx, cy + 4, kpiSize * 1.1, {
      fill: theme.text,
      "font-size": u.fmt(kpiSize),
      "font-weight": "800",
      "text-anchor": "middle"
    }));
    parts.push(u.renderTextLines([cfg.seriesName || "总计"], cx, cy + 28, 16, {
      fill: theme.mutedText,
      "font-size": u.fmt(Math.round(12.5 * scale)),
      "font-weight": "600",
      "text-anchor": "middle"
    }));

    // Right legend
    if (cfg.showLegend) {
      var lx = 500;
      var lw = width - lx - 48;
      var maxRows = Math.min(data.length, 7);
      var rowH = maxRows <= 5 ? 48 : 40;
      var totalLegH = maxRows * rowH + Math.max(0, maxRows - 1) * 8;
      var lyStart = cy - totalLegH / 2;

      for (var l = 0; l < maxRows; l++) {
        var dItem = data[l];
        var lColor = theme.palette[l % theme.palette.length];
        var ry = lyStart + l * (rowH + 8);
        var pctText = total > 0 ? (Math.round((Math.max(0, dItem.value) / total) * 1000) / 10).toFixed(1) + "%" : "0%";
        var valStr = u.formatNumber(dItem.value) + (cfg.unit || "");

        parts.push(u.roundedRect(lx, ry, lw, rowH, 10, {
          fill: dItem.highlight ? u.hexToRgba(lColor, theme.isDark ? 0.2 : 0.1) : cardSurfaceFill(theme),
          stroke: dItem.highlight ? lColor : theme.border,
          "stroke-width": dItem.highlight ? "1.6" : "1"
        }));
        parts.push(u.roundedRect(lx + 14, ry + rowH / 2 - 7, 14, 14, 4, { fill: lColor }));

        parts.push(u.renderTextLines(u.wrapText(dItem.label, 12).slice(0, 1), lx + 38, ry + rowH / 2 + 5, 16, {
          fill: theme.text,
          "font-size": u.fmt(Math.round(13.5 * scale)),
          "font-weight": dItem.highlight ? "700" : "600"
        }));

        if (cfg.showValues) {
          parts.push(u.renderTextLines([valStr + " · " + pctText], lx + lw - 16, ry + rowH / 2 + 5, 16, {
            fill: dItem.highlight ? lColor : theme.mutedText,
            "font-size": u.fmt(Math.round(13 * scale)),
            "font-weight": "700",
            "text-anchor": "end"
          }));
        }
      }
    }

    return parts.join("");
  }

  function renderRadarChart(data, width, height, startY, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var cy = startY + (height - startY - 18) / 2 + 6;
    var cx = cfg.showLegend ? 375 : width / 2;
    var radius = 148;
    var n = data.length;

    var maxV = 100;
    for (var i = 0; i < n; i++) {
      if (data[i].value > maxV) maxV = data[i].value;
    }
    var tickInfo = u.niceTicks(0, maxV, 5);
    var topMax = Math.max(1, tickInfo.max);

    var parts = [];
    var levels = 4;

    // Grid rings
    if (cfg.showGrid) {
      for (var lv = 1; lv <= levels; lv++) {
        var rLv = (radius * lv) / levels;
        if (n >= 3) {
          var ringPts = [];
          for (var a = 0; a < n; a++) {
            var p = u.polarToCartesian(cx, cy, rLv, (360 / n) * a);
            ringPts.push(u.fmt(p.x) + "," + u.fmt(p.y));
          }
          parts.push('<polygon points="' + ringPts.join(" ") + '" fill="none" stroke="' + u.esc(theme.border) + '" stroke-width="1.2"' + (lv < levels ? ' stroke-dasharray="4 3"' : '') + "/>");
        } else {
          parts.push('<circle cx="' + u.fmt(cx) + '" cy="' + u.fmt(cy) + '" r="' + u.fmt(rLv) + '" fill="none" stroke="' + u.esc(theme.border) + '" stroke-width="1.2"/>');
        }
      }
    }

    // Spokes & vertex points
    var polyPts = [];
    var vertexCoords = [];
    for (var k = 0; k < n; k++) {
      var ang = (360 / n) * k;
      var outerPt = u.polarToCartesian(cx, cy, radius, ang);
      parts.push('<line x1="' + u.fmt(cx) + '" y1="' + u.fmt(cy) + '" x2="' + u.fmt(outerPt.x) + '" y2="' + u.fmt(outerPt.y) + '" stroke="' + u.esc(theme.border) + '" stroke-width="1.2"/>');

      var ratio = u.clamp(data[k].value / topMax, 0, 1);
      var vp = u.polarToCartesian(cx, cy, radius * ratio, ang);
      polyPts.push(u.fmt(vp.x) + "," + u.fmt(vp.y));
      vertexCoords.push({ x: vp.x, y: vp.y, angle: ang, item: data[k] });

      // Axis label
      var lblPos = u.polarToCartesian(cx, cy, radius + 24, ang);
      var rad = ((ang - 90) * Math.PI) / 180;
      var cosA = Math.cos(rad);
      var anchor = Math.abs(cosA) < 0.25 ? "middle" : (cosA > 0 ? "start" : "end");
      var lSize = Math.round(13 * scale);
      parts.push(u.renderTextLines(u.wrapText(data[k].label, 10).slice(0, 1), lblPos.x, lblPos.y + 4, 16, {
        fill: data[k].highlight ? theme.primary : theme.text,
        "font-size": u.fmt(lSize),
        "font-weight": "700",
        "text-anchor": anchor
      }));
    }

    if (n >= 3) {
      parts.push('<polygon points="' + polyPts.join(" ") + '" fill="' + u.hexToRgba(theme.primary, 0.24) + '" stroke="' + u.esc(theme.primary) + '" stroke-width="2.8" stroke-linejoin="round"/>');
    } else if (n === 2) {
      parts.push('<line x1="' + u.fmt(vertexCoords[0].x) + '" y1="' + u.fmt(vertexCoords[0].y) + '" x2="' + u.fmt(vertexCoords[1].x) + '" y2="' + u.fmt(vertexCoords[1].y) + '" stroke="' + u.esc(theme.primary) + '" stroke-width="3"/>');
    }

    // Vertex dots & values
    for (var v = 0; v < vertexCoords.length; v++) {
      var vc = vertexCoords[v];
      var vColor = vc.item.highlight ? theme.accent : theme.primary;
      parts.push('<circle cx="' + u.fmt(vc.x) + '" cy="' + u.fmt(vc.y) + '" r="' + (vc.item.highlight ? "6.5" : "5") + '" fill="' + u.esc(cardSurfaceFill(theme)) + '" stroke="' + u.esc(vColor) + '" stroke-width="3"/>');
      if (cfg.showValues) {
        var valPos = u.polarToCartesian(cx, cy, Math.max(20, radius * u.clamp(vc.item.value / topMax, 0, 1) - 16), vc.angle);
        parts.push(u.renderTextLines([u.formatNumber(vc.item.value) + (cfg.unit || "")], valPos.x, valPos.y + 4, 14, {
          fill: vColor,
          "font-size": u.fmt(Math.round(11 * scale)),
          "font-weight": "700",
          "text-anchor": "middle"
        }));
      }
    }

    // Right legend summary card
    if (cfg.showLegend) {
      var cardX = 635;
      var cardW = width - cardX - 44;
      var cardH = Math.min(310, 54 + Math.min(n, 6) * 38);
      var cardY = cy - cardH / 2;
      parts.push(u.roundedRect(cardX, cardY, cardW, cardH, 14, {
        fill: cardSurfaceFill(theme),
        stroke: theme.border,
        "stroke-width": "1.3"
      }));
      parts.push(u.renderTextLines([cfg.seriesName || "维度明细"], cardX + 18, cardY + 30, 18, {
        fill: theme.text,
        "font-size": u.fmt(Math.round(14 * scale)),
        "font-weight": "700"
      }));
      var rows = Math.min(n, 6);
      for (var r = 0; r < rows; r++) {
        var ry = cardY + 58 + r * 36;
        var dRow = data[r];
        parts.push('<circle cx="' + u.fmt(cardX + 22) + '" cy="' + u.fmt(ry - 4) + '" r="4" fill="' + u.esc(dRow.highlight ? theme.accent : theme.primary) + '"/>');
        parts.push(u.renderTextLines([dRow.label], cardX + 34, ry, 16, {
          fill: theme.mutedText,
          "font-size": u.fmt(Math.round(12.5 * scale))
        }));
        parts.push(u.renderTextLines([u.formatNumber(dRow.value) + (cfg.unit || "")], cardX + cardW - 18, ry, 16, {
          fill: theme.text,
          "font-size": u.fmt(Math.round(12.5 * scale)),
          "font-weight": "700",
          "text-anchor": "end"
        }));
      }
    }

    return parts.join("");
  }

  function renderWaterfallChart(data, width, height, startY, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var padL = 78;
    var padR = 46;
    var padB = 64;
    var plotX = padL;
    var plotY = startY + 28;
    var plotW = width - padL - padR;
    var plotH = height - plotY - padB;

    var running = 0;
    var bars = [];
    var minVal = 0;
    var maxVal = 0;

    for (var i = 0; i < data.length; i++) {
      var d = data[i];
      var isFinalTotal = d.isTotal || (i === data.length - 1 && data.length > 2 && (/总|合计|净|期末|汇总|最终/i.test(d.label) || d.highlight));
      var startV, endV, kind;

      if (i === 0) {
        startV = 0;
        endV = d.value;
        running = d.value;
        kind = "base";
      } else if (isFinalTotal) {
        startV = 0;
        endV = Math.abs(d.value - running) < 0.01 ? running : d.value;
        running = endV;
        kind = "total";
      } else {
        startV = running;
        endV = running + d.value;
        running = endV;
        kind = d.value >= 0 ? "pos" : "neg";
      }

      minVal = Math.min(minVal, startV, endV);
      maxVal = Math.max(maxVal, startV, endV);
      bars.push({
        item: d,
        startV: startV,
        endV: endV,
        kind: kind
      });
    }

    var tickInfo = u.niceTicks(minVal, maxVal, 5);
    var span = Math.max(1e-6, tickInfo.max - tickInfo.min);

    function yFor(v) {
      return plotY + plotH - ((v - tickInfo.min) / span) * plotH;
    }

    var yZero = yFor(0);
    var posColor = theme.palette[2] || "#10B981";
    var negColor = theme.accent || "#EF4444";
    var totalColor = theme.primary;
    var parts = [];

    if (cfg.showLegend) {
      parts.push(renderTopLegend(width - padR, startY + 8, [
        { color: totalColor, label: "基准/总计" },
        { color: posColor, label: "正向增长" },
        { color: negColor, label: "负向抵扣" }
      ], theme, scale, u));
    }

    var tickFontSize = Math.round(11.5 * scale);
    for (var t = 0; t < tickInfo.ticks.length; t++) {
      var tv = tickInfo.ticks[t];
      var ty = yFor(tv);
      if (cfg.showGrid) {
        parts.push('<line x1="' + u.fmt(plotX) + '" y1="' + u.fmt(ty) + '" x2="' + u.fmt(plotX + plotW) + '" y2="' + u.fmt(ty) + '" stroke="' + u.esc(theme.border) + '" stroke-width="1"' + (tv !== 0 ? ' stroke-dasharray="4 4"' : '') + "/>");
      }
      parts.push(u.renderTextLines([u.formatNumber(tv)], plotX - 12, ty + 4, 14, {
        fill: theme.mutedText,
        "font-size": u.fmt(tickFontSize),
        "text-anchor": "end"
      }));
    }

    parts.push('<line x1="' + u.fmt(plotX) + '" y1="' + u.fmt(yZero) + '" x2="' + u.fmt(plotX + plotW) + '" y2="' + u.fmt(yZero) + '" stroke="' + u.esc(theme.mutedText) + '" stroke-opacity="0.45" stroke-width="1.4"/>');

    var n = bars.length;
    var stepW = plotW / n;
    var barW = u.clamp(stepW * 0.54, 20, 72);

    for (var b = 0; b < n; b++) {
      var bar = bars[b];
      var cx = plotX + stepW * (b + 0.5);
      var bx = cx - barW / 2;
      var y1 = yFor(bar.startV);
      var y2 = yFor(bar.endV);
      var topY = Math.min(y1, y2);
      var bh = Math.max(3, Math.abs(y1 - y2));

      var fillColor = bar.kind === "pos" ? posColor : (bar.kind === "neg" ? negColor : totalColor);
      if (bar.kind === "total" || bar.kind === "base") {
        fillColor = "url(#" + idPrefix + "-grad-v)";
      }

      // Bridge line to previous bar
      if (b > 0) {
        var prevEndY = yFor(bars[b - 1].endV);
        var prevRight = plotX + stepW * (b - 0.5) + barW / 2;
        parts.push('<line x1="' + u.fmt(prevRight) + '" y1="' + u.fmt(prevEndY) + '" x2="' + u.fmt(bx) + '" y2="' + u.fmt(prevEndY) + '" stroke="' + u.esc(theme.mutedText) + '" stroke-opacity="0.5" stroke-width="1.3" stroke-dasharray="3 3"/>');
      }

      parts.push(u.roundedRect(bx, topY, barW, bh, Math.min(cfg.cornerRadius, 8), {
        fill: fillColor,
        filter: shadowAttr
      }));

      if (cfg.showValues) {
        var prefix = (bar.kind === "pos" && bar.item.value > 0) ? "+" : "";
        var valLabel = prefix + u.formatNumber(bar.kind === "total" ? bar.endV : bar.item.value) + (cfg.unit || "");
        var isUpward = bar.endV >= bar.startV;
        var vy = isUpward ? topY - 9 : topY + bh + 17;
        parts.push(u.renderTextLines([valLabel], cx, vy, 14, {
          fill: bar.kind === "neg" ? negColor : theme.text,
          "font-size": u.fmt(Math.round(12 * scale)),
          "font-weight": "700",
          "text-anchor": "middle"
        }));
      }

      var xSize = Math.round(12 * scale);
      var maxLblChars = Math.max(3, Math.floor((stepW - 8) / xSize));
      var lblLines = u.wrapText(bar.item.label, maxLblChars).slice(0, 2);
      parts.push(u.renderTextLines(lblLines, cx, plotY + plotH + 22, xSize * 1.25, {
        fill: theme.mutedText,
        "font-size": u.fmt(xSize),
        "font-weight": (bar.kind === "total" || bar.item.highlight) ? "700" : "500",
        "text-anchor": "middle"
      }));
    }

    return parts.join("");
  }

  function renderKpiProgress(data, width, height, startY, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var padX = 48;
    var availH = height - startY - 34;
    var count = data.length;

    var maxV = 0;
    for (var i = 0; i < count; i++) {
      maxV = Math.max(maxV, Math.abs(data[i].value));
    }
    var denom = (cfg.unit === "%" && maxV <= 100) ? 100 : (maxV > 0 ? maxV * 1.08 : 100);

    var rowGap = count <= 4 ? 16 : 11;
    var rowH = Math.min(72, Math.max(46, Math.floor((availH - (count - 1) * rowGap) / count)));
    var totalH = count * rowH + (count - 1) * rowGap;
    var originY = startY + Math.max(6, (availH - totalH) / 2);

    var labelW = 190;
    var valW = 110;
    var trackX = padX + labelW + 16;
    var trackW = width - padX * 2 - labelW - valW - 32;
    var parts = [];

    for (var r = 0; r < count; r++) {
      var item = data[r];
      var ry = originY + r * (rowH + rowGap);
      var color = item.highlight ? theme.accent : theme.palette[r % theme.palette.length];
      var ratio = u.clamp(Math.max(0, item.value) / denom, 0, 1);

      // Card row container
      parts.push(u.roundedRect(padX, ry, width - padX * 2, rowH, Math.min(cfg.cornerRadius + 4, 14), {
        fill: cardSurfaceFill(theme),
        stroke: item.highlight ? color : theme.border,
        "stroke-width": item.highlight ? "1.6" : "1.2",
        filter: shadowAttr
      }));

      // Color indicator dot
      parts.push('<circle cx="' + u.fmt(padX + 20) + '" cy="' + u.fmt(ry + rowH / 2) + '" r="5" fill="' + u.esc(color) + '"/>');

      // Label
      var lSize = Math.round(14 * scale);
      parts.push(u.renderTextLines(u.wrapText(item.label, 12).slice(0, 1), padX + 34, ry + rowH / 2 + 5, 16, {
        fill: theme.text,
        "font-size": u.fmt(lSize),
        "font-weight": item.highlight ? "700" : "600"
      }));

      // Track
      var trackH = Math.min(20, Math.round(rowH * 0.36));
      var trackY = ry + (rowH - trackH) / 2;
      parts.push(u.roundedRect(trackX, trackY, trackW, trackH, trackH / 2, {
        fill: theme.isDark ? "rgba(255,255,255,0.08)" : theme.surface,
        stroke: theme.border,
        "stroke-width": "1"
      }));

      // Fill pill
      var fillW = Math.max(ratio > 0 ? trackH : 0, trackW * ratio);
      if (fillW > 0) {
        parts.push(u.roundedRect(trackX, trackY, fillW, trackH, trackH / 2, {
          fill: item.highlight ? theme.accent : (r === 0 ? "url(#" + idPrefix + "-grad)" : color)
        }));
      }

      // Value on right
      if (cfg.showValues) {
        var valStr = u.formatNumber(item.value) + (cfg.unit || "");
        parts.push(u.renderTextLines([valStr], width - padX - 20, ry + rowH / 2 + 6, 18, {
          fill: item.highlight ? color : theme.text,
          "font-size": u.fmt(Math.round(16 * scale)),
          "font-weight": "700",
          "text-anchor": "end"
        }));
      }
    }

    return parts.join("");
  }

  function renderChart(config, theme) {
    var u = getUtils();
    var cfg = config || {};
    var activeTheme = theme || PPTStudio.getTheme(cfg.themeId || "business_blue", cfg.customPrimary);
    var width = 920;
    var height = 540;
    var subType = cfg.subType || "bar";
    var data = normalizeData(cfg.data);
    var idPrefix = u.uid("ch");

    var normalizedCfg = {
      subType: subType,
      title: cfg.title || "",
      subtitle: cfg.subtitle || "",
      unit: cfg.unit !== undefined ? String(cfg.unit) : "",
      showValues: cfg.showValues !== false,
      showLegend: cfg.showLegend !== false,
      showGrid: cfg.showGrid !== false,
      smooth: cfg.smooth !== false,
      cornerRadius: u.clamp(cfg.cornerRadius === undefined ? 8 : cfg.cornerRadius, 0, 24),
      transparentBg: Boolean(cfg.transparentBg),
      showShadow: cfg.showShadow !== false,
      fontScale: u.clamp(cfg.fontScale === undefined ? 1 : cfg.fontScale, 0.75, 1.4),
      seriesName: cfg.seriesName ? String(cfg.seriesName) : ""
    };

    var header = u.renderHeader({
      width: width,
      padX: 44,
      topY: 42,
      title: normalizedCfg.title,
      subtitle: normalizedCfg.subtitle,
      theme: activeTheme,
      fontScale: normalizedCfg.fontScale,
      align: "left"
    });

    var bodySvg = "";
    if (!data.length) {
      bodySvg = renderEmptyState(width, height, activeTheme, u);
    } else if (subType === "line_area") {
      bodySvg = renderLineAreaChart(data, width, height, header.bottomY, normalizedCfg, activeTheme, idPrefix, u);
    } else if (subType === "donut") {
      bodySvg = renderDonutChart(data, width, height, header.bottomY, normalizedCfg, activeTheme, idPrefix, u);
    } else if (subType === "radar") {
      bodySvg = renderRadarChart(data, width, height, header.bottomY, normalizedCfg, activeTheme, idPrefix, u);
    } else if (subType === "waterfall") {
      bodySvg = renderWaterfallChart(data, width, height, header.bottomY, normalizedCfg, activeTheme, idPrefix, u);
    } else if (subType === "kpi_progress") {
      bodySvg = renderKpiProgress(data, width, height, header.bottomY, normalizedCfg, activeTheme, idPrefix, u);
    } else {
      bodySvg = renderBarChart(data, width, height, header.bottomY, normalizedCfg, activeTheme, idPrefix, u);
    }

    var defs = u.buildDefs({
      idPrefix: idPrefix,
      gradient: activeTheme.gradient,
      shadow: normalizedCfg.showShadow,
      shadowOpacity: activeTheme.isDark ? 0.3 : 0.12
    });

    var svg = u.wrapSvg({
      width: width,
      height: height,
      defs: defs,
      content: header.svg + bodySvg,
      theme: activeTheme,
      transparentBg: normalizedCfg.transparentBg,
      cornerRadius: 16
    });

    return { svg: svg, width: width, height: height };
  }

  PPTStudio.renderChart = renderChart;
})(window);
