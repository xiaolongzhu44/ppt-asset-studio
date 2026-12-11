(function (global) {
  "use strict";

  var PPTStudio = global.PPTStudio = global.PPTStudio || {};
  var _uidCounter = 0;

  var FONT_FAMILY = '"Microsoft YaHei", "PingFang SC", "Segoe UI", "Helvetica Neue", Arial, sans-serif';

  function uid(prefix) {
    _uidCounter += 1;
    return (prefix || "ppt") + "-" + _uidCounter;
  }

  function num(val, fallback) {
    var n = Number(val);
    return Number.isFinite(n) ? n : (fallback !== undefined ? fallback : 0);
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, num(val, min)));
  }

  function fmt(val) {
    var n = num(val, 0);
    return String(Math.round(n * 100) / 100);
  }

  function esc(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function attrsToStr(attrs) {
    if (!attrs) return "";
    var out = [];
    var keys = Object.keys(attrs);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var v = attrs[k];
      if (v === undefined || v === null || v === false) continue;
      out.push(k + '="' + esc(v) + '"');
    }
    return out.length ? " " + out.join(" ") : "";
  }

  function isWideChar(ch) {
    var code = ch.charCodeAt(0);
    return (
      (code >= 0x1100 && code <= 0x11ff) ||
      (code >= 0x2e80 && code <= 0x9fff) ||
      (code >= 0xac00 && code <= 0xd7af) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xfe30 && code <= 0xfe6f) ||
      (code >= 0xff00 && code <= 0xffef) ||
      (code >= 0x3000 && code <= 0x303f)
    );
  }

  function charUnits(ch) {
    if (ch === " " || ch === "\t") return 0.34;
    if (isWideChar(ch)) return 1.0;
    if (/[A-ZWM]/.test(ch)) return 0.68;
    if (/[ilIjtfr.,:;!|]/.test(ch)) return 0.38;
    return 0.56;
  }

  function measureUnits(text) {
    if (!text) return 0;
    var s = String(text);
    var total = 0;
    for (var i = 0; i < s.length; i++) {
      total += charUnits(s[i]);
    }
    return total;
  }

  function measureText(text, fontSize) {
    return measureUnits(text) * num(fontSize, 14);
  }

  function wrapText(text, maxChars) {
    var limit = Math.max(2, num(maxChars, 14));
    if (text === null || text === undefined) return [];
    var raw = String(text).replace(/\r\n/g, "\n").trim();
    if (!raw) return [];

    var paragraphs = raw.split("\n");
    var lines = [];

    for (var p = 0; p < paragraphs.length; p++) {
      var para = paragraphs[p].trim();
      if (!para) continue;

      var current = "";
      var currentUnits = 0;
      var i = 0;

      while (i < para.length) {
        var ch = para[i];
        var isAsciiWordChar = /[A-Za-z0-9._%+-]/.test(ch);

        if (isAsciiWordChar) {
          var j = i;
          while (j < para.length && /[A-Za-z0-9._%+-]/.test(para[j])) {
            j++;
          }
          var token = para.slice(i, j);
          var tokenUnits = measureUnits(token);

          if (current && currentUnits + tokenUnits > limit) {
            lines.push(current.trim());
            current = "";
            currentUnits = 0;
          }
          if (tokenUnits > limit) {
            for (var k = 0; k < token.length; k++) {
              var tc = token[k];
              var tu = charUnits(tc);
              if (current && currentUnits + tu > limit) {
                lines.push(current.trim());
                current = "";
                currentUnits = 0;
              }
              current += tc;
              currentUnits += tu;
            }
          } else {
            current += token;
            currentUnits += tokenUnits;
          }
          i = j;
        } else {
          var u = charUnits(ch);
          if (current && currentUnits + u > limit) {
            lines.push(current.trim());
            current = ch === " " ? "" : ch;
            currentUnits = ch === " " ? 0 : u;
          } else {
            if (!(current === "" && ch === " ")) {
              current += ch;
              currentUnits += u;
            }
          }
          i++;
        }
      }

      if (current.trim()) {
        lines.push(current.trim());
      }
    }

    return lines;
  }

  function renderTextLines(lines, x, y, lineHeight, attrs) {
    if (!lines || !lines.length) return "";
    var lh = num(lineHeight, 18);
    var baseAttrs = Object.assign({
      x: fmt(x),
      y: fmt(y),
      "font-family": FONT_FAMILY
    }, attrs || {});
    if (lines.length === 1) {
      return "<text" + attrsToStr(baseAttrs) + ">" + esc(lines[0]) + "</text>";
    }
    var spans = [];
    for (var i = 0; i < lines.length; i++) {
      var dy = i === 0 ? "0" : fmt(lh);
      spans.push('<tspan x="' + fmt(x) + '" dy="' + dy + '">' + esc(lines[i]) + "</tspan>");
    }
    return "<text" + attrsToStr(baseAttrs) + ">" + spans.join("") + "</text>";
  }

  function hexToRgba(hex, alpha) {
    var cu = PPTStudio.colorUtils;
    var rgb = cu ? cu.hexToRgb(hex) : { r: 37, g: 99, b: 235 };
    var a = clamp(alpha === undefined ? 1 : alpha, 0, 1);
    return "rgba(" + rgb.r + "," + rgb.g + "," + rgb.b + "," + fmt(a) + ")";
  }

  function mixHex(c1, c2, t) {
    var cu = PPTStudio.colorUtils;
    return cu ? cu.mixHex(c1, c2, t) : c1;
  }

  function contrastText(bgHex) {
    var cu = PPTStudio.colorUtils;
    var rgb = cu ? cu.hexToRgb(bgHex) : { r: 37, g: 99, b: 235 };
    var lum = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
    return lum > 0.62 ? "#0F172A" : "#FFFFFF";
  }

  function arrowHeadPath(tipX, tipY, angleRad, size, style) {
    var s = Math.max(6, num(size, 14));
    var st = style || "stealth";
    var cos = Math.cos(angleRad);
    var sin = Math.sin(angleRad);

    function pt(localX, localY) {
      return {
        x: tipX + localX * cos - localY * sin,
        y: tipY + localX * sin + localY * cos
      };
    }

    if (st === "classic") {
      var p1 = pt(-s, -s * 0.58);
      var p2 = pt(-s, s * 0.58);
      return (
        "M " + fmt(p1.x) + " " + fmt(p1.y) +
        " L " + fmt(tipX) + " " + fmt(tipY) +
        " L " + fmt(p2.x) + " " + fmt(p2.y)
      );
    }

    if (st === "triangle") {
      var t1 = pt(-s * 1.05, -s * 0.6);
      var t2 = pt(-s * 1.05, s * 0.6);
      return (
        "M " + fmt(tipX) + " " + fmt(tipY) +
        " L " + fmt(t1.x) + " " + fmt(t1.y) +
        " L " + fmt(t2.x) + " " + fmt(t2.y) + " Z"
      );
    }

    if (st === "rounded") {
      var r1 = pt(-s * 1.0, -s * 0.58);
      var r2 = pt(-s * 0.78, 0);
      var r3 = pt(-s * 1.0, s * 0.58);
      var c1 = pt(-s * 0.35, -s * 0.25);
      var c2 = pt(-s * 0.35, s * 0.25);
      return (
        "M " + fmt(tipX) + " " + fmt(tipY) +
        " Q " + fmt(c1.x) + " " + fmt(c1.y) + " " + fmt(r1.x) + " " + fmt(r1.y) +
        " Q " + fmt(r2.x) + " " + fmt(r2.y) + " " + fmt(r3.x) + " " + fmt(r3.y) +
        " Q " + fmt(c2.x) + " " + fmt(c2.y) + " " + fmt(tipX) + " " + fmt(tipY) + " Z"
      );
    }

    // Default: stealth
    var s1 = pt(-s * 1.15, -s * 0.62);
    var notch = pt(-s * 0.72, 0);
    var s2 = pt(-s * 1.15, s * 0.62);
    return (
      "M " + fmt(tipX) + " " + fmt(tipY) +
      " L " + fmt(s1.x) + " " + fmt(s1.y) +
      " L " + fmt(notch.x) + " " + fmt(notch.y) +
      " L " + fmt(s2.x) + " " + fmt(s2.y) + " Z"
    );
  }

  function buildDefs(opts) {
    opts = opts || {};
    var idPrefix = opts.idPrefix || uid("defs");
    var grad = opts.gradient || ["#2563EB", "#0EA5E9"];
    var angle = num(opts.gradientAngle, 0);
    var rad = (angle * Math.PI) / 180;
    var x1 = 50 - Math.cos(rad) * 50;
    var y1 = 50 - Math.sin(rad) * 50;
    var x2 = 50 + Math.cos(rad) * 50;
    var y2 = 50 + Math.sin(rad) * 50;
    var shadowOpacity = num(opts.shadowOpacity, 0.14);

    var parts = [];
    parts.push(
      '<linearGradient id="' + esc(idPrefix + "-grad") + '" x1="' + fmt(x1) + '%" y1="' + fmt(y1) + '%" x2="' + fmt(x2) + '%" y2="' + fmt(y2) + '%">' +
      '<stop offset="0%" stop-color="' + esc(grad[0]) + '"/>' +
      '<stop offset="100%" stop-color="' + esc(grad[1] || grad[0]) + '"/>' +
      "</linearGradient>"
    );

    parts.push(
      '<linearGradient id="' + esc(idPrefix + "-grad-v") + '" x1="0%" y1="0%" x2="0%" y2="100%">' +
      '<stop offset="0%" stop-color="' + esc(grad[0]) + '"/>' +
      '<stop offset="100%" stop-color="' + esc(grad[1] || grad[0]) + '"/>' +
      "</linearGradient>"
    );

    parts.push(
      '<linearGradient id="' + esc(idPrefix + "-area-grad") + '" x1="0%" y1="0%" x2="0%" y2="100%">' +
      '<stop offset="0%" stop-color="' + esc(grad[0]) + '" stop-opacity="0.30"/>' +
      '<stop offset="100%" stop-color="' + esc(grad[1] || grad[0]) + '" stop-opacity="0.02"/>' +
      "</linearGradient>"
    );

    if (opts.shadow !== false) {
      parts.push(
        '<filter id="' + esc(idPrefix + "-shadow") + '" x="-15%" y="-15%" width="135%" height="140%">' +
        '<feGaussianBlur in="SourceAlpha" stdDeviation="6"/>' +
        '<feOffset dx="0" dy="4" result="offsetblur"/>' +
        '<feComponentTransfer><feFuncA type="linear" slope="' + fmt(shadowOpacity) + '"/></feComponentTransfer>' +
        '<feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>' +
        "</filter>"
      );
    }

    if (opts.markerColor) {
      var mc = opts.markerColor;
      var hStyle = opts.headStyle || "stealth";
      var markerBody = "";
      if (hStyle === "classic") {
        markerBody = '<path d="M 2 2 L 10 6 L 2 10" fill="none" stroke="' + esc(mc) + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
      } else if (hStyle === "triangle") {
        markerBody = '<path d="M 1 1.5 L 11 6 L 1 10.5 Z" fill="' + esc(mc) + '"/>';
      } else if (hStyle === "rounded") {
        markerBody = '<path d="M 2 2 Q 7 4 11 6 Q 7 8 2 10 Q 4 6 2 2 Z" fill="' + esc(mc) + '"/>';
      } else {
        markerBody = '<path d="M 1 1.5 L 11 6 L 1 10.5 L 4 6 Z" fill="' + esc(mc) + '"/>';
      }
      parts.push(
        '<marker id="' + esc(idPrefix + "-marker-end") + '" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="7" markerHeight="7" orient="auto">' +
        markerBody +
        "</marker>"
      );
      parts.push(
        '<marker id="' + esc(idPrefix + "-marker-start") + '" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
        markerBody +
        "</marker>"
      );
    }

    if (opts.extraDefs) {
      parts.push(opts.extraDefs);
    }

    return "<defs>" + parts.join("") + "</defs>";
  }

  function roundedRect(x, y, w, h, r, attrs) {
    var rad = Math.max(0, Math.min(num(r, 0), Math.min(w, h) / 2));
    var base = Object.assign({
      x: fmt(x),
      y: fmt(y),
      width: fmt(Math.max(0, w)),
      height: fmt(Math.max(0, h)),
      rx: fmt(rad),
      ry: fmt(rad)
    }, attrs || {});
    return "<rect" + attrsToStr(base) + "/>";
  }

  function topRoundedRect(x, y, w, h, r, attrs) {
    var rw = Math.max(0, num(w, 0));
    var rh = Math.max(0, num(h, 0));
    var rad = Math.max(0, Math.min(num(r, 0), rw / 2, rh));
    if (rad <= 0.1) {
      return roundedRect(x, y, rw, rh, 0, attrs);
    }
    var x0 = x;
    var y0 = y;
    var x1 = x + rw;
    var y1 = y + rh;
    var d = [
      "M", fmt(x0), fmt(y1),
      "L", fmt(x0), fmt(y0 + rad),
      "Q", fmt(x0), fmt(y0), fmt(x0 + rad), fmt(y0),
      "L", fmt(x1 - rad), fmt(y0),
      "Q", fmt(x1), fmt(y0), fmt(x1), fmt(y0 + rad),
      "L", fmt(x1), fmt(y1),
      "Z"
    ].join(" ");
    var base = Object.assign({ d: d }, attrs || {});
    return "<path" + attrsToStr(base) + "/>";
  }

  function rightRoundedRect(x, y, w, h, r, attrs) {
    var rw = Math.max(0, num(w, 0));
    var rh = Math.max(0, num(h, 0));
    var rad = Math.max(0, Math.min(num(r, 0), rh / 2, rw));
    if (rad <= 0.1) {
      return roundedRect(x, y, rw, rh, 0, attrs);
    }
    var x0 = x;
    var y0 = y;
    var x1 = x + rw;
    var y1 = y + rh;
    var d = [
      "M", fmt(x0), fmt(y0),
      "L", fmt(x1 - rad), fmt(y0),
      "Q", fmt(x1), fmt(y0), fmt(x1), fmt(y0 + rad),
      "L", fmt(x1), fmt(y1 - rad),
      "Q", fmt(x1), fmt(y1), fmt(x1 - rad), fmt(y1),
      "L", fmt(x0), fmt(y1),
      "Z"
    ].join(" ");
    var base = Object.assign({ d: d }, attrs || {});
    return "<path" + attrsToStr(base) + "/>";
  }

  function cubicConnector(x1, y1, x2, y2, orientation, attrs) {
    var d;
    if (orientation === "vertical") {
      var my = (y1 + y2) / 2;
      d = "M " + fmt(x1) + " " + fmt(y1) +
        " C " + fmt(x1) + " " + fmt(my) + ", " + fmt(x2) + " " + fmt(my) + ", " + fmt(x2) + " " + fmt(y2);
    } else {
      var mx = (x1 + x2) / 2;
      d = "M " + fmt(x1) + " " + fmt(y1) +
        " C " + fmt(mx) + " " + fmt(y1) + ", " + fmt(mx) + " " + fmt(y2) + ", " + fmt(x2) + " " + fmt(y2);
    }
    var base = Object.assign({
      d: d,
      fill: "none"
    }, attrs || {});
    return "<path" + attrsToStr(base) + "/>";
  }

  function polarToCartesian(cx, cy, r, angleDeg) {
    var rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad)
    };
  }

  function describeArc(cx, cy, r, startAngle, endAngle, sweepFlag) {
    var start = polarToCartesian(cx, cy, r, startAngle);
    var end = polarToCartesian(cx, cy, r, endAngle);
    var delta = ((endAngle - startAngle) % 360 + 360) % 360;
    var largeArc = delta > 180 ? 1 : 0;
    var sweep = sweepFlag === undefined ? 1 : sweepFlag;
    return [
      "M", fmt(start.x), fmt(start.y),
      "A", fmt(r), fmt(r), 0, largeArc, sweep, fmt(end.x), fmt(end.y)
    ].join(" ");
  }

  function describeDonutSlice(cx, cy, rOuter, rInner, startAngle, endAngle) {
    var span = endAngle - startAngle;
    if (span >= 359.9) span = 359.9;
    var endA = startAngle + span;
    var outerStart = polarToCartesian(cx, cy, rOuter, startAngle);
    var outerEnd = polarToCartesian(cx, cy, rOuter, endA);
    var innerEnd = polarToCartesian(cx, cy, rInner, endA);
    var innerStart = polarToCartesian(cx, cy, rInner, startAngle);
    var largeArc = span > 180 ? 1 : 0;

    return [
      "M", fmt(outerStart.x), fmt(outerStart.y),
      "A", fmt(rOuter), fmt(rOuter), 0, largeArc, 1, fmt(outerEnd.x), fmt(outerEnd.y),
      "L", fmt(innerEnd.x), fmt(innerEnd.y),
      "A", fmt(rInner), fmt(rInner), 0, largeArc, 0, fmt(innerStart.x), fmt(innerStart.y),
      "Z"
    ].join(" ");
  }

  function niceTicks(minVal, maxVal, tickCount) {
    var count = Math.max(2, Math.round(num(tickCount, 5)));
    var lo = num(minVal, 0);
    var hi = num(maxVal, 100);
    if (lo === hi) {
      if (lo === 0) {
        hi = 100;
      } else if (lo > 0) {
        lo = 0;
      } else {
        hi = 0;
      }
    }
    if (lo > hi) {
      var tmp = lo;
      lo = hi;
      hi = tmp;
    }

    var range = hi - lo;
    var rawStep = range / (count - 1);
    var mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
    var norm = rawStep / mag;
    var niceNorm = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
    var step = niceNorm * mag;
    if (!Number.isFinite(step) || step <= 0) step = 1;

    var niceMin = Math.floor(lo / step) * step;
    var niceMax = Math.ceil(hi / step) * step;
    var ticks = [];
    for (var v = niceMin; v <= niceMax + step * 0.001 && ticks.length < 16; v += step) {
      var clean = Math.abs(v) < step * 1e-9 ? 0 : Math.round(v * 1e6) / 1e6;
      ticks.push(clean);
    }
    return {
      min: ticks[0],
      max: ticks[ticks.length - 1],
      step: step,
      ticks: ticks
    };
  }

  function formatNumber(val) {
    var n = num(val, 0);
    if (Math.abs(n) >= 1000 && Math.abs(n - Math.round(n)) < 0.01) {
      return Math.round(n).toLocaleString("en-US");
    }
    if (Math.abs(n - Math.round(n)) < 0.005) {
      return String(Math.round(n));
    }
    return String(Math.round(n * 100) / 100);
  }

  function renderHeader(opts) {
    opts = opts || {};
    var width = num(opts.width, 960);
    var padX = num(opts.padX, 44);
    var topY = num(opts.topY, 34);
    var theme = opts.theme;
    var scale = clamp(opts.fontScale, 0.75, 1.45);
    var align = opts.align || "left";
    var title = opts.title ? String(opts.title).trim() : "";
    var subtitle = opts.subtitle ? String(opts.subtitle).trim() : "";

    if (!title && !subtitle) {
      return { svg: "", bottomY: topY };
    }

    var parts = [];
    var curY = topY;
    var titleX = align === "center" ? width / 2 : padX + 14;
    var anchor = align === "center" ? "middle" : "start";

    if (title) {
      var titleSize = Math.round(23 * scale);
      if (align === "left") {
        parts.push(roundedRect(padX, curY - titleSize + 4, 5, titleSize + 2, 2.5, {
          fill: theme.primary
        }));
      }
      parts.push(renderTextLines([title], titleX, curY, titleSize * 1.25, {
        fill: theme.text,
        "font-size": fmt(titleSize),
        "font-weight": "700",
        "text-anchor": anchor
      }));
      curY += titleSize * 1.15;
    }

    if (subtitle) {
      var subSize = Math.round(13.5 * scale);
      var subX = align === "center" ? width / 2 : padX + 14;
      parts.push(renderTextLines([subtitle], subX, curY + 4, subSize * 1.3, {
        fill: theme.mutedText,
        "font-size": fmt(subSize),
        "font-weight": "400",
        "text-anchor": anchor
      }));
      curY += subSize * 1.5;
    }

    return {
      svg: '<g class="ppt-header">' + parts.join("") + "</g>",
      bottomY: curY + 12
    };
  }

  function wrapSvg(opts) {
    opts = opts || {};
    var width = Math.max(100, Math.round(num(opts.width, 960)));
    var height = Math.max(100, Math.round(num(opts.height, 540)));
    var theme = opts.theme || { bg: "#FFFFFF", border: "#E2E8F0" };
    var transparentBg = Boolean(opts.transparentBg);
    var r = num(opts.cornerRadius, 16);

    var bgMarkup = "";
    if (!transparentBg) {
      bgMarkup = roundedRect(1, 1, width - 2, height - 2, Math.max(8, r), {
        fill: theme.bg,
        stroke: theme.border,
        "stroke-width": "1.5"
      });
    }

    var extra = opts.extraAttrs ? attrsToStr(opts.extraAttrs) : "";
    return [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + " " + height + '" width="' + width + '" height="' + height + '" font-family="' + esc(FONT_FAMILY) + '"' + extra + ">",
      opts.defs || "",
      bgMarkup,
      opts.content || "",
      "</svg>"
    ].join("");
  }

  PPTStudio.svgUtils = {
    FONT_FAMILY: FONT_FAMILY,
    uid: uid,
    num: num,
    clamp: clamp,
    fmt: fmt,
    esc: esc,
    attrsToStr: attrsToStr,
    charUnits: charUnits,
    measureUnits: measureUnits,
    measureText: measureText,
    wrapText: wrapText,
    renderTextLines: renderTextLines,
    hexToRgba: hexToRgba,
    mixHex: mixHex,
    contrastText: contrastText,
    arrowHeadPath: arrowHeadPath,
    buildDefs: buildDefs,
    roundedRect: roundedRect,
    topRoundedRect: topRoundedRect,
    rightRoundedRect: rightRoundedRect,
    cubicConnector: cubicConnector,
    polarToCartesian: polarToCartesian,
    describeArc: describeArc,
    describeDonutSlice: describeDonutSlice,
    niceTicks: niceTicks,
    formatNumber: formatNumber,
    renderHeader: renderHeader,
    wrapSvg: wrapSvg
  };
})(window);
