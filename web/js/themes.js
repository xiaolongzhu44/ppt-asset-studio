(function (global) {
  "use strict";

  var PPTStudio = global.PPTStudio = global.PPTStudio || {};

  function normalizeHex(hex) {
    if (typeof hex !== "string") return null;
    var h = hex.trim();
    if (!h) return null;
    if (h[0] !== "#") h = "#" + h;
    if (/^#[0-9a-fA-F]{3}$/.test(h)) {
      h = "#" + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(h)) return null;
    return h.toUpperCase();
  }

  function hexToRgb(hex) {
    var norm = normalizeHex(hex) || "#2563EB";
    return {
      r: parseInt(norm.slice(1, 3), 16),
      g: parseInt(norm.slice(3, 5), 16),
      b: parseInt(norm.slice(5, 7), 16)
    };
  }

  function rgbToHex(r, g, b) {
    var clampByte = function (v) {
      return Math.max(0, Math.min(255, Math.round(v)));
    };
    var toHex = function (v) {
      var s = clampByte(v).toString(16);
      return s.length === 1 ? "0" + s : s;
    };
    return ("#" + toHex(r) + toHex(g) + toHex(b)).toUpperCase();
  }

  function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var h = 0;
    var s = 0;
    var l = (max + min) / 2;

    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r:
          h = (g - b) / d + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / d + 2;
          break;
        case b:
          h = (r - g) / d + 4;
          break;
      }
      h /= 6;
    }
    return { h: h * 360, s: s * 100, l: l * 100 };
  }

  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = Math.max(0, Math.min(100, s)) / 100;
    l = Math.max(0, Math.min(100, l)) / 100;

    var c = (1 - Math.abs(2 * l - 1)) * s;
    var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    var m = l - c / 2;
    var r = 0, g = 0, b = 0;

    if (h < 60) { r = c; g = x; b = 0; }
    else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; }
    else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }

    return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }

  function mixHex(hex1, hex2, t) {
    var a = hexToRgb(hex1);
    var b = hexToRgb(hex2);
    var k = Math.max(0, Math.min(1, t));
    return rgbToHex(
      a.r + (b.r - a.r) * k,
      a.g + (b.g - a.g) * k,
      a.b + (b.b - a.b) * k
    );
  }

  function shiftHex(hex, hueDelta, satDelta, lightDelta) {
    var rgb = hexToRgb(hex);
    var hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    return hslToHex(
      hsl.h + (hueDelta || 0),
      Math.max(12, Math.min(92, hsl.s + (satDelta || 0))),
      Math.max(16, Math.min(82, hsl.l + (lightDelta || 0)))
    );
  }

  var THEMES = [
    {
      id: "business_blue",
      name: "商务科技蓝",
      isDark: false,
      palette: ["#2563EB", "#0EA5E9", "#14B8A6", "#6366F1", "#F59E0B", "#64748B"],
      primary: "#2563EB",
      secondary: "#0EA5E9",
      accent: "#F59E0B",
      bg: "#FFFFFF",
      surface: "#F8FAFC",
      text: "#0F172A",
      mutedText: "#64748B",
      border: "#E2E8F0",
      gradient: ["#2563EB", "#0EA5E9"]
    },
    {
      id: "violet_pro",
      name: "未来渐变紫",
      isDark: false,
      palette: ["#7C3AED", "#EC4899", "#6366F1", "#06B6D4", "#F97316", "#8B5CF6"],
      primary: "#7C3AED",
      secondary: "#EC4899",
      accent: "#06B6D4",
      bg: "#FFFFFF",
      surface: "#FAF5FF",
      text: "#1E1B4B",
      mutedText: "#6B7280",
      border: "#E9D5FF",
      gradient: ["#7C3AED", "#EC4899"]
    },
    {
      id: "morandi",
      name: "高级莫兰迪",
      isDark: false,
      palette: ["#6B7F82", "#A48D7B", "#8EA499", "#B89B9A", "#7E8BA3", "#C5B49A"],
      primary: "#6B7F82",
      secondary: "#A48D7B",
      accent: "#B89B9A",
      bg: "#FDFCFB",
      surface: "#F5F2EE",
      text: "#2F3538",
      mutedText: "#76797A",
      border: "#E5DFD7",
      gradient: ["#6B7F82", "#8EA499"]
    },
    {
      id: "minimal_ink",
      name: "极简商务黑",
      isDark: false,
      palette: ["#18181B", "#3F3F46", "#2563EB", "#71717A", "#D97706", "#0D9488"],
      primary: "#18181B",
      secondary: "#3F3F46",
      accent: "#2563EB",
      bg: "#FFFFFF",
      surface: "#F4F4F5",
      text: "#09090B",
      mutedText: "#71717A",
      border: "#E4E4E7",
      gradient: ["#18181B", "#52525B"]
    },
    {
      id: "coral_energy",
      name: "活力创新橙",
      isDark: false,
      palette: ["#F97316", "#EF4444", "#F59E0B", "#0EA5E9", "#10B981", "#8B5CF6"],
      primary: "#F97316",
      secondary: "#EF4444",
      accent: "#0EA5E9",
      bg: "#FFFFFF",
      surface: "#FFF7ED",
      text: "#27272A",
      mutedText: "#71717A",
      border: "#FED7AA",
      gradient: ["#F97316", "#FB7185"]
    },
    {
      id: "emerald_academic",
      name: "学术清新绿",
      isDark: false,
      palette: ["#059669", "#0D9488", "#2563EB", "#84CC16", "#F59E0B", "#64748B"],
      primary: "#059669",
      secondary: "#0D9488",
      accent: "#F59E0B",
      bg: "#FFFFFF",
      surface: "#F0FDF4",
      text: "#064E3B",
      mutedText: "#4B5563",
      border: "#BBF7D0",
      gradient: ["#059669", "#14B8A6"]
    },
    {
      id: "dark_slide",
      name: "深色发布会",
      isDark: true,
      palette: ["#38BDF8", "#818CF8", "#34D399", "#F472B6", "#FBBF24", "#A78BFA"],
      primary: "#38BDF8",
      secondary: "#818CF8",
      accent: "#F472B6",
      bg: "#0F172A",
      surface: "#1E293B",
      text: "#F8FAFC",
      mutedText: "#94A3B8",
      border: "#334155",
      gradient: ["#38BDF8", "#818CF8"]
    }
  ];

  function cloneTheme(theme) {
    return {
      id: theme.id,
      name: theme.name,
      isDark: Boolean(theme.isDark),
      palette: theme.palette.slice(),
      primary: theme.primary,
      secondary: theme.secondary,
      accent: theme.accent,
      bg: theme.bg,
      surface: theme.surface,
      text: theme.text,
      mutedText: theme.mutedText,
      border: theme.border,
      gradient: theme.gradient.slice()
    };
  }

  function getTheme(id, customPrimary) {
    var base = null;
    for (var i = 0; i < THEMES.length; i++) {
      if (THEMES[i].id === id) {
        base = THEMES[i];
        break;
      }
    }
    if (!base) {
      base = THEMES[0];
    }

    var result = cloneTheme(base);
    var customHex = normalizeHex(customPrimary);
    if (customHex) {
      var secondary = shiftHex(customHex, 24, -4, base.isDark ? 6 : 6);
      var accent = shiftHex(customHex, 150, 4, 2);
      var tertiary = shiftHex(customHex, -28, -6, 8);
      result.primary = customHex;
      result.secondary = secondary;
      result.accent = accent;
      result.gradient = [customHex, secondary];
      result.palette = [
        customHex,
        secondary,
        tertiary,
        accent,
        shiftHex(customHex, 60, -8, 4),
        base.palette[5] || "#64748B"
      ];
      if (!base.isDark) {
        result.surface = mixHex(customHex, "#FFFFFF", 0.94);
        result.border = mixHex(customHex, "#E2E8F0", 0.72);
      }
    }
    return result;
  }

  PPTStudio.THEMES = THEMES;
  PPTStudio.getTheme = getTheme;
  PPTStudio.colorUtils = {
    normalizeHex: normalizeHex,
    hexToRgb: hexToRgb,
    rgbToHex: rgbToHex,
    rgbToHsl: rgbToHsl,
    hslToHex: hslToHex,
    mixHex: mixHex,
    shiftHex: shiftHex
  };
})(window);
