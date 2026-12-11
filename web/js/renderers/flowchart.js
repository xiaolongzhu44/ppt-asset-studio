(function (global) {
  "use strict";

  var PPTStudio = global.PPTStudio = global.PPTStudio || {};

  function getUtils() {
    return PPTStudio.svgUtils;
  }

  function normalizeNodes(nodes) {
    if (!Array.isArray(nodes)) return [];
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i] || {};
      out.push({
        label: n.label !== undefined && n.label !== null ? String(n.label) : "节点 " + (i + 1),
        desc: n.desc !== undefined && n.desc !== null ? String(n.desc) : "",
        tag: n.tag !== undefined && n.tag !== null ? String(n.tag) : ""
      });
    }
    return out;
  }

  function padNum(idx) {
    var n = idx + 1;
    return n < 10 ? "0" + n : String(n);
  }

  function cardSurfaceFill(theme) {
    return theme.isDark ? theme.surface : "#FFFFFF";
  }

  function renderEmptyState(width, height, theme, u) {
    var cx = width / 2;
    var cy = height / 2 + 12;
    var parts = [];
    parts.push(u.roundedRect(cx - 180, cy - 64, 360, 128, 16, {
      fill: cardSurfaceFill(theme),
      stroke: theme.border,
      "stroke-width": "1.5",
      "stroke-dasharray": "6 5"
    }));
    parts.push(u.renderTextLines(["暂无流程节点"], cx, cy - 4, 24, {
      fill: theme.text,
      "font-size": "18",
      "font-weight": "700",
      "text-anchor": "middle"
    }));
    parts.push(u.renderTextLines(["请在右侧面板点击“添加节点”开始编辑"], cx, cy + 24, 20, {
      fill: theme.mutedText,
      "font-size": "13",
      "text-anchor": "middle"
    }));
    return parts.join("");
  }

  function renderTagPill(x, y, text, color, u, scale, alignRight) {
    if (!text) return { svg: "", width: 0 };
    var fontSize = Math.round(11 * scale);
    var textW = u.measureText(text, fontSize);
    var pw = Math.max(40, Math.round(textW + 18));
    var ph = Math.round(22 * scale);
    var rx = alignRight ? x - pw : x;
    var svg = [
      u.roundedRect(rx, y, pw, ph, ph / 2, {
        fill: u.hexToRgba(color, 0.14),
        stroke: u.hexToRgba(color, 0.3),
        "stroke-width": "1"
      }),
      u.renderTextLines([text], rx + pw / 2, y + ph * 0.68, ph, {
        fill: color,
        "font-size": u.fmt(fontSize),
        "font-weight": "600",
        "text-anchor": "middle"
      })
    ].join("");
    return { svg: svg, width: pw, height: ph };
  }

  function renderHorizontalSteps(nodes, width, startY, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var r = cfg.cornerRadius;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var padX = 44;
    var count = nodes.length;
    var rows = count > 5 ? 2 : 1;
    var perRow = Math.ceil(count / rows);
    var gapX = count <= 3 ? 34 : 26;
    var gapY = 36;
    var availW = width - padX * 2;
    var cardW = Math.min(250, Math.floor((availW - gapX * (perRow - 1)) / perRow));
    var totalRowW = perRow * cardW + (perRow - 1) * gapX;
    var originX = (width - totalRowW) / 2;

    var availH = 540 - startY - 36;
    var cardH = rows === 1 ? Math.min(310, Math.max(210, availH - 20)) : Math.min(185, Math.floor((availH - gapY) / 2));
    var totalContentH = rows * cardH + (rows - 1) * gapY;
    var originY = startY + Math.max(8, (availH - totalContentH) / 2);

    var parts = [];
    var centers = [];

    for (var i = 0; i < count; i++) {
      var row = Math.floor(i / perRow);
      var col = i % perRow;
      var itemsInThisRow = row === rows - 1 ? count - row * perRow : perRow;
      var rowW = itemsInThisRow * cardW + (itemsInThisRow - 1) * gapX;
      var rowStartX = (width - rowW) / 2;

      var cx = rowStartX + col * (cardW + gapX);
      var cy = originY + row * (cardH + gapY);
      var node = nodes[i];
      var color = theme.palette[i % theme.palette.length];

      centers.push({
        x: cx,
        y: cy,
        w: cardW,
        h: cardH,
        row: row,
        color: color
      });

      var cardGroup = [];
      cardGroup.push(u.roundedRect(cx, cy, cardW, cardH, r, {
        fill: cardSurfaceFill(theme),
        stroke: theme.border,
        "stroke-width": "1.5",
        filter: shadowAttr
      }));

      // Top accent strip
      cardGroup.push(u.topRoundedRect(cx, cy, cardW, 7, Math.min(r, 7), {
        fill: i === 0 ? "url(#" + idPrefix + "-grad)" : color
      }));

      var innerPad = 16;
      var curY = cy + 26;

      if (cfg.showNumbers) {
        var badgeR = Math.round(16 * scale);
        var bx = cx + innerPad + badgeR;
        var by = curY + badgeR - 4;
        cardGroup.push('<circle cx="' + u.fmt(bx) + '" cy="' + u.fmt(by) + '" r="' + u.fmt(badgeR) + '" fill="' + u.esc(color) + '"/>');
        cardGroup.push(u.renderTextLines([padNum(i)], bx, by + 5 * scale, 16, {
          fill: u.contrastText(color),
          "font-size": u.fmt(Math.round(13 * scale)),
          "font-weight": "700",
          "text-anchor": "middle"
        }));
      }

      if (node.tag) {
        var pill = renderTagPill(cx + cardW - innerPad, curY - 2, node.tag, color, u, scale, true);
        cardGroup.push(pill.svg);
      }

      curY += cfg.showNumbers ? 44 * scale : (node.tag ? 32 * scale : 10);

      var titleSize = Math.round(16 * scale);
      var maxTitleChars = Math.max(6, Math.floor((cardW - innerPad * 2) / titleSize));
      var titleLines = u.wrapText(node.label, maxTitleChars).slice(0, 2);
      cardGroup.push(u.renderTextLines(titleLines, cx + innerPad, curY, titleSize * 1.28, {
        fill: theme.text,
        "font-size": u.fmt(titleSize),
        "font-weight": "700"
      }));

      curY += Math.max(1, titleLines.length) * titleSize * 1.28 + 8;

      if (node.desc) {
        var descSize = Math.round(12.5 * scale);
        var maxDescChars = Math.max(8, Math.floor((cardW - innerPad * 2) / descSize));
        var maxLines = Math.max(2, Math.floor((cy + cardH - 14 - curY) / (descSize * 1.42)));
        var descLines = u.wrapText(node.desc, maxDescChars).slice(0, maxLines);
        cardGroup.push(u.renderTextLines(descLines, cx + innerPad, curY, descSize * 1.42, {
          fill: theme.mutedText,
          "font-size": u.fmt(descSize)
        }));
      }

      parts.push("<g>" + cardGroup.join("") + "</g>");
    }

    // Connectors
    for (var j = 0; j < centers.length - 1; j++) {
      var a = centers[j];
      var b = centers[j + 1];
      if (a.row === b.row) {
        var x1 = a.x + a.w + 4;
        var y1 = a.y + a.h / 2;
        var x2 = b.x - 5;
        var y2 = b.y + b.h / 2;
        parts.push('<line x1="' + u.fmt(x1) + '" y1="' + u.fmt(y1) + '" x2="' + u.fmt(x2 - 6) + '" y2="' + u.fmt(y2) + '" stroke="' + u.esc(a.color) + '" stroke-width="2.5" stroke-linecap="round"/>');
        parts.push('<path d="' + u.arrowHeadPath(x2, y2, 0, 11, "stealth") + '" fill="' + u.esc(a.color) + '"/>');
      } else {
        // Row transition connector
        var rx1 = a.x + a.w / 2;
        var ry1 = a.y + a.h + 4;
        var rx2 = b.x + b.w / 2;
        var ry2 = b.y - 5;
        var midY = (ry1 + ry2) / 2;
        parts.push('<path d="M ' + u.fmt(rx1) + " " + u.fmt(ry1) + " L " + u.fmt(rx1) + " " + u.fmt(midY) + " L " + u.fmt(rx2) + " " + u.fmt(midY) + " L " + u.fmt(rx2) + " " + u.fmt(ry2 - 5) + '" fill="none" stroke="' + u.esc(theme.primary) + '" stroke-width="2.2" stroke-dasharray="5 4" stroke-linecap="round" stroke-linejoin="round"/>');
        parts.push('<path d="' + u.arrowHeadPath(rx2, ry2, Math.PI / 2, 11, "stealth") + '" fill="' + u.esc(theme.primary) + '"/>');
      }
    }

    return { svg: parts.join(""), height: Math.max(540, Math.round(originY + totalContentH + 36)) };
  }

  function renderVerticalTimeline(nodes, width, startY, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var r = cfg.cornerRadius;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var count = nodes.length;
    var rowH = count <= 4 ? 92 : 84;
    var gapY = 16;
    var totalH = count * rowH + Math.max(0, count - 1) * gapY;
    var canvasH = Math.max(540, Math.round(startY + totalH + 44));
    var originY = startY + Math.max(12, (canvasH - startY - 32 - totalH) / 2);

    var spineX = width / 2;
    var cardW = 368;
    var stemLen = 42;
    var parts = [];

    if (count > 1) {
      var spineTop = originY + rowH / 2;
      var spineBot = originY + (count - 1) * (rowH + gapY) + rowH / 2;
      parts.push('<line x1="' + u.fmt(spineX) + '" y1="' + u.fmt(spineTop) + '" x2="' + u.fmt(spineX) + '" y2="' + u.fmt(spineBot) + '" stroke="url(#' + idPrefix + '-grad-v)" stroke-width="4" stroke-linecap="round"/>');
    }

    for (var i = 0; i < count; i++) {
      var node = nodes[i];
      var color = theme.palette[i % theme.palette.length];
      var isLeft = i % 2 === 0;
      var cy = originY + i * (rowH + gapY);
      var midY = cy + rowH / 2;
      var cardX = isLeft ? spineX - stemLen - cardW : spineX + stemLen;

      // Stem
      var sx1 = isLeft ? spineX - 16 : spineX + 16;
      var sx2 = isLeft ? cardX + cardW : cardX;
      parts.push('<line x1="' + u.fmt(sx1) + '" y1="' + u.fmt(midY) + '" x2="' + u.fmt(sx2) + '" y2="' + u.fmt(midY) + '" stroke="' + u.esc(color) + '" stroke-width="2" stroke-dasharray="4 3"/>');

      // Card
      parts.push(u.roundedRect(cardX, cy, cardW, rowH, r, {
        fill: cardSurfaceFill(theme),
        stroke: theme.border,
        "stroke-width": "1.5",
        filter: shadowAttr
      }));

      // Side accent bar
      var accentX = isLeft ? cardX + cardW - 6 : cardX;
      parts.push(u.roundedRect(accentX, cy + 12, 6, rowH - 24, 3, {
        fill: color
      }));

      // Node dot on spine
      var dotR = 17;
      parts.push('<circle cx="' + u.fmt(spineX) + '" cy="' + u.fmt(midY) + '" r="' + u.fmt(dotR + 4) + '" fill="' + u.hexToRgba(color, 0.16) + '"/>');
      parts.push('<circle cx="' + u.fmt(spineX) + '" cy="' + u.fmt(midY) + '" r="' + u.fmt(dotR) + '" fill="' + u.esc(color) + '" stroke="' + u.esc(theme.bg) + '" stroke-width="3"/>');
      if (cfg.showNumbers) {
        parts.push(u.renderTextLines([padNum(i)], spineX, midY + 5, 14, {
          fill: u.contrastText(color),
          "font-size": "12",
          "font-weight": "700",
          "text-anchor": "middle"
        }));
      }

      // Text inside card
      var pad = 18;
      var textX = cardX + pad;
      var textMaxW = cardW - pad * 2 - 8;
      var titleSize = Math.round(15 * scale);
      var descSize = Math.round(12 * scale);

      var pillW = 0;
      if (node.tag) {
        var pill = renderTagPill(cardX + cardW - pad - 4, cy + 14, node.tag, color, u, scale * 0.92, true);
        parts.push(pill.svg);
        pillW = pill.width + 8;
      }

      var titleChars = Math.max(6, Math.floor((textMaxW - pillW) / titleSize));
      var titleLines = u.wrapText(node.label, titleChars).slice(0, 1);
      parts.push(u.renderTextLines(titleLines, textX, cy + 31, titleSize * 1.2, {
        fill: theme.text,
        "font-size": u.fmt(titleSize),
        "font-weight": "700"
      }));

      if (node.desc) {
        var descChars = Math.max(10, Math.floor(textMaxW / descSize));
        var descLines = u.wrapText(node.desc, descChars).slice(0, 2);
        parts.push(u.renderTextLines(descLines, textX, cy + 54, descSize * 1.38, {
          fill: theme.mutedText,
          "font-size": u.fmt(descSize)
        }));
      }
    }

    return { svg: parts.join(""), height: canvasH };
  }

  function renderCycleLoop(nodes, width, startY, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var r = cfg.cornerRadius;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var canvasH = 560;
    var count = nodes.length;
    var cx = width / 2;
    var cy = startY + (canvasH - startY) / 2;
    var ringR = count <= 4 ? 156 : 172;
    var cardW = count <= 4 ? 196 : (count === 5 ? 176 : 162);
    var cardH = count <= 4 ? 92 : 84;
    var parts = [];

    // Subtle orbit ring
    parts.push('<circle cx="' + u.fmt(cx) + '" cy="' + u.fmt(cy) + '" r="' + u.fmt(ringR) + '" fill="none" stroke="' + u.esc(theme.border) + '" stroke-width="1.5" stroke-dasharray="5 6"/>');

    // Center hub
    var hubR = count <= 4 ? 64 : 56;
    parts.push('<circle cx="' + u.fmt(cx) + '" cy="' + u.fmt(cy) + '" r="' + u.fmt(hubR + 10) + '" fill="' + u.hexToRgba(theme.primary, 0.08) + '"/>');
    parts.push('<circle cx="' + u.fmt(cx) + '" cy="' + u.fmt(cy) + '" r="' + u.fmt(hubR) + '" fill="' + u.esc(cardSurfaceFill(theme)) + '" stroke="url(#' + idPrefix + '-grad)" stroke-width="3" filter="' + (shadowAttr || "") + '"/>');

    var hubLabel = cfg.title ? cfg.title : "核心闭环";
    var hubLines = u.wrapText(hubLabel, 6).slice(0, 2);
    var hubFontSize = Math.round(14 * scale);
    parts.push(u.renderTextLines(hubLines, cx, cy - (hubLines.length - 1) * hubFontSize * 0.6 + 5, hubFontSize * 1.25, {
      fill: theme.text,
      "font-size": u.fmt(hubFontSize),
      "font-weight": "700",
      "text-anchor": "middle"
    }));

    // Curved directional arcs between adjacent nodes
    if (count >= 2) {
      var stepDeg = 360 / count;
      var angularGap = Math.min(stepDeg * 0.28, count <= 3 ? 28 : 22);
      for (var a = 0; a < count; a++) {
        var aStart = a * stepDeg + angularGap;
        var aEnd = (a + 1) * stepDeg - angularGap;
        if (aEnd > aStart + 4) {
          var arcColor = theme.palette[a % theme.palette.length];
          var arcD = u.describeArc(cx, cy, ringR, aStart, aEnd, 1);
          parts.push('<path d="' + arcD + '" fill="none" stroke="' + u.esc(arcColor) + '" stroke-width="3" stroke-linecap="round"/>');
          var tipPt = u.polarToCartesian(cx, cy, ringR, aEnd);
          var tangentRad = (aEnd * Math.PI) / 180;
          parts.push('<path d="' + u.arrowHeadPath(tipPt.x, tipPt.y, tangentRad, 11, "stealth") + '" fill="' + u.esc(arcColor) + '"/>');
        }
      }
    }

    // Node cards
    for (var i = 0; i < count; i++) {
      var angle = (360 / count) * i;
      var pos = u.polarToCartesian(cx, cy, ringR, angle);
      var nx = u.clamp(pos.x - cardW / 2, 24, width - cardW - 24);
      var ny = u.clamp(pos.y - cardH / 2, startY + 4, canvasH - cardH - 16);
      var node = nodes[i];
      var color = theme.palette[i % theme.palette.length];

      parts.push(u.roundedRect(nx, ny, cardW, cardH, r, {
        fill: cardSurfaceFill(theme),
        stroke: color,
        "stroke-width": "1.8",
        filter: shadowAttr
      }));

      if (cfg.showNumbers) {
        parts.push('<circle cx="' + u.fmt(nx + 20) + '" cy="' + u.fmt(ny + 22) + '" r="12" fill="' + u.esc(color) + '"/>');
        parts.push(u.renderTextLines([padNum(i)], nx + 20, ny + 26, 12, {
          fill: u.contrastText(color),
          "font-size": "10.5",
          "font-weight": "700",
          "text-anchor": "middle"
        }));
      }

      var titleX = cfg.showNumbers ? nx + 38 : nx + 14;
      var titleSize = Math.round(14 * scale);
      var maxTitleChars = Math.max(5, Math.floor((nx + cardW - 12 - titleX) / titleSize));
      var tLines = u.wrapText(node.label, maxTitleChars).slice(0, 1);
      parts.push(u.renderTextLines(tLines, titleX, ny + 27, titleSize * 1.2, {
        fill: theme.text,
        "font-size": u.fmt(titleSize),
        "font-weight": "700"
      }));

      if (node.desc) {
        var descSize = Math.round(11.5 * scale);
        var maxDescChars = Math.max(7, Math.floor((cardW - 24) / descSize));
        var dLines = u.wrapText(node.desc, maxDescChars).slice(0, 2);
        parts.push(u.renderTextLines(dLines, nx + 14, ny + 49, descSize * 1.35, {
          fill: theme.mutedText,
          "font-size": u.fmt(descSize)
        }));
      }
    }

    return { svg: parts.join(""), height: canvasH };
  }

  function renderPyramidFunnel(nodes, width, startY, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var r = cfg.cornerRadius;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var count = nodes.length;
    var rowGap = 10;
    var minTierH = count <= 4 ? 76 : (count === 5 ? 64 : 56);
    var availH = Math.max(360, count * minTierH + (count - 1) * rowGap);
    var canvasH = Math.max(540, Math.round(startY + availH + 36));
    var topY = startY + Math.max(10, (canvasH - startY - 24 - availH) / 2);
    var tierH = (availH - (count - 1) * rowGap) / count;

    var pyrCenterX = 275;
    var topWidth = count === 1 ? 260 : 88;
    var bottomWidth = 370;
    var calloutX = 515;
    var calloutW = width - calloutX - 44;

    var parts = [];

    for (var i = 0; i < count; i++) {
      var node = nodes[i];
      var color = theme.palette[i % theme.palette.length];
      var t0 = i / count;
      var t1 = (i + 1) / count;
      var wTop = topWidth + (bottomWidth - topWidth) * t0;
      var wBot = topWidth + (bottomWidth - topWidth) * t1;
      var y0 = topY + i * (tierH + rowGap);
      var y1 = y0 + tierH;

      var xTopL = pyrCenterX - wTop / 2;
      var xTopR = pyrCenterX + wTop / 2;
      var xBotL = pyrCenterX - wBot / 2;
      var xBotR = pyrCenterX + wBot / 2;

      var trapD = [
        "M", u.fmt(xTopL), u.fmt(y0),
        "L", u.fmt(xTopR), u.fmt(y0),
        "L", u.fmt(xBotR), u.fmt(y1),
        "L", u.fmt(xBotL), u.fmt(y1),
        "Z"
      ].join(" ");

      parts.push('<path d="' + trapD + '" fill="' + u.esc(color) + '" filter="' + (shadowAttr || "") + '"/>');

      var midTierY = (y0 + y1) / 2;
      var tierText = cfg.showNumbers ? padNum(i) : (node.tag || node.label.slice(0, 4));
      if (wBot > 160 && node.label && !cfg.showNumbers) {
        tierText = node.label;
      } else if (wBot > 175 && cfg.showNumbers) {
        tierText = padNum(i) + " " + node.label;
      }
      var maxTierChars = Math.max(2, Math.floor((wTop + wBot) * 0.42 / (13 * scale)));
      var tierDisplay = u.wrapText(tierText, maxTierChars)[0] || padNum(i);

      parts.push(u.renderTextLines([tierDisplay], pyrCenterX, midTierY + 5, 16, {
        fill: u.contrastText(color),
        "font-size": u.fmt(Math.round(13.5 * scale)),
        "font-weight": "700",
        "text-anchor": "middle"
      }));

      // Leader line
      var edgeRightX = (xTopR + xBotR) / 2 + 6;
      parts.push('<line x1="' + u.fmt(edgeRightX) + '" y1="' + u.fmt(midTierY) + '" x2="' + u.fmt(calloutX - 8) + '" y2="' + u.fmt(midTierY) + '" stroke="' + u.esc(color) + '" stroke-width="1.8" stroke-dasharray="4 3"/>');
      parts.push('<circle cx="' + u.fmt(calloutX - 6) + '" cy="' + u.fmt(midTierY) + '" r="3.5" fill="' + u.esc(color) + '"/>');

      // Right callout card
      parts.push(u.roundedRect(calloutX, y0, calloutW, tierH, Math.min(r, 12), {
        fill: cardSurfaceFill(theme),
        stroke: theme.border,
        "stroke-width": "1.3",
        filter: shadowAttr
      }));
      parts.push(u.roundedRect(calloutX, y0 + 8, 5, tierH - 16, 2.5, {
        fill: color
      }));

      var tx = calloutX + 18;
      var tagOffset = 0;
      if (node.tag) {
        var pill = renderTagPill(calloutX + calloutW - 14, y0 + 10, node.tag, color, u, scale * 0.88, true);
        parts.push(pill.svg);
        tagOffset = pill.width + 10;
      }

      var titleSize = Math.round(14.5 * scale);
      var tChars = Math.max(6, Math.floor((calloutW - 32 - tagOffset) / titleSize));
      var tLine = u.wrapText(node.label, tChars).slice(0, 1);
      parts.push(u.renderTextLines(tLine, tx, y0 + Math.min(26, tierH * 0.42), titleSize * 1.2, {
        fill: theme.text,
        "font-size": u.fmt(titleSize),
        "font-weight": "700"
      }));

      if (node.desc) {
        var descSize = Math.round(11.8 * scale);
        var dChars = Math.max(10, Math.floor((calloutW - 32) / descSize));
        var dLines = u.wrapText(node.desc, dChars).slice(0, tierH > 64 ? 2 : 1);
        parts.push(u.renderTextLines(dLines, tx, y0 + Math.min(48, tierH * 0.72), descSize * 1.32, {
          fill: theme.mutedText,
          "font-size": u.fmt(descSize)
        }));
      }
    }

    return { svg: parts.join(""), height: canvasH };
  }

  function renderMatrix2x2(nodes, width, startY, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var r = cfg.cornerRadius;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var canvasH = 560;
    var padX = 54;
    var centerGap = 24;
    var availW = width - padX * 2;
    var availH = canvasH - startY - 36;
    var boxW = (availW - centerGap) / 2;
    var boxH = (availH - centerGap) / 2;
    var cx = width / 2;
    var cy = startY + availH / 2;

    var parts = [];

    // Quadrant cards (4 slots)
    for (var i = 0; i < 4; i++) {
      var col = i % 2;
      var row = Math.floor(i / 2);
      var bx = padX + col * (boxW + centerGap);
      var by = startY + row * (boxH + centerGap);
      var node = nodes[i];
      var color = theme.palette[i % theme.palette.length];

      if (!node) {
        parts.push(u.roundedRect(bx, by, boxW, boxH, r, {
          fill: u.hexToRgba(theme.surface, 0.5),
          stroke: theme.border,
          "stroke-width": "1.2",
          "stroke-dasharray": "5 5"
        }));
        continue;
      }

      parts.push(u.roundedRect(bx, by, boxW, boxH, r, {
        fill: cardSurfaceFill(theme),
        stroke: u.hexToRgba(color, 0.35),
        "stroke-width": "1.6",
        filter: shadowAttr
      }));

      // Top colored header band
      parts.push(u.topRoundedRect(bx, by, boxW, 42, r, {
        fill: u.hexToRgba(color, theme.isDark ? 0.24 : 0.1)
      }));
      parts.push('<line x1="' + u.fmt(bx) + '" y1="' + u.fmt(by + 42) + '" x2="' + u.fmt(bx + boxW) + '" y2="' + u.fmt(by + 42) + '" stroke="' + u.esc(u.hexToRgba(color, 0.25)) + '" stroke-width="1"/>');

      var badgeText = node.tag || (cfg.showNumbers ? padNum(i) : "");
      var labelX = bx + 18;
      if (badgeText) {
        var pill = renderTagPill(bx + 14, by + 10, badgeText, color, u, scale * 0.9, false);
        parts.push(pill.svg);
        labelX = bx + 22 + pill.width;
      }

      var titleSize = Math.round(15 * scale);
      var titleChars = Math.max(5, Math.floor((bx + boxW - 14 - labelX) / titleSize));
      var titleLine = u.wrapText(node.label, titleChars).slice(0, 1);
      parts.push(u.renderTextLines(titleLine, labelX, by + 27, titleSize * 1.2, {
        fill: theme.text,
        "font-size": u.fmt(titleSize),
        "font-weight": "700"
      }));

      // Bullet items from desc
      if (node.desc) {
        var rawItems = node.desc.split(/[\n；;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
        if (!rawItems.length) rawItems = [node.desc];
        var itemSize = Math.round(12.5 * scale);
        var itemY = by + 68;
        var maxItemY = by + boxH - 14;
        var itemChars = Math.max(10, Math.floor((boxW - 52) / itemSize));

        for (var b = 0; b < rawItems.length && itemY < maxItemY; b++) {
          var wrapped = u.wrapText(rawItems[b], itemChars).slice(0, 2);
          parts.push('<circle cx="' + u.fmt(bx + 22) + '" cy="' + u.fmt(itemY - 4) + '" r="3.2" fill="' + u.esc(color) + '"/>');
          parts.push(u.renderTextLines(wrapped, bx + 33, itemY, itemSize * 1.38, {
            fill: theme.mutedText,
            "font-size": u.fmt(itemSize)
          }));
          itemY += wrapped.length * itemSize * 1.38 + 7;
        }
      }
    }

    // Center crosshairs & arrows
    parts.push('<line x1="' + u.fmt(padX - 14) + '" y1="' + u.fmt(cy) + '" x2="' + u.fmt(width - padX + 12) + '" y2="' + u.fmt(cy) + '" stroke="' + u.esc(theme.mutedText) + '" stroke-width="1.6" stroke-opacity="0.45"/>');
    parts.push('<path d="' + u.arrowHeadPath(width - padX + 16, cy, 0, 9, "triangle") + '" fill="' + u.esc(theme.mutedText) + '" fill-opacity="0.6"/>');
    parts.push('<line x1="' + u.fmt(cx) + '" y1="' + u.fmt(startY + availH + 10) + '" x2="' + u.fmt(cx) + '" y2="' + u.fmt(startY - 8) + '" stroke="' + u.esc(theme.mutedText) + '" stroke-width="1.6" stroke-opacity="0.45"/>');
    parts.push('<path d="' + u.arrowHeadPath(cx, startY - 12, -Math.PI / 2, 9, "triangle") + '" fill="' + u.esc(theme.mutedText) + '" fill-opacity="0.6"/>');

    return { svg: parts.join(""), height: canvasH };
  }

  function renderCompareSplit(nodes, width, startY, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var r = cfg.cornerRadius;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var canvasH = 540;
    var padX = 48;
    var vsGap = 52;
    var colW = (width - padX * 2 - vsGap) / 2;
    var colH = canvasH - startY - 36;
    var leftX = padX;
    var rightX = padX + colW + vsGap;

    var leftNode = nodes[0] || { label: "方案 A", desc: "", tag: "现状" };
    var rightNode = nodes[1] || { label: "方案 B", desc: "", tag: "升级" };

    // If >2 nodes, collect remaining nodes as extra rows in left/right
    var leftExtra = [];
    var rightExtra = [];
    if (nodes.length > 2) {
      var half = Math.ceil(nodes.length / 2);
      leftNode = nodes[0];
      for (var i = 1; i < half; i++) leftExtra.push(nodes[i]);
      rightNode = nodes[half];
      for (var j = half + 1; j < nodes.length; j++) rightExtra.push(nodes[j]);
    }

    var parts = [];
    var cols = [
      { x: leftX, node: leftNode, extra: leftExtra, color: theme.palette[5] || theme.mutedText, isHighlight: false },
      { x: rightX, node: rightNode, extra: rightExtra, color: theme.primary, isHighlight: true }
    ];

    for (var c = 0; c < cols.length; c++) {
      var col = cols[c];
      parts.push(u.roundedRect(col.x, startY, colW, colH, r, {
        fill: cardSurfaceFill(theme),
        stroke: col.isHighlight ? col.color : theme.border,
        "stroke-width": col.isHighlight ? "2" : "1.5",
        filter: shadowAttr
      }));

      // Header banner
      var headH = 66;
      parts.push(u.topRoundedRect(col.x, startY, colW, headH, r, {
        fill: col.isHighlight ? "url(#" + idPrefix + "-grad)" : u.hexToRgba(col.color, 0.16)
      }));

      var headTextColor = col.isHighlight ? "#FFFFFF" : theme.text;
      if (col.node.tag) {
        var pillColor = col.isHighlight ? "#FFFFFF" : col.color;
        var pillBg = col.isHighlight ? "rgba(255,255,255,0.22)" : u.hexToRgba(col.color, 0.15);
        var pFontSize = Math.round(11 * scale);
        var pw = Math.max(42, Math.round(u.measureText(col.node.tag, pFontSize) + 18));
        parts.push(u.roundedRect(col.x + colW - pw - 16, startY + 21, pw, 24, 12, { fill: pillBg }));
        parts.push(u.renderTextLines([col.node.tag], col.x + colW - pw / 2 - 16, startY + 37, 14, {
          fill: pillColor,
          "font-size": u.fmt(pFontSize),
          "font-weight": "600",
          "text-anchor": "middle"
        }));
      }

      var hSize = Math.round(18 * scale);
      parts.push(u.renderTextLines(u.wrapText(col.node.label, 14).slice(0, 1), col.x + 22, startY + 40, 22, {
        fill: headTextColor,
        "font-size": u.fmt(hSize),
        "font-weight": "700"
      }));

      // Items inside column
      var bullets = [];
      if (col.node.desc) {
        var splitDesc = col.node.desc.split(/[\n；;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
        for (var d = 0; d < splitDesc.length; d++) {
          bullets.push({ title: splitDesc[d], sub: "" });
        }
      }
      for (var e = 0; e < col.extra.length; e++) {
        bullets.push({ title: col.extra[e].label, sub: col.extra[e].desc });
      }

      var curY = startY + headH + 24;
      var itemSize = Math.round(13.5 * scale);
      var subSize = Math.round(11.8 * scale);
      var itemChars = Math.max(10, Math.floor((colW - 64) / itemSize));

      for (var b = 0; b < bullets.length && curY < startY + colH - 22; b++) {
        var item = bullets[b];
        var iconBg = col.isHighlight ? u.hexToRgba(theme.primary, 0.14) : u.hexToRgba(theme.mutedText, 0.14);
        var iconColor = col.isHighlight ? theme.primary : theme.mutedText;
        parts.push('<circle cx="' + u.fmt(col.x + 28) + '" cy="' + u.fmt(curY - 4) + '" r="10" fill="' + iconBg + '"/>');
        var mark = col.isHighlight ? "✓" : "•";
        parts.push(u.renderTextLines([mark], col.x + 28, curY, 14, {
          fill: iconColor,
          "font-size": "12",
          "font-weight": "700",
          "text-anchor": "middle"
        }));

        var lines = u.wrapText(item.title, itemChars).slice(0, 2);
        parts.push(u.renderTextLines(lines, col.x + 48, curY, itemSize * 1.38, {
          fill: theme.text,
          "font-size": u.fmt(itemSize),
          "font-weight": item.sub ? "700" : "500"
        }));
        curY += lines.length * itemSize * 1.38;

        if (item.sub) {
          var sLines = u.wrapText(item.sub, itemChars + 2).slice(0, 2);
          parts.push(u.renderTextLines(sLines, col.x + 48, curY + 2, subSize * 1.35, {
            fill: theme.mutedText,
            "font-size": u.fmt(subSize)
          }));
          curY += sLines.length * subSize * 1.35;
        }
        curY += 14;
      }
    }

    // Center VS badge
    var vsCx = width / 2;
    var vsCy = startY + colH / 2;
    parts.push('<circle cx="' + u.fmt(vsCx) + '" cy="' + u.fmt(vsCy) + '" r="28" fill="' + u.esc(cardSurfaceFill(theme)) + '" stroke="' + u.esc(theme.primary) + '" stroke-width="2.5" filter="' + (shadowAttr || "") + '"/>');
    parts.push(u.renderTextLines(["VS"], vsCx, vsCy + 6, 20, {
      fill: theme.primary,
      "font-size": "17",
      "font-weight": "800",
      "text-anchor": "middle"
    }));

    return { svg: parts.join(""), height: canvasH };
  }

  function renderOrgTree(nodes, width, startY, cfg, theme, idPrefix, u) {
    var scale = cfg.fontScale;
    var r = cfg.cornerRadius;
    var shadowAttr = cfg.showShadow ? 'url(#' + idPrefix + '-shadow)' : null;
    var root = nodes[0];
    var children = nodes.slice(1);
    var parts = [];

    var rootW = 260;
    var rootH = 92;
    var rootX = (width - rootW) / 2;
    var rootY = startY + 8;

    // Root card
    parts.push(u.roundedRect(rootX, rootY, rootW, rootH, r, {
      fill: "url(#" + idPrefix + "-grad)",
      filter: shadowAttr
    }));
    if (root.tag) {
      var pFontSize = Math.round(10.5 * scale);
      var pw = Math.max(42, Math.round(u.measureText(root.tag, pFontSize) + 16));
      parts.push(u.roundedRect(rootX + rootW / 2 - pw / 2, rootY + 10, pw, 20, 10, {
        fill: "rgba(255,255,255,0.22)"
      }));
      parts.push(u.renderTextLines([root.tag], rootX + rootW / 2, rootY + 24, 14, {
        fill: "#FFFFFF",
        "font-size": u.fmt(pFontSize),
        "font-weight": "600",
        "text-anchor": "middle"
      }));
    }
    var rTitleY = root.tag ? rootY + 50 : rootY + 40;
    parts.push(u.renderTextLines(u.wrapText(root.label, 14).slice(0, 1), rootX + rootW / 2, rTitleY, 20, {
      fill: "#FFFFFF",
      "font-size": u.fmt(Math.round(17 * scale)),
      "font-weight": "700",
      "text-anchor": "middle"
    }));
    if (root.desc) {
      parts.push(u.renderTextLines(u.wrapText(root.desc, 18).slice(0, 1), rootX + rootW / 2, rTitleY + 22, 16, {
        fill: "rgba(255,255,255,0.88)",
        "font-size": u.fmt(Math.round(12 * scale)),
        "text-anchor": "middle"
      }));
    }

    if (!children.length) {
      return { svg: parts.join(""), height: 540 };
    }

    var count = children.length;
    var padX = 40;
    var gapX = count <= 4 ? 24 : 16;
    var childW = Math.min(220, Math.floor((width - padX * 2 - gapX * (count - 1)) / count));
    var totalW = count * childW + (count - 1) * gapX;
    var rowStartX = (width - totalW) / 2;
    var childY = rootY + rootH + 74;
    var childH = Math.min(220, 540 - childY - 34);
    var trunkY = rootY + rootH + 34;
    var rootCx = width / 2;

    // Vertical stem from root
    parts.push('<line x1="' + u.fmt(rootCx) + '" y1="' + u.fmt(rootY + rootH) + '" x2="' + u.fmt(rootCx) + '" y2="' + u.fmt(trunkY) + '" stroke="' + u.esc(theme.primary) + '" stroke-width="2.2"/>');

    if (count > 1) {
      var firstCx = rowStartX + childW / 2;
      var lastCx = rowStartX + (count - 1) * (childW + gapX) + childW / 2;
      parts.push('<line x1="' + u.fmt(firstCx) + '" y1="' + u.fmt(trunkY) + '" x2="' + u.fmt(lastCx) + '" y2="' + u.fmt(trunkY) + '" stroke="' + u.esc(theme.border) + '" stroke-width="2.2"/>');
    }

    for (var i = 0; i < count; i++) {
      var ch = children[i];
      var color = theme.palette[(i + 1) % theme.palette.length];
      var cx = rowStartX + i * (childW + gapX);
      var midX = cx + childW / 2;

      // Branch drop line
      parts.push('<line x1="' + u.fmt(midX) + '" y1="' + u.fmt(trunkY) + '" x2="' + u.fmt(midX) + '" y2="' + u.fmt(childY - 2) + '" stroke="' + u.esc(color) + '" stroke-width="2.2"/>');
      parts.push('<circle cx="' + u.fmt(midX) + '" cy="' + u.fmt(trunkY) + '" r="4" fill="' + u.esc(color) + '"/>');

      // Child card
      parts.push(u.roundedRect(cx, childY, childW, childH, r, {
        fill: cardSurfaceFill(theme),
        stroke: theme.border,
        "stroke-width": "1.5",
        filter: shadowAttr
      }));
      parts.push(u.topRoundedRect(cx, childY, childW, 6, Math.min(r, 6), {
        fill: color
      }));

      var curY = childY + 26;
      if (ch.tag) {
        var cPill = renderTagPill(cx + childW / 2 - 26, curY - 10, ch.tag, color, u, scale * 0.88, false);
        // Center tag pill
        var tagSize = Math.round(10.5 * scale);
        var tpw = Math.max(40, Math.round(u.measureText(ch.tag, tagSize) + 16));
        parts.push(u.roundedRect(midX - tpw / 2, curY - 8, tpw, 20, 10, {
          fill: u.hexToRgba(color, 0.14)
        }));
        parts.push(u.renderTextLines([ch.tag], midX, curY + 6, 14, {
          fill: color,
          "font-size": u.fmt(tagSize),
          "font-weight": "600",
          "text-anchor": "middle"
        }));
        curY += 28;
      }

      if (cfg.showNumbers) {
        parts.push(u.renderTextLines([padNum(i + 1)], midX, curY + 4, 14, {
          fill: color,
          "font-size": u.fmt(Math.round(12 * scale)),
          "font-weight": "700",
          "text-anchor": "middle"
        }));
        curY += 20;
      }

      var cTitleSize = Math.round(14.5 * scale);
      var cTitleChars = Math.max(5, Math.floor((childW - 22) / cTitleSize));
      var cTitleLines = u.wrapText(ch.label, cTitleChars).slice(0, 2);
      parts.push(u.renderTextLines(cTitleLines, midX, curY + 4, cTitleSize * 1.25, {
        fill: theme.text,
        "font-size": u.fmt(cTitleSize),
        "font-weight": "700",
        "text-anchor": "middle"
      }));
      curY += cTitleLines.length * cTitleSize * 1.25 + 10;

      if (ch.desc) {
        var cDescSize = Math.round(12 * scale);
        var cDescChars = Math.max(7, Math.floor((childW - 24) / cDescSize));
        var maxLines = Math.max(1, Math.floor((childY + childH - 12 - curY) / (cDescSize * 1.38)));
        var cDescLines = u.wrapText(ch.desc, cDescChars).slice(0, maxLines);
        parts.push(u.renderTextLines(cDescLines, midX, curY + 4, cDescSize * 1.38, {
          fill: theme.mutedText,
          "font-size": u.fmt(cDescSize),
          "text-anchor": "middle"
        }));
      }
    }

    return { svg: parts.join(""), height: 540 };
  }

  function renderFlowchart(config, theme) {
    var u = getUtils();
    var cfg = config || {};
    var activeTheme = theme || PPTStudio.getTheme(cfg.themeId || "business_blue", cfg.customPrimary);
    var width = 960;
    var subType = cfg.subType || "horizontal_steps";
    var nodes = normalizeNodes(cfg.nodes);
    var idPrefix = u.uid("fc");

    var normalizedCfg = {
      subType: subType,
      title: cfg.title || "",
      subtitle: cfg.subtitle || "",
      transparentBg: Boolean(cfg.transparentBg),
      showShadow: cfg.showShadow !== false,
      cornerRadius: u.clamp(cfg.cornerRadius === undefined ? 14 : cfg.cornerRadius, 0, 28),
      fontScale: u.clamp(cfg.fontScale === undefined ? 1 : cfg.fontScale, 0.75, 1.4),
      showNumbers: cfg.showNumbers !== false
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

    var body;
    if (!nodes.length) {
      body = { svg: renderEmptyState(width, 540, activeTheme, u), height: 540 };
    } else if (subType === "vertical_timeline") {
      body = renderVerticalTimeline(nodes, width, header.bottomY, normalizedCfg, activeTheme, idPrefix, u);
    } else if (subType === "cycle_loop") {
      body = renderCycleLoop(nodes, width, header.bottomY, normalizedCfg, activeTheme, idPrefix, u);
    } else if (subType === "pyramid_funnel") {
      body = renderPyramidFunnel(nodes, width, header.bottomY, normalizedCfg, activeTheme, idPrefix, u);
    } else if (subType === "matrix_2x2") {
      body = renderMatrix2x2(nodes, width, header.bottomY, normalizedCfg, activeTheme, idPrefix, u);
    } else if (subType === "compare_split") {
      body = renderCompareSplit(nodes, width, header.bottomY, normalizedCfg, activeTheme, idPrefix, u);
    } else if (subType === "org_tree") {
      body = renderOrgTree(nodes, width, header.bottomY, normalizedCfg, activeTheme, idPrefix, u);
    } else {
      body = renderHorizontalSteps(nodes, width, header.bottomY, normalizedCfg, activeTheme, idPrefix, u);
    }

    var height = Math.max(420, Math.round(u.num(body.height, 540)));
    var defs = u.buildDefs({
      idPrefix: idPrefix,
      gradient: activeTheme.gradient,
      shadow: normalizedCfg.showShadow,
      shadowOpacity: activeTheme.isDark ? 0.32 : 0.12
    });

    var svg = u.wrapSvg({
      width: width,
      height: height,
      defs: defs,
      content: header.svg + body.svg,
      theme: activeTheme,
      transparentBg: normalizedCfg.transparentBg,
      cornerRadius: normalizedCfg.cornerRadius
    });

    return { svg: svg, width: width, height: height };
  }

  PPTStudio.renderFlowchart = renderFlowchart;
})(window);
