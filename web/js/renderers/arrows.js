(function (global) {
  "use strict";

  var PPTStudio = global.PPTStudio = global.PPTStudio || {};

  function getUtils() {
    return PPTStudio.svgUtils;
  }

  function cardSurfaceFill(theme) {
    return theme.isDark ? theme.surface : "#FFFFFF";
  }

  function renderArrowHeadElement(tipX, tipY, angleRad, size, style, color, strokeW, u) {
    var d = u.arrowHeadPath(tipX, tipY, angleRad, size, style);
    if (style === "classic") {
      return '<path d="' + d + '" fill="none" stroke="' + u.esc(color) + '" stroke-width="' + u.fmt(Math.max(2.5, strokeW * 0.72)) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    return '<path d="' + d + '" fill="' + u.esc(color) + '"/>';
  }

  function renderPillBadge(cx, cy, label, subLabel, theme, cfg, idPrefix, u, accentFill) {
    var scale = cfg.fontScale;
    var hasLabel = Boolean(label && String(label).trim());
    var hasSub = Boolean(subLabel && String(subLabel).trim());
    if (!hasLabel && !hasSub) return "";

    var lSize = Math.round(16 * scale);
    var sSize = Math.round(12 * scale);
    var lw = hasLabel ? u.measureText(label, lSize) : 0;
    var sw = hasSub ? u.measureText(subLabel, sSize) : 0;
    var bw = Math.max(128, Math.min(340, Math.round(Math.max(lw, sw) + 42)));
    var bh = hasLabel && hasSub ? Math.round(60 * scale) : Math.round(40 * scale);
    var bx = cx - bw / 2;
    var by = cy - bh / 2;
    var r = Math.min(bh / 2, 16);
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;

    var parts = [];
    parts.push(u.roundedRect(bx, by, bw, bh, r, {
      fill: accentFill ? "url(#" + idPrefix + "-grad)" : cardSurfaceFill(theme),
      stroke: accentFill ? "none" : theme.primary,
      "stroke-width": accentFill ? "0" : "2",
      filter: shadowAttr
    }));

    var mainTextColor = accentFill ? "#FFFFFF" : theme.text;
    var subTextColor = accentFill ? "rgba(255,255,255,0.88)" : theme.mutedText;

    if (hasLabel && hasSub) {
      parts.push(u.renderTextLines(u.wrapText(label, 18).slice(0, 1), cx, by + bh * 0.44, lSize * 1.2, {
        fill: mainTextColor,
        "font-size": u.fmt(lSize),
        "font-weight": "700",
        "text-anchor": "middle"
      }));
      parts.push(u.renderTextLines(u.wrapText(subLabel, 24).slice(0, 1), cx, by + bh * 0.78, sSize * 1.2, {
        fill: subTextColor,
        "font-size": u.fmt(sSize),
        "text-anchor": "middle"
      }));
    } else if (hasLabel) {
      parts.push(u.renderTextLines(u.wrapText(label, 18).slice(0, 1), cx, cy + lSize * 0.35, lSize * 1.2, {
        fill: mainTextColor,
        "font-size": u.fmt(lSize),
        "font-weight": "700",
        "text-anchor": "middle"
      }));
    } else {
      parts.push(u.renderTextLines(u.wrapText(subLabel, 24).slice(0, 1), cx, cy + sSize * 0.35, sSize * 1.2, {
        fill: subTextColor,
        "font-size": u.fmt(sSize),
        "text-anchor": "middle"
      }));
    }

    return parts.join("");
  }

  function getEndpoints(direction, width, height, padX, padY) {
    if (direction === "left") {
      return { x1: width - padX, y1: height / 2, x2: padX, y2: height / 2, nx: 0, ny: -1 };
    }
    if (direction === "up") {
      return { x1: width / 2, y1: height - padY, x2: width / 2, y2: padY, nx: -1, ny: 0 };
    }
    if (direction === "down") {
      return { x1: width / 2, y1: padY, x2: width / 2, y2: height - padY, nx: 1, ny: 0 };
    }
    return { x1: padX, y1: height / 2, x2: width - padX, y2: height / 2, nx: 0, ny: -1 };
  }

  function renderCurvedArc(width, height, cfg, theme, idPrefix, u) {
    var ep = getEndpoints(cfg.direction, width, height, 110, 74);
    var curveOffset = (cfg.curvature / 100) * (cfg.direction === "up" || cfg.direction === "down" ? 190 : 145);
    var cx = (ep.x1 + ep.x2) / 2 + ep.nx * curveOffset;
    var cy = (ep.y1 + ep.y2) / 2 + ep.ny * curveOffset;

    var endAngle = Math.atan2(ep.y2 - cy, ep.x2 - cx);
    var headSize = Math.max(14, cfg.strokeWidth * 2.1);
    var trim = cfg.headStyle === "classic" ? 2 : headSize * 0.62;
    var lineEndX = ep.x2 - Math.cos(endAngle) * trim;
    var lineEndY = ep.y2 - Math.sin(endAngle) * trim;

    var strokeColor = cfg.useGradient ? "url(#" + idPrefix + "-grad)" : theme.primary;
    var headColor = cfg.useGradient ? theme.secondary : theme.primary;
    var dashAttr = cfg.dashed ? (cfg.strokeWidth * 1.6) + " " + (cfg.strokeWidth * 1.2) : null;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;

    var parts = [];
    // Soft glow under-stroke
    parts.push('<path d="M ' + u.fmt(ep.x1) + " " + u.fmt(ep.y1) + " Q " + u.fmt(cx) + " " + u.fmt(cy) + " " + u.fmt(lineEndX) + " " + u.fmt(lineEndY) + '" fill="none" stroke="' + u.esc(strokeColor) + '" stroke-width="' + u.fmt(cfg.strokeWidth) + '" stroke-linecap="round"' + (dashAttr ? ' stroke-dasharray="' + dashAttr + '"' : '') + (shadowAttr ? ' filter="' + shadowAttr + '"' : '') + "/>");

    // Start anchor dot
    parts.push('<circle cx="' + u.fmt(ep.x1) + '" cy="' + u.fmt(ep.y1) + '" r="' + u.fmt(Math.max(6, cfg.strokeWidth * 0.85)) + '" fill="' + u.esc(theme.primary) + '" stroke="' + u.esc(cardSurfaceFill(theme)) + '" stroke-width="3"/>');

    // Arrowhead
    parts.push(renderArrowHeadElement(ep.x2, ep.y2, endAngle, headSize, cfg.headStyle, headColor, cfg.strokeWidth, u));

    // Midpoint on quadratic bezier t=0.5
    var midX = 0.25 * ep.x1 + 0.5 * cx + 0.25 * ep.x2;
    var midY = 0.25 * ep.y1 + 0.5 * cy + 0.25 * ep.y2;
    parts.push(renderPillBadge(midX, midY, cfg.label, cfg.subLabel, theme, cfg, idPrefix, u, false));

    return parts.join("");
  }

  function renderSteppedGrowth(width, height, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var strokeColor = cfg.useGradient ? "url(#" + idPrefix + "-grad)" : theme.primary;
    var headColor = cfg.useGradient ? theme.secondary : theme.primary;
    var dashAttr = cfg.dashed ? (cfg.strokeWidth * 1.4) + " " + (cfg.strokeWidth * 1.1) : null;

    var milestones = String(cfg.subLabel || "")
      .split(/[\n|,，、/]+/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    if (!milestones.length) {
      milestones = ["起步筑基", "稳步爬坡", "加速突破", "规模领跑"];
    } else if (milestones.length === 1) {
      milestones = ["阶段一", milestones[0], "阶段跃升"];
    }
    if (milestones.length > 4) milestones = milestones.slice(0, 4);

    var pts = [];
    var n = milestones.length;
    var isLeft = cfg.direction === "left";
    var isDown = cfg.direction === "down";

    for (var i = 0; i < n; i++) {
      var t = i / (n - 1);
      var px = isLeft
        ? (width - 110) - t * (width - 230)
        : 105 + t * (width - 230);
      var py = isDown
        ? 95 + t * (height - 185)
        : (height - 85) - Math.pow(t, 1.15) * (height - 190);
      pts.push({ x: px, y: py, label: milestones[i] });
    }

    // Build smooth rising path
    var last = pts[pts.length - 1];
    var prev = pts[pts.length - 2];
    var endAngle = Math.atan2(last.y - prev.y, last.x - prev.x);
    var headSize = Math.max(16, cfg.strokeWidth * 2.2);
    var trim = cfg.headStyle === "classic" ? 2 : headSize * 0.58;
    var tipBackX = last.x - Math.cos(endAngle) * trim;
    var tipBackY = last.y - Math.sin(endAngle) * trim;

    var parts = [];

    // Subtle rising stepped background bars for visual richness
    for (var b = 0; b < pts.length; b++) {
      var barW = 54;
      var barTop = pts[b].y + 18;
      var barBot = height - 42;
      if (barBot > barTop + 10) {
        parts.push(u.topRoundedRect(pts[b].x - barW / 2, barTop, barW, barBot - barTop, 8, {
          fill: u.hexToRgba(theme.palette[b % theme.palette.length], theme.isDark ? 0.18 : 0.1)
        }));
      }
    }

    // Build stepped or smooth curved growth polyline
    var curveLift = (cfg.curvature / 100) * 35;
    var dParts = ["M", u.fmt(pts[0].x), u.fmt(pts[0].y)];
    for (var k = 0; k < pts.length - 1; k++) {
      var a = pts[k];
      var c = pts[k + 1];
      var targetX = k === pts.length - 2 ? tipBackX : c.x;
      var targetY = k === pts.length - 2 ? tipBackY : c.y;
      var mx = (a.x + targetX) / 2;
      var my = (a.y + targetY) / 2 - curveLift;
      dParts.push("Q", u.fmt(mx), u.fmt(my), u.fmt(targetX), u.fmt(targetY));
    }

    parts.push('<path d="' + dParts.join(" ") + '" fill="none" stroke="' + u.esc(strokeColor) + '" stroke-width="' + u.fmt(cfg.strokeWidth) + '" stroke-linecap="round"' + (dashAttr ? ' stroke-dasharray="' + dashAttr + '"' : '') + (shadowAttr ? ' filter="' + shadowAttr + '"' : '') + "/>");
    parts.push(renderArrowHeadElement(last.x, last.y, endAngle, headSize, cfg.headStyle, headColor, cfg.strokeWidth, u));

    // Milestone nodes & labels
    for (var m = 0; m < pts.length; m++) {
      var pt = pts[m];
      var mColor = theme.palette[m % theme.palette.length];
      if (m < pts.length - 1) {
        parts.push('<circle cx="' + u.fmt(pt.x) + '" cy="' + u.fmt(pt.y) + '" r="10" fill="' + u.esc(cardSurfaceFill(theme)) + '" stroke="' + u.esc(mColor) + '" stroke-width="3.5"/>');
      }
      var chipText = pt.label;
      var cSize = Math.round(12 * scale);
      var cw = Math.max(66, Math.round(u.measureText(chipText, cSize) + 22));
      var ch = 28;
      var labelY = isDown ? pt.y - 44 : pt.y - 42;
      if (m === pts.length - 1 && !isDown) {
        labelY = Math.max(18, pt.y - 46);
      }
      var chipX = u.clamp(pt.x - cw / 2, 18, width - cw - 18);
      parts.push(u.roundedRect(chipX, labelY, cw, ch, 14, {
        fill: cardSurfaceFill(theme),
        stroke: mColor,
        "stroke-width": "1.5",
        filter: shadowAttr
      }));
      parts.push(u.renderTextLines([chipText], chipX + cw / 2, labelY + 19, 14, {
        fill: theme.text,
        "font-size": u.fmt(cSize),
        "font-weight": "600",
        "text-anchor": "middle"
      }));
    }

    // Main title callout pill at top-left (or top-right if direction=left)
    if (cfg.label) {
      var titleX = isLeft ? width - 170 : 170;
      parts.push(renderPillBadge(titleX, 64, cfg.label, "", theme, cfg, idPrefix, u, true));
    }

    return parts.join("");
  }

  function renderBidirectional(width, height, cfg, theme, idPrefix, u) {
    var ep = getEndpoints(cfg.direction, width, height, 100, 68);
    var curveOffset = (cfg.curvature / 100) * 115;
    var cx = (ep.x1 + ep.x2) / 2 + ep.nx * curveOffset;
    var cy = (ep.y1 + ep.y2) / 2 + ep.ny * curveOffset;

    var startAngle = Math.atan2(ep.y1 - cy, ep.x1 - cx);
    var endAngle = Math.atan2(ep.y2 - cy, ep.x2 - cx);
    var headSize = Math.max(14, cfg.strokeWidth * 2.1);
    var trim = cfg.headStyle === "classic" ? 2 : headSize * 0.6;

    var sx = ep.x1 - Math.cos(startAngle) * trim;
    var sy = ep.y1 - Math.sin(startAngle) * trim;
    var ex = ep.x2 - Math.cos(endAngle) * trim;
    var ey = ep.y2 - Math.sin(endAngle) * trim;

    var strokeColor = cfg.useGradient ? "url(#" + idPrefix + "-grad)" : theme.primary;
    var dashAttr = cfg.dashed ? (cfg.strokeWidth * 1.5) + " " + (cfg.strokeWidth * 1.1) : null;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;

    var parts = [];
    parts.push('<path d="M ' + u.fmt(sx) + " " + u.fmt(sy) + " Q " + u.fmt(cx) + " " + u.fmt(cy) + " " + u.fmt(ex) + " " + u.fmt(ey) + '" fill="none" stroke="' + u.esc(strokeColor) + '" stroke-width="' + u.fmt(cfg.strokeWidth) + '" stroke-linecap="round"' + (dashAttr ? ' stroke-dasharray="' + dashAttr + '"' : '') + (shadowAttr ? ' filter="' + shadowAttr + '"' : '') + "/>");

    parts.push(renderArrowHeadElement(ep.x1, ep.y1, startAngle, headSize, cfg.headStyle, theme.primary, cfg.strokeWidth, u));
    parts.push(renderArrowHeadElement(ep.x2, ep.y2, endAngle, headSize, cfg.headStyle, cfg.useGradient ? theme.secondary : theme.primary, cfg.strokeWidth, u));

    var midX = 0.25 * ep.x1 + 0.5 * cx + 0.25 * ep.x2;
    var midY = 0.25 * ep.y1 + 0.5 * cy + 0.25 * ep.y2;
    parts.push(renderPillBadge(midX, midY, cfg.label, cfg.subLabel, theme, cfg, idPrefix, u, true));

    return parts.join("");
  }

  function renderLoopCycle(width, height, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var cx = width / 2;
    var cy = height / 2;
    var radius = u.clamp(124 + (cfg.curvature / 100) * 24, 96, 152);
    var segments = 3;
    var ccw = cfg.direction === "left" || cfg.direction === "up";
    var dashAttr = cfg.dashed ? (cfg.strokeWidth * 1.4) + " " + (cfg.strokeWidth * 1.1) : null;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var headSize = Math.max(13, cfg.strokeWidth * 1.9);

    var stepItems = String(cfg.subLabel || "")
      .split(/[\n|,，、/]+/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);

    if (stepItems.length === 2) {
      segments = 2;
    }

    var parts = [];
    parts.push('<circle cx="' + u.fmt(cx) + '" cy="' + u.fmt(cy) + '" r="' + u.fmt(radius) + '" fill="none" stroke="' + u.esc(theme.border) + '" stroke-width="1" stroke-dasharray="4 6"/>');

    var stepDeg = 360 / segments;
    var gapDeg = segments === 2 ? 24 : 20;

    for (var i = 0; i < segments; i++) {
      var a0 = i * stepDeg + gapDeg;
      var a1 = (i + 1) * stepDeg - gapDeg;
      var color = cfg.useGradient ? theme.palette[i % theme.palette.length] : theme.primary;
      var arcD = u.describeArc(cx, cy, radius, a0, a1, 1);

      parts.push('<path d="' + arcD + '" fill="none" stroke="' + u.esc(color) + '" stroke-width="' + u.fmt(cfg.strokeWidth) + '" stroke-linecap="round"' + (dashAttr ? ' stroke-dasharray="' + dashAttr + '"' : '') + (shadowAttr ? ' filter="' + shadowAttr + '"' : '') + "/>");

      var tipAngle = ccw ? a0 : a1;
      var tipPt = u.polarToCartesian(cx, cy, radius, tipAngle);
      var tangentRad = ((tipAngle + (ccw ? 180 : 0)) * Math.PI) / 180;
      parts.push(renderArrowHeadElement(tipPt.x, tipPt.y, tangentRad, headSize, cfg.headStyle, color, cfg.strokeWidth, u));

      if (stepItems.length >= 2 && stepItems[i]) {
        var midAngle = (a0 + a1) / 2;
        var labelPos = u.polarToCartesian(cx, cy, radius + 44, midAngle);
        var lSize = Math.round(12.5 * scale);
        var pw = Math.max(66, Math.round(u.measureText(stepItems[i], lSize) + 22));
        parts.push(u.roundedRect(labelPos.x - pw / 2, labelPos.y - 14, pw, 28, 14, {
          fill: cardSurfaceFill(theme),
          stroke: color,
          "stroke-width": "1.5",
          filter: shadowAttr
        }));
        parts.push(u.renderTextLines([stepItems[i]], labelPos.x, labelPos.y + 5, 14, {
          fill: theme.text,
          "font-size": u.fmt(lSize),
          "font-weight": "600",
          "text-anchor": "middle"
        }));
      }
    }

    var centerSub = stepItems.length >= 2 ? "" : cfg.subLabel;
    parts.push(renderPillBadge(cx, cy, cfg.label, centerSub, theme, cfg, idPrefix, u, true));

    return parts.join("");
  }

  function renderRibbonChevron(width, height, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var fill = cfg.useGradient ? "url(#" + idPrefix + "-grad)" : theme.primary;
    var dir = cfg.direction || "right";
    var parts = [];
    var cx = width / 2;
    var cy = height / 2;

    if (dir === "up" || dir === "down") {
      var rw = 190;
      var rh = 280;
      var tipH = 56;
      var notchH = 30;
      var x0 = cx - rw / 2;
      var x1 = cx + rw / 2;
      var d;
      if (dir === "up") {
        var yTop = cy - rh / 2;
        var yBot = cy + rh / 2;
        d = [
          "M", u.fmt(cx), u.fmt(yTop),
          "L", u.fmt(x1), u.fmt(yTop + tipH),
          "L", u.fmt(x1 - 24), u.fmt(yTop + tipH),
          "L", u.fmt(x1 - 24), u.fmt(yBot),
          "L", u.fmt(cx), u.fmt(yBot - notchH),
          "L", u.fmt(x0 + 24), u.fmt(yBot),
          "L", u.fmt(x0 + 24), u.fmt(yTop + tipH),
          "L", u.fmt(x0), u.fmt(yTop + tipH),
          "Z"
        ].join(" ");
      } else {
        var yT = cy - rh / 2;
        var yB = cy + rh / 2;
        d = [
          "M", u.fmt(x0 + 24), u.fmt(yT),
          "L", u.fmt(cx), u.fmt(yT + notchH),
          "L", u.fmt(x1 - 24), u.fmt(yT),
          "L", u.fmt(x1 - 24), u.fmt(yB - tipH),
          "L", u.fmt(x1), u.fmt(yB - tipH),
          "L", u.fmt(cx), u.fmt(yB),
          "L", u.fmt(x0), u.fmt(yB - tipH),
          "L", u.fmt(x0 + 24), u.fmt(yB - tipH),
          "Z"
        ].join(" ");
      }
      parts.push('<path d="' + d + '" fill="' + u.esc(fill) + '"' + (shadowAttr ? ' filter="' + shadowAttr + '"' : '') + "/>");
    } else {
      var w = 620;
      var h = 132;
      var tipW = 68;
      var notchW = 36;
      var leftX = cx - w / 2;
      var rightX = cx + w / 2;
      var topY = cy - h / 2;
      var botY = cy + h / 2;
      var curveBend = (cfg.curvature / 100) * 18;
      var pathD;

      if (dir === "left") {
        pathD = [
          "M", u.fmt(leftX), u.fmt(cy),
          "L", u.fmt(leftX + tipW), u.fmt(topY - 12),
          "L", u.fmt(leftX + tipW), u.fmt(topY),
          "Q", u.fmt(cx), u.fmt(topY - curveBend), u.fmt(rightX), u.fmt(topY),
          "L", u.fmt(rightX - notchW), u.fmt(cy),
          "L", u.fmt(rightX), u.fmt(botY),
          "Q", u.fmt(cx), u.fmt(botY - curveBend), u.fmt(leftX + tipW), u.fmt(botY),
          "L", u.fmt(leftX + tipW), u.fmt(botY + 12),
          "Z"
        ].join(" ");
      } else {
        pathD = [
          "M", u.fmt(leftX), u.fmt(topY),
          "Q", u.fmt(cx), u.fmt(topY - curveBend), u.fmt(rightX - tipW), u.fmt(topY),
          "L", u.fmt(rightX - tipW), u.fmt(topY - 12),
          "L", u.fmt(rightX), u.fmt(cy),
          "L", u.fmt(rightX - tipW), u.fmt(botY + 12),
          "L", u.fmt(rightX - tipW), u.fmt(botY),
          "Q", u.fmt(cx), u.fmt(botY - curveBend), u.fmt(leftX), u.fmt(botY),
          "L", u.fmt(leftX + notchW), u.fmt(cy),
          "Z"
        ].join(" ");
      }
      parts.push('<path d="' + pathD + '" fill="' + u.esc(fill) + '"' + (shadowAttr ? ' filter="' + shadowAttr + '"' : '') + "/>");

      // Subtle glossy highlight strip on top half
      parts.push('<path d="' + pathD + '" fill="rgba(255,255,255,0.08)" transform="translate(0,-2) scale(1,0.96)"/>');
    }

    var textCenterX = dir === "right" ? cx - 10 : (dir === "left" ? cx + 10 : cx);
    var lSize = Math.round(22 * scale);
    var sSize = Math.round(13 * scale);
    var hasSub = Boolean(cfg.subLabel && String(cfg.subLabel).trim());
    if (cfg.label) {
      parts.push(u.renderTextLines(u.wrapText(cfg.label, 20).slice(0, 1), textCenterX, hasSub ? cy - 4 : cy + lSize * 0.35, lSize * 1.2, {
        fill: "#FFFFFF",
        "font-size": u.fmt(lSize),
        "font-weight": "700",
        "text-anchor": "middle"
      }));
    }
    if (hasSub) {
      parts.push(u.renderTextLines(u.wrapText(cfg.subLabel, 28).slice(0, 1), textCenterX, cy + 22, sSize * 1.2, {
        fill: "rgba(255,255,255,0.9)",
        "font-size": u.fmt(sSize),
        "text-anchor": "middle"
      }));
    }

    return parts.join("");
  }

  function renderBracketCallout(width, height, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var isLeft = cfg.direction === "left";
    var braceColor = cfg.useGradient ? "url(#" + idPrefix + "-grad-v)" : theme.primary;

    var items = String(cfg.subLabel || "")
      .split(/[\n|,，、]+/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    if (!items.length) {
      items = ["需求调研与拆解", "核心架构设计", "上线验证闭环"];
    }
    if (items.length > 4) items = items.slice(0, 4);

    var parts = [];
    var itemW = 260;
    var itemH = 48;
    var itemGap = 14;
    var totalItemsH = items.length * itemH + (items.length - 1) * itemGap;
    var itemsStartY = (height - totalItemsH) / 2;

    var itemsX = isLeft ? width - 90 - itemW : 90;
    var braceX = isLeft ? itemsX - 24 : itemsX + itemW + 24;
    var braceTipX = isLeft ? braceX - 28 : braceX + 28;
    var cy = height / 2;
    var topY = itemsStartY + 14;
    var botY = itemsStartY + totalItemsH - 14;
    var midTopY = (topY + cy) / 2;
    var midBotY = (cy + botY) / 2;
    var braceSwing = isLeft ? -16 : 16;

    // Render grouped item cards
    for (var i = 0; i < items.length; i++) {
      var iy = itemsStartY + i * (itemH + itemGap);
      var iColor = theme.palette[i % theme.palette.length];
      parts.push(u.roundedRect(itemsX, iy, itemW, itemH, 12, {
        fill: cardSurfaceFill(theme),
        stroke: theme.border,
        "stroke-width": "1.5",
        filter: shadowAttr
      }));
      parts.push(u.roundedRect(itemsX + 12, iy + 14, 5, itemH - 28, 2.5, { fill: iColor }));
      var iSize = Math.round(13.5 * scale);
      parts.push(u.renderTextLines(u.wrapText(items[i], 16).slice(0, 1), itemsX + 28, iy + 30, 18, {
        fill: theme.text,
        "font-size": u.fmt(iSize),
        "font-weight": "600"
      }));
    }

    // Smooth curly brace path
    var braceD = [
      "M", u.fmt(braceX), u.fmt(topY),
      "C", u.fmt(braceX + braceSwing), u.fmt(topY), u.fmt(braceX + braceSwing), u.fmt(midTopY), u.fmt(braceTipX), u.fmt(cy),
      "C", u.fmt(braceX + braceSwing), u.fmt(midBotY), u.fmt(braceX + braceSwing), u.fmt(botY), u.fmt(braceX), u.fmt(botY)
    ].join(" ");

    parts.push('<path d="' + braceD + '" fill="none" stroke="' + u.esc(braceColor) + '" stroke-width="' + u.fmt(Math.max(4, cfg.strokeWidth * 0.65)) + '" stroke-linecap="round" stroke-linejoin="round"' + (cfg.dashed ? ' stroke-dasharray="8 6"' : '') + "/>");

    // Connecting short pointer from brace tip to summary card
    var summaryW = 240;
    var summaryH = 110;
    var summaryX = isLeft ? braceTipX - 46 - summaryW : braceTipX + 46;
    var summaryY = cy - summaryH / 2;
    var arrowEndX = isLeft ? summaryX + summaryW + 8 : summaryX - 8;

    parts.push('<line x1="' + u.fmt(braceTipX) + '" y1="' + u.fmt(cy) + '" x2="' + u.fmt(isLeft ? arrowEndX + 6 : arrowEndX - 6) + '" y2="' + u.fmt(cy) + '" stroke="' + u.esc(theme.primary) + '" stroke-width="3" stroke-linecap="round"/>');
    parts.push(renderArrowHeadElement(arrowEndX, cy, isLeft ? Math.PI : 0, 13, cfg.headStyle, theme.primary, 4, u));

    // Summary badge
    parts.push(u.roundedRect(summaryX, summaryY, summaryW, summaryH, 16, {
      fill: "url(#" + idPrefix + "-grad)",
      filter: shadowAttr
    }));
    var sLines = u.wrapText(cfg.label || "核心结论汇总", 12).slice(0, 2);
    var lSize = Math.round(17.5 * scale);
    parts.push(u.renderTextLines(sLines, summaryX + summaryW / 2, cy - (sLines.length - 1) * lSize * 0.6 + 6, lSize * 1.3, {
      fill: "#FFFFFF",
      "font-size": u.fmt(lSize),
      "font-weight": "700",
      "text-anchor": "middle"
    }));

    return parts.join("");
  }

  function renderDashedPointer(width, height, cfg, theme, idPrefix, u) {
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var strokeColor = cfg.useGradient ? "url(#" + idPrefix + "-grad)" : theme.primary;
    var headColor = cfg.useGradient ? theme.secondary : theme.primary;
    var dashPattern = cfg.dashed !== false ? (cfg.strokeWidth * 1.6) + " " + (cfg.strokeWidth * 1.2) : null;
    var isLeft = cfg.direction === "left";

    var startX = isLeft ? width - 120 : 120;
    var startY = height - 96;
    var elbowY = u.clamp(120 - (cfg.curvature / 100) * 55, 68, height - 150);
    var endX = isLeft ? 210 : width - 210;
    var endY = elbowY;

    var headSize = Math.max(13, cfg.strokeWidth * 2.0);
    var endAngle = isLeft ? Math.PI : 0;
    var trim = cfg.headStyle === "classic" ? 2 : headSize * 0.58;
    var lineEndX = endX - Math.cos(endAngle) * trim;

    // Rounded elbow path
    var r = 24;
    var sxDir = isLeft ? -1 : 1;
    var elbowD = [
      "M", u.fmt(startX), u.fmt(startY),
      "L", u.fmt(startX), u.fmt(elbowY + r),
      "Q", u.fmt(startX), u.fmt(elbowY), u.fmt(startX + sxDir * r), u.fmt(elbowY),
      "L", u.fmt(lineEndX), u.fmt(endY)
    ].join(" ");

    var parts = [];
    // Anchor target dot
    parts.push('<circle cx="' + u.fmt(startX) + '" cy="' + u.fmt(startY) + '" r="18" fill="' + u.hexToRgba(theme.primary, 0.16) + '"/>');
    parts.push('<circle cx="' + u.fmt(startX) + '" cy="' + u.fmt(startY) + '" r="8" fill="' + u.esc(theme.primary) + '" stroke="' + u.esc(cardSurfaceFill(theme)) + '" stroke-width="3"/>');

    parts.push('<path d="' + elbowD + '" fill="none" stroke="' + u.esc(strokeColor) + '" stroke-width="' + u.fmt(cfg.strokeWidth) + '" stroke-linecap="round" stroke-linejoin="round"' + (dashPattern ? ' stroke-dasharray="' + dashPattern + '"' : '') + (shadowAttr ? ' filter="' + shadowAttr + '"' : '') + "/>");
    parts.push(renderArrowHeadElement(endX, endY, endAngle, headSize, cfg.headStyle, headColor, cfg.strokeWidth, u));

    // Annotation card near arrow target
    var cardX = isLeft ? endX - 10 : endX + 12;
    var cardCenterX = isLeft ? endX - 120 : endX + 110;
    cardCenterX = u.clamp(cardCenterX, 140, width - 140);
    parts.push(renderPillBadge(cardCenterX, endY, cfg.label, cfg.subLabel, theme, cfg, idPrefix, u, false));

    return parts.join("");
  }

  function renderArrow(config, theme) {
    var u = getUtils();
    var cfg = config || {};
    var activeTheme = theme || PPTStudio.getTheme(cfg.themeId || "business_blue", cfg.customPrimary);
    var width = 800;
    var height = 400;
    var idPrefix = u.uid("ar");

    var normalizedCfg = {
      subType: cfg.subType || "curved_arc",
      label: cfg.label !== undefined ? String(cfg.label) : "关键跃迁",
      subLabel: cfg.subLabel !== undefined ? String(cfg.subLabel) : "",
      strokeWidth: u.clamp(cfg.strokeWidth === undefined ? 7 : cfg.strokeWidth, 2, 24),
      curvature: u.clamp(cfg.curvature === undefined ? 45 : cfg.curvature, -100, 100),
      headStyle: cfg.headStyle || "stealth",
      dashed: Boolean(cfg.dashed),
      useGradient: cfg.useGradient !== false,
      showShadow: cfg.showShadow !== false,
      transparentBg: Boolean(cfg.transparentBg),
      fontScale: u.clamp(cfg.fontScale === undefined ? 1 : cfg.fontScale, 0.75, 1.4),
      direction: cfg.direction || "right"
    };

    var content = "";
    switch (normalizedCfg.subType) {
      case "stepped_growth":
        content = renderSteppedGrowth(width, height, normalizedCfg, activeTheme, idPrefix, u);
        break;
      case "bidirectional":
        content = renderBidirectional(width, height, normalizedCfg, activeTheme, idPrefix, u);
        break;
      case "loop_cycle":
        content = renderLoopCycle(width, height, normalizedCfg, activeTheme, idPrefix, u);
        break;
      case "ribbon_chevron":
        content = renderRibbonChevron(width, height, normalizedCfg, activeTheme, idPrefix, u);
        break;
      case "bracket_callout":
        content = renderBracketCallout(width, height, normalizedCfg, activeTheme, idPrefix, u);
        break;
      case "dashed_pointer":
        content = renderDashedPointer(width, height, normalizedCfg, activeTheme, idPrefix, u);
        break;
      default:
        content = renderCurvedArc(width, height, normalizedCfg, activeTheme, idPrefix, u);
        break;
    }

    var defs = u.buildDefs({
      idPrefix: idPrefix,
      gradient: activeTheme.gradient,
      shadow: normalizedCfg.showShadow,
      shadowOpacity: activeTheme.isDark ? 0.34 : 0.14
    });

    var svg = u.wrapSvg({
      width: width,
      height: height,
      defs: defs,
      content: content,
      theme: activeTheme,
      transparentBg: normalizedCfg.transparentBg,
      cornerRadius: 16
    });

    return { svg: svg, width: width, height: height };
  }

  PPTStudio.renderArrow = renderArrow;
})(window);
