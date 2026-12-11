export default {
  "version": 1,
  "preset": "kristal",
  "font": {
    "id": "tomorrow-semibold",
    "family": "LabTomorrowsemibold",
    "file": "../multimedia/fonts/Tomorrow-SemiBold.ttf",
    "weight": 400,
    "style": "normal"
  },
  "global": {
    "fh": 26,
    "edgeW": 0.22,
    "edgeOpacity": 0.72,
    "edgeColor": "#ffffff",
    "edgeLight": "#ffffff",
    "fillColor": "#e8f4ff",
    "fillOpacity": 0.22,
    "useRijFill": false,
    "mistW": 0.2,
    "mistOpacity": 0.22,
    "haloStrength": 0.75,
    "mistBlur": 3.2,
    "glowColor": "#b8edff",
    "glowR": 2.4,
    "glowStrength": 0.85,
    "letterSpacingEm": 0.04,
    "uppercase": true,
    "adaptiveBlend": false,
    "useRijGlow": false,
    "previewText": "Campo Rosas",
    "sparkStrength": 0.58,
    "sparkDur": 2.6
  },
  "rows": [
    {
      "id": "s1",
      "label": "Rij 1 — donker",
      "rijTokens": {
        "--rij-bg": "#1c1f26",
        "--rij-eind": "#f5c542",
        "--rij-inhoud": "#c8cdd6",
        "--rij-beeld": "radial-gradient(ellipse 80% 50% at 20% 0%, rgb(255 255 255 / 0.06), transparent 55%)"
      },
      "foto": null,
      "fotoOverlay": null,
      "typography": {
        "fh": 26,
        "edgeW": 0.22,
        "edgeOpacity": 0.82,
        "edgeColor": "#f5c542",
        "edgeLight": "#ffffff",
        "fillColor": "#fff8e6",
        "fillOpacity": 0.22,
        "mistW": 0.2,
        "mistOpacity": 0.22,
        "haloStrength": 0.75,
        "mistBlur": 3.2,
        "glowR": 2.4,
        "glowColor": "#b8edff",
        "glowStrength": 0.85,
        "letterSpacingEm": 0.04,
        "uppercase": true,
        "adaptiveBlend": false,
        "useRijGlow": false,
        "useRijFill": false
      },
      "override": null
    },
    {
      "id": "s2",
      "label": "Rij 2 — licht",
      "rijTokens": {
        "--rij-bg": "#f3efe6",
        "--rij-eind": "#1a1510",
        "--rij-inhoud": "#3d342c",
        "--rij-beeld": "radial-gradient(ellipse 70% 45% at 70% 0%, rgb(0 0 0 / 0.05), transparent 55%)"
      },
      "foto": null,
      "fotoOverlay": null,
      "typography": {
        "fh": 26,
        "edgeW": 0.22,
        "edgeOpacity": 0.48,
        "edgeColor": "#000000",
        "edgeLight": "#ffffff",
        "fillColor": "#e8f4ff",
        "fillOpacity": 0.22,
        "mistW": 0.2,
        "mistOpacity": 0.22,
        "haloStrength": 0.75,
        "mistBlur": 3.2,
        "glowR": 2.4,
        "glowColor": "#b8edff",
        "glowStrength": 0.85,
        "letterSpacingEm": 0.04,
        "uppercase": true,
        "adaptiveBlend": false,
        "useRijGlow": false,
        "useRijFill": false
      },
      "override": null
    },
    {
      "id": "s3",
      "label": "Rij 3 — foto",
      "rijTokens": {
        "--rij-bg": "#152238",
        "--rij-eind": "#e8dcc8",
        "--rij-inhoud": "#b8c4d6"
      },
      "foto": "multimedia/hero1.jpg",
      "fotoOverlay": "rgb(21 34 56 / 0.38)",
      "typography": {
        "fh": 26,
        "edgeW": 0.22,
        "edgeOpacity": 0.78,
        "edgeColor": "#e8dcc8",
        "edgeLight": "#ffffff",
        "fillColor": "#ffffff",
        "fillOpacity": 0.18,
        "mistW": 0.2,
        "mistOpacity": 0.22,
        "haloStrength": 0.75,
        "mistBlur": 3.2,
        "glowR": 2.4,
        "glowColor": "#b8edff",
        "glowStrength": 0.85,
        "letterSpacingEm": 0.04,
        "uppercase": true,
        "adaptiveBlend": false,
        "useRijGlow": false,
        "useRijFill": false
      },
      "override": null
    },
    {
      "id": "s4",
      "label": "Rij 4 — licht warm",
      "rijTokens": {
        "--rij-bg": "#faf6f1",
        "--rij-eind": "#8b3a2a",
        "--rij-inhoud": "#4a3a32"
      },
      "foto": "multimedia/hero2.png",
      "fotoOverlay": "rgb(250 246 241 / 0.28)",
      "typography": {
        "fh": 26,
        "edgeW": 0.22,
        "edgeOpacity": 0.88,
        "edgeColor": "#2c1810",
        "edgeLight": "#ffffff",
        "fillColor": "#3d2a22",
        "fillOpacity": 0.28,
        "mistW": 0.18,
        "mistOpacity": 0.35,
        "haloStrength": 0.75,
        "mistBlur": 3.2,
        "glowR": 2.4,
        "glowColor": "#b8edff",
        "glowStrength": 0.85,
        "letterSpacingEm": 0.04,
        "uppercase": true,
        "adaptiveBlend": false,
        "useRijGlow": false,
        "useRijFill": false
      },
      "override": null
    }
  ],
  "podium": {
    "source": "podium-rows.json",
    "count": 4
  }
};
