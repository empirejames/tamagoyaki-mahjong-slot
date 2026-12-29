/* ==========================================================================
   玉子燒麻將拉霸機 — Tamagoyaki Mahjong Tile Artwork & Metadata
   Faithful to the golden pillowy seared-stamp (烙印) tamagoyaki photo.
   ========================================================================== */

(function (global) {
  "use strict";

  const TILES = [
    {
      id: "fa",
      name: "發",
      fullName: "青發玉子燒",
      tag: "三連中獎",
      weight: 20,
      tripleMult: 1000,
      isWinningTile: true,
      tilt: -2.2,
      eggSpecks: [
        { cx: 29, cy: 25, rx: 4.5, ry: 2.8, rot: -15, type: "white" },
        { cx: 80, cy: 90, rx: 5, ry: 3.2, rot: 20, type: "white" },
        { cx: 36, cy: 93, rx: 2.3, ry: 1.5, rot: 0, type: "sear" },
        { cx: 81, cy: 27, rx: 1.8, ry: 1.8, rot: 0, type: "pore" }
      ]
    },
    {
      id: "zhong",
      name: "中",
      fullName: "紅中玉子燒",
      tag: "三連中獎",
      weight: 20,
      tripleMult: 1000,
      isWinningTile: true,
      tilt: 1.8,
      eggSpecks: [
        { cx: 27, cy: 86, rx: 5.5, ry: 3.5, rot: 25, type: "white" },
        { cx: 34, cy: 25, rx: 4.2, ry: 2.6, rot: -18, type: "sear" },
        { cx: 79, cy: 36, rx: 3.8, ry: 2.2, rot: 12, type: "white" },
        { cx: 76, cy: 94, rx: 1.9, ry: 1.9, rot: 0, type: "pore" }
      ]
    },
    {
      id: "baiban",
      name: "白板",
      fullName: "白板玉子燒",
      tag: "三連中獎",
      weight: 20,
      tripleMult: 1000,
      isWinningTile: true,
      tilt: -1.1,
      eggSpecks: [
        { cx: 28, cy: 32, rx: 4.8, ry: 2.6, rot: -20, type: "white" },
        { cx: 82, cy: 84, rx: 4.5, ry: 3.0, rot: 15, type: "white" },
        { cx: 77, cy: 24, rx: 2.1, ry: 1.5, rot: 10, type: "sear" },
        { cx: 32, cy: 95, rx: 2.0, ry: 2.0, rot: 0, type: "pore" }
      ]
    },
    {
      id: "yiniao",
      name: "一鳥",
      fullName: "一鳥玉子燒",
      tag: "未中獎牌",
      weight: 20,
      tripleMult: 0,
      isWinningTile: false,
      tilt: 1.4,
      eggSpecks: [
        { cx: 78, cy: 29, rx: 5.2, ry: 2.9, rot: 18, type: "white" },
        { cx: 30, cy: 90, rx: 4.2, ry: 2.8, rot: -14, type: "white" },
        { cx: 29, cy: 26, rx: 2.2, ry: 1.4, rot: -8, type: "sear" },
        { cx: 83, cy: 76, rx: 1.7, ry: 1.7, rot: 0, type: "pore" }
      ]
    },
    {
      id: "hua",
      name: "花牌",
      fullName: "花牌玉子燒",
      tag: "未中獎牌",
      weight: 20,
      tripleMult: 0,
      isWinningTile: false,
      tilt: -1.5,
      eggSpecks: [
        { cx: 30, cy: 28, rx: 4.6, ry: 2.6, rot: -12, type: "white" },
        { cx: 80, cy: 88, rx: 5.0, ry: 3.0, rot: 22, type: "white" },
        { cx: 74, cy: 23, rx: 2.0, ry: 1.5, rot: 5, type: "sear" },
        { cx: 34, cy: 88, rx: 1.8, ry: 1.8, rot: 0, type: "pore" }
      ]
    }
  ];

  const TILE_MAP = Object.fromEntries(TILES.map((t) => [t.id, t]));

  /**
   * Inject shared SVG gradients and organic tamagoyaki branding filters once into DOM.
   */
  function ensureSharedSvgDefs() {
    if (document.getElementById("tamago-shared-defs")) return;
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("id", "tamago-shared-defs");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.position = "absolute";
    svg.style.pointerEvents = "none";

    svg.innerHTML = `
      <defs>
        <!-- Main golden egg body gradient matching the fresh tamagoyaki photo -->
        <linearGradient id="tamagoBodyGrad" x1="12%" y1="6%" x2="88%" y2="96%">
          <stop offset="0%" stop-color="#FFE64A" />
          <stop offset="32%" stop-color="#FFD21A" />
          <stop offset="72%" stop-color="#F7B706" />
          <stop offset="100%" stop-color="#DF9500" />
        </linearGradient>

        <!-- Side / bottom cooked crust thickness -->
        <linearGradient id="tamagoSideGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#DF9305" />
          <stop offset="65%" stop-color="#C67803" />
          <stop offset="100%" stop-color="#A65E02" />
        </linearGradient>

        <!-- Soft oily sheen highlight on top-left surface -->
        <radialGradient id="tamagoSheen" cx="30%" cy="22%" r="65%">
          <stop offset="0%" stop-color="#FFFBE0" stop-opacity="0.52" />
          <stop offset="45%" stop-color="#FFE97A" stop-opacity="0.16" />
          <stop offset="100%" stop-color="#FFCA00" stop-opacity="0" />
        </radialGradient>

        <!-- Subtle special golden-pink shimmer for Flower Wild tile -->
        <radialGradient id="tamagoFlowerGlow" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stop-color="#FFF3B0" stop-opacity="0.45" />
          <stop offset="100%" stop-color="#FFAA33" stop-opacity="0" />
        </radialGradient>

        <!-- Caramelized iron-brand (烙印) gradient -->
        <linearGradient id="searInkGrad" x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stop-color="#8C4710" />
          <stop offset="50%" stop-color="#6B3107" />
          <stop offset="100%" stop-color="#522204" />
        </linearGradient>

        <!-- Organic seared-edge roughness filter for realistic hot-iron stamp -->
        <filter id="searBrandFilter" x="-12%" y="-12%" width="124%" height="124%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.45" xChannelSelector="R" yChannelSelector="G" result="rough" />
          <feDropShadow dx="0" dy="0.8" stdDeviation="1.15" flood-color="#B86214" flood-opacity="0.55" />
        </filter>

        <!-- Subtle spongy egg edge softness -->
        <filter id="eggEdgeSoft" x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="3" result="edgeNoise" />
          <feDisplacementMap in="SourceGraphic" in2="edgeNoise" scale="1.4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    `;
    document.body.prepend(svg);
  }

  /**
   * Returns the seared Mahjong symbol SVG markup for each of the 5 tiles.
   */
  function renderBrandMark(tileId) {
    switch (tileId) {
      case "fa":
        // Authentic calligraphic「發」branded onto the egg block
        return `
          <g filter="url(#searBrandFilter)">
            <text
              x="55" y="74"
              text-anchor="middle"
              font-family="'Noto Serif TC', 'DFKai-SB', 'BiauKai', serif"
              font-weight="900"
              font-size="47"
              fill="url(#searInkGrad)"
              stroke="#9C5214"
              stroke-width="0.9"
              stroke-linejoin="round"
              transform="rotate(-3.5 55 58)"
            >發</text>
          </g>
        `;

      case "zhong":
        // Authentic calligraphic「中」matching the photo's right-side tamagoyaki
        return `
          <g filter="url(#searBrandFilter)">
            <text
              x="55" y="75"
              text-anchor="middle"
              font-family="'Noto Serif TC', 'DFKai-SB', 'BiauKai', serif"
              font-weight="900"
              font-size="49"
              fill="url(#searInkGrad)"
              stroke="#9C5214"
              stroke-width="0.9"
              stroke-linejoin="round"
              transform="rotate(2.2 55 58)"
            >中</text>
          </g>
        `;

      case "baiban":
        // Classic Mahjong 白板 ornate double-line notched frame
        return `
          <g filter="url(#searBrandFilter)" fill="none" stroke="url(#searInkGrad)" stroke-linecap="round" stroke-linejoin="round">
            <!-- Outer notched Mahjong frame -->
            <path
              d="M 35 28 H 75 V 34 H 80 V 84 H 75 V 90 H 35 V 84 H 30 V 34 H 35 Z"
              stroke-width="3.6"
            />
            <!-- Inner frame -->
            <rect x="37.5" y="35.5" width="35" height="47" rx="2.5" stroke-width="2.1" />
            <!-- Corner decorative notches (classic White Dragon detailing) -->
            <path d="M 41 40 H 46 M 64 40 H 69 M 41 78 H 46 M 64 78 H 69" stroke-width="1.8" />
            <path d="M 37.5 47 H 42 M 68 47 H 72.5 M 37.5 71 H 42 M 68 71 H 72.5" stroke-width="1.6" />
            <!-- Subtle tiny corner diamonds -->
            <circle cx="55" cy="31.5" r="1.4" fill="url(#searInkGrad)" stroke="none" />
            <circle cx="55" cy="86.5" r="1.4" fill="url(#searInkGrad)" stroke="none" />
            <circle cx="33.5" cy="59" r="1.4" fill="url(#searInkGrad)" stroke="none" />
            <circle cx="76.5" cy="59" r="1.4" fill="url(#searInkGrad)" stroke="none" />
          </g>
        `;

      case "yiniao":
        // Classic Mahjong 一鳥 (一索 / 么雞) stylized sparrow/peacock branded stamp
        return `
          <g filter="url(#searBrandFilter)" fill="none" stroke="url(#searInkGrad)" stroke-linecap="round" stroke-linejoin="round">
            <!-- Crown crest feathers -->
            <path d="M 52 29 C 50 24, 54 22, 57 25" stroke-width="2.2" />
            <path d="M 56 29 C 57 24, 61 23, 62 27" stroke-width="2.0" />
            <!-- Head & Beak -->
            <circle cx="54" cy="35" r="6.5" fill="url(#searInkGrad)" fill-opacity="0.16" stroke-width="2.8" />
            <path d="M 47.5 34.5 L 40.5 36.2 L 47.5 38.2" fill="url(#searInkGrad)" stroke-width="1.6" />
            <circle cx="52.5" cy="34.2" r="1.5" fill="url(#searInkGrad)" stroke="none" />
            <!-- Plump Bird Body -->
            <path
              d="M 52 41.5 C 43 45, 40 57, 46 65 C 51 71, 61 71, 66 64 C 71 57, 68 45, 59 41.5"
              fill="url(#searInkGrad)"
              fill-opacity="0.14"
              stroke-width="2.9"
            />
            <!-- Layered Wing Feathers -->
            <path d="M 48 50 C 55 48, 63 51, 65 59" stroke-width="2.4" />
            <path d="M 49 55 C 55 54, 60 56, 62 62" stroke-width="2.1" />
            <path d="M 51 60 C 55 59.5, 58 61, 59.5 64.5" stroke-width="1.9" />
            <!-- Flared Peacock/Sparrow Tail Plumes -->
            <path d="M 51 69 C 47 77, 43 82, 40 86" stroke-width="2.5" />
            <path d="M 55.5 70 C 55.5 78, 55.5 83, 55.5 89" stroke-width="2.6" />
            <path d="M 60 69 C 64 77, 68 82, 71 86" stroke-width="2.5" />
            <!-- Tail feather eye dots -->
            <circle cx="40" cy="86.5" r="2.1" fill="url(#searInkGrad)" stroke="none" />
            <circle cx="55.5" cy="89.5" r="2.3" fill="url(#searInkGrad)" stroke="none" />
            <circle cx="71" cy="86.5" r="2.1" fill="url(#searInkGrad)" stroke="none" />
            <!-- Little Perched Claws + Bamboo Twig -->
            <path d="M 49 69 L 47 75 M 61 69 L 63 75" stroke-width="2.2" />
            <path d="M 35 76 Q 55 73 75 76" stroke-width="2.3" />
          </g>
        `;

      case "hua":
        // Classic Mahjong 花牌 — Ornate 5-petal Plum Blossom + corner「花」seal
        return `
          <g filter="url(#searBrandFilter)">
            <!-- Small traditional corner numeral/seal「花」-->
            <rect x="65" y="23" width="16" height="16" rx="2.5" fill="none" stroke="url(#searInkGrad)" stroke-width="1.7" />
            <text
              x="73" y="35.3"
              text-anchor="middle"
              font-family="'Noto Serif TC', serif"
              font-weight="900"
              font-size="11.5"
              fill="url(#searInkGrad)"
            >花</text>

            <!-- Plum Blossom (梅花) 5 Petals centered at (53, 62) -->
            <g transform="translate(53, 62)" fill="url(#searInkGrad)" fill-opacity="0.16" stroke="url(#searInkGrad)" stroke-width="2.6" stroke-linejoin="round">
              <circle cx="0" cy="-14.5" r="9.2" />
              <circle cx="13.8" cy="-4.5" r="9.2" />
              <circle cx="8.5" cy="11.7" r="9.2" />
              <circle cx="-8.5" cy="11.7" r="9.2" />
              <circle cx="-13.8" cy="-4.5" r="9.2" />
              <!-- Center pistil & stamens -->
              <circle cx="0" cy="0" r="6.2" fill="#FFD11A" stroke="url(#searInkGrad)" stroke-width="2.1" />
              <circle cx="0" cy="-3.2" r="1.3" fill="url(#searInkGrad)" stroke="none" />
              <circle cx="3" cy="-1" r="1.3" fill="url(#searInkGrad)" stroke="none" />
              <circle cx="1.9" cy="2.6" r="1.3" fill="url(#searInkGrad)" stroke="none" />
              <circle cx="-1.9" cy="2.6" r="1.3" fill="url(#searInkGrad)" stroke="none" />
              <circle cx="-3" cy="-1" r="1.3" fill="url(#searInkGrad)" stroke="none" />
            </g>

            <!-- Small graceful blossom branch underneath -->
            <path
              d="M 33 88 Q 48 84 68 89"
              fill="none"
              stroke="url(#searInkGrad)"
              stroke-width="2.2"
              stroke-linecap="round"
            />
            <path
              d="M 41 86 Q 38 79 34 80"
              fill="none"
              stroke="url(#searInkGrad)"
              stroke-width="1.8"
              stroke-linecap="round"
            />
          </g>
        `;

      default:
        return "";
    }
  }

  /**
   * Renders organic egg-white marbling & tiny cooked dimples/sear spots.
   */
  function renderEggTextureDetails(specks) {
    return specks
      .map((s) => {
        if (s.type === "white") {
          return `<ellipse cx="${s.cx}" cy="${s.cy}" rx="${s.rx}" ry="${s.ry}" fill="#FFF9DE" fill-opacity="0.46" transform="rotate(${s.rot} ${s.cx} ${s.cy})" />`;
        }
        if (s.type === "sear") {
          return `<ellipse cx="${s.cx}" cy="${s.cy}" rx="${s.rx}" ry="${s.ry}" fill="#9C5610" fill-opacity="0.38" transform="rotate(${s.rot} ${s.cx} ${s.cy})" />`;
        }
        return `<circle cx="${s.cx}" cy="${s.cy}" r="${s.rx}" fill="#C87E00" fill-opacity="0.35" />`;
      })
      .join("");
  }

  /**
   * Build the complete SVG HTML string for a given tile ID.
   */
  function createTileSvg(tileId) {
    ensureSharedSvgDefs();
    const tile = TILE_MAP[tileId] || TILES[0];

    return `
      <svg viewBox="0 0 110 116" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${tile.fullName}">
        <g transform="rotate(${tile.tilt} 55 58)">
          <!-- 3D Pillowy Tamagoyaki Side/Bottom Thickness -->
          <rect
            x="16" y="14" width="78" height="92" rx="13" ry="13"
            fill="url(#tamagoSideGrad)"
            filter="url(#eggEdgeSoft)"
          />

          <!-- Top Golden Fluffy Tamagoyaki Face -->
          <rect
            x="15" y="9" width="78" height="92" rx="12" ry="12"
            fill="url(#tamagoBodyGrad)"
            stroke="#E59A04"
            stroke-width="1.2"
            filter="url(#eggEdgeSoft)"
          />

          <!-- Subtle Rolled-Egg Layer Highlight on Top Rim -->
          <path
            d="M 24 13 Q 54 10 84 13"
            fill="none"
            stroke="#FFF8C8"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-opacity="0.65"
          />

          <!-- Organic Egg-White Marbling & Cooked Dimples -->
          ${renderEggTextureDetails(tile.eggSpecks)}

          <!-- Soft Fresh-Cooked Oil Sheen -->
          <rect
            x="16" y="10" width="76" height="90" rx="11" ry="11"
            fill="url(#tamagoSheen)"
          />

          ${tile.isWild ? `<rect x="16" y="10" width="76" height="90" rx="11" ry="11" fill="url(#tamagoFlowerGlow)" />` : ""}

          <!-- Seared Mahjong Symbol (烙印) -->
          ${renderBrandMark(tile.id)}

          <!-- Subtle Bottom Rolled Crease Shadow -->
          <path
            d="M 24 98 Q 54 101 84 98"
            fill="none"
            stroke="#A86002"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-opacity="0.45"
          />
        </g>
      </svg>
    `;
  }

  /**
   * Create a DOM wrapper element containing the tamagoyaki tile SVG.
   */
  function createTileElement(tileId) {
    const wrap = document.createElement("div");
    wrap.className = "tamago-tile-wrap";
    wrap.dataset.tileId = tileId;
    wrap.innerHTML = createTileSvg(tileId);
    return wrap;
  }

  global.TamagoTiles = {
    TILES,
    TILE_MAP,
    ensureSharedSvgDefs,
    createTileSvg,
    createTileElement
  };
})(window);
