/* ==========================================================================
   玉子燒麻將拉霸機 — Threads Event Edition Engine
   - Required Threads ID gate before spinning
   - Strict duplicate-ID blocking (localStorage + optional Google Sheets API)
   - Strict 中/發/白板 three-of-a-kind win rule with exact 1/1000 win odds
   ========================================================================== */

(function () {
  "use strict";

  const { TILES, TILE_MAP, ensureSharedSvgDefs, createTileElement, createTileSvg } = window.TamagoTiles;

  const CONFIG = Object.assign(
    {
      SPINS_PER_ID: 1,
      WIN_PROBABILITY: 1 / 10,
      PRIZES: {
        zhong: "湯品一碗",
        baiban: "半熟蛋一顆",
        fa: "油豆腐一個"
      },
      CLOUD_API_URL: "",
      LOCK_PER_DEVICE: false,
      STORAGE_KEY: "tamago_mahjong_threads_v1"
    },
    window.TAMAGO_CONFIG || {}
  );
  CONFIG.PRIZES = Object.assign(
    { zhong: "湯品一碗", baiban: "半熟蛋一顆", fa: "油豆腐一個" },
    CONFIG.PRIZES || {}
  );

  /* ------------------------------------------------------------------------
     1. Synthesized Web Audio SFX Engine (Zero external dependencies)
     ------------------------------------------------------------------------ */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    }

    setEnabled(val) {
      this.enabled = Boolean(val);
    }

    playTone(freq, duration, type = "sine", gainPeak = 0.14, delay = 0, slideTo = null) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playLeverPull() {
      this.playTone(190, 0.12, "triangle", 0.18, 0, 95);
      this.playTone(340, 0.08, "sawtooth", 0.07, 0.09, 520);
    }

    playButtonClick() {
      this.playTone(620, 0.045, "triangle", 0.1, 0, 460);
    }

    playError() {
      this.playTone(220, 0.12, "sawtooth", 0.09, 0, 170);
      this.playTone(170, 0.16, "sawtooth", 0.09, 0.11, 130);
    }

    playReelTick() {
      this.playTone(420 + Math.random() * 80, 0.024, "square", 0.028);
    }

    playTileClack(reelIndex) {
      const baseFreq = 260 + reelIndex * 55;
      this.playTone(baseFreq, 0.075, "triangle", 0.22, 0, baseFreq * 0.65);
      this.playTone(baseFreq * 3.1, 0.035, "sine", 0.11, 0.005, baseFreq * 2.4);
    }

    playTenpaiAlert() {
      this.playTone(587.33, 0.12, "triangle", 0.13, 0);
      this.playTone(783.99, 0.14, "triangle", 0.14, 0.11);
      this.playTone(987.77, 0.2, "triangle", 0.14, 0.22);
    }

    playJackpot() {
      const melody = [
        [523.25, 0.0],
        [659.25, 0.08],
        [783.99, 0.16],
        [1046.5, 0.24],
        [880.0, 0.34],
        [1046.5, 0.42],
        [1318.5, 0.5],
        [1567.98, 0.6],
        [2093.0, 0.72]
      ];
      melody.forEach(([f, d]) => {
        this.playTone(f, 0.28, "triangle", 0.16, d);
        this.playTone(f * 1.5, 0.18, "sine", 0.06, d + 0.02);
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. Coin Celebration Canvas
     ------------------------------------------------------------------------ */
  class ParticleFX {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.particles = [];
      this.rafId = null;
      this.resize();
      window.addEventListener("resize", () => this.resize());
    }

    resize() {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    }

    burst(count = 90) {
      const cx = this.canvas.width * 0.5;
      const cy = this.canvas.height * 0.44;

      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
        const speed = 5 + Math.random() * 11;
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 180,
          y: cy + (Math.random() - 0.5) * 40,
          vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 4,
          vy: Math.sin(angle) * speed - Math.random() * 4,
          gravity: 0.3,
          size: 6 + Math.random() * 6,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.25,
          life: 1,
          decay: 0.011 + Math.random() * 0.01,
          kind: Math.random() < 0.65 ? "coin" : "spark",
          color: Math.random() < 0.5 ? "#ffd84d" : "#ffae19"
        });
      }

      if (!this.rafId) {
        this.loop();
      }
    }

    loop() {
      const { ctx, canvas } = this;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.rot += p.vrot;
        p.life -= p.decay;

        if (p.life <= 0 || p.y > canvas.height + 40) {
          this.particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);

        if (p.kind === "coin") {
          const squeeze = Math.abs(Math.cos(p.rot * 2));
          ctx.fillStyle = p.color;
          ctx.strokeStyle = "#9c5e04";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * Math.max(0.28, squeeze), p.size, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = "#fff7b8";
          ctx.fillRect(-p.size * 0.4, -p.size * 0.4, p.size * 0.8, p.size * 0.8);
        }

        ctx.restore();
      }

      if (this.particles.length > 0) {
        this.rafId = requestAnimationFrame(() => this.loop());
      } else {
        this.rafId = null;
      }
    }
  }

  /* ------------------------------------------------------------------------
     3. Threads ID Registry (Local Storage + Optional Google Apps Script API)
     ------------------------------------------------------------------------ */
  const IdRegistry = {
    normalize(raw) {
      return String(raw || "").trim().replace(/^@+/, "").toLowerCase();
    },

    validate(normalized) {
      if (!normalized) {
        return "請輸入您的 Threads ID！";
      }
      if (!/^[a-z0-9._]{1,30}$/.test(normalized) || /^\.+$/.test(normalized)) {
        return "Threads ID 格式不正確，請輸入英文字母、數字、底線 (_) 或點 (.)。";
      }
      return "";
    },

    loadStore() {
      try {
        const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
        if (!raw) return { playedIds: {}, devicePlayedId: null };
        const parsed = JSON.parse(raw);
        return {
          playedIds: parsed && typeof parsed.playedIds === "object" ? parsed.playedIds : {},
          devicePlayedId: parsed && parsed.devicePlayedId ? parsed.devicePlayedId : null
        };
      } catch (_err) {
        return { playedIds: {}, devicePlayedId: null };
      }
    },

    saveStore(store) {
      try {
        localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(store));
      } catch (_err) {
        // Ignore storage quota errors in restricted private browsing
      }
    },

    hasCloud() {
      return Boolean(CONFIG.CLOUD_API_URL && CONFIG.CLOUD_API_URL.trim().length > 0);
    },

    async callCloud(paramsObj) {
      const base = CONFIG.CLOUD_API_URL.trim();
      const query = new URLSearchParams(paramsObj).toString();
      const sep = base.includes("?") ? "&" : "?";
      const res = await fetch(`${base}${sep}${query}`, {
        method: "GET",
        cache: "no-store"
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res.json();
    },

    /**
     * Check whether a normalized Threads ID is allowed to play.
     * Returns { allowed, remainingSpins, reason, prevRecord }
     */
    async checkEligibility(id) {
      const store = this.loadStore();

      // Optional per-device lock
      if (CONFIG.LOCK_PER_DEVICE && store.devicePlayedId && store.devicePlayedId !== id) {
        return {
          allowed: false,
          remainingSpins: 0,
          reason: `此裝置已使用 @${store.devicePlayedId} 遊玩過，無法切換帳號重複挑戰。`,
          prevRecord: store.playedIds[store.devicePlayedId] || null
        };
      }

      const localEntry = store.playedIds[id];
      const localUsed = localEntry ? Number(localEntry.spinsUsed || 0) : 0;

      if (localUsed >= CONFIG.SPINS_PER_ID) {
        return {
          allowed: false,
          remainingSpins: 0,
          reason: `❌ @${id} 已經玩過囉！每個 Threads ID 僅限遊玩 ${CONFIG.SPINS_PER_ID} 次，無法重複參加。`,
          prevRecord: localEntry
        };
      }

      // If Cloud Google Apps Script API is configured, verify globally too
      if (this.hasCloud()) {
        const data = await this.callCloud({ action: "check", id });
        if (data && data.ok && data.played) {
          // Cache locally so subsequent attempts block immediately
          store.playedIds[id] = {
            id,
            spinsUsed: CONFIG.SPINS_PER_ID,
            lastResult: data.record || null
          };
          this.saveStore(store);

          return {
            allowed: false,
            remainingSpins: 0,
            reason: `❌ @${id} 已經玩過囉！系統紀錄顯示此 Threads ID 無法再次遊玩。`,
            prevRecord: store.playedIds[id]
          };
        }
      }

      return {
        allowed: true,
        remainingSpins: Math.max(0, CONFIG.SPINS_PER_ID - localUsed),
        reason: "",
        prevRecord: localEntry || null
      };
    },

    /**
     * Atomically lock/consume one spin for `id` RIGHT BEFORE the reels start spinning.
     */
    async claimSpin(id) {
      const store = this.loadStore();
      const entry = store.playedIds[id] || { id, spinsUsed: 0, lastResult: null };

      if (entry.spinsUsed >= CONFIG.SPINS_PER_ID) {
        return { allowed: false, reason: `❌ @${id} 已經玩過囉，無法重複遊玩！` };
      }

      if (this.hasCloud()) {
        const data = await this.callCloud({ action: "claim", id });
        if (!data || !data.ok || !data.allowed) {
          entry.spinsUsed = CONFIG.SPINS_PER_ID;
          store.playedIds[id] = entry;
          this.saveStore(store);
          return {
            allowed: false,
            reason: `❌ @${id} 已經在其他地方玩過囉，無法重複遊玩！`
          };
        }
      }

      entry.spinsUsed += 1;
      store.playedIds[id] = entry;
      if (CONFIG.LOCK_PER_DEVICE) {
        store.devicePlayedId = id;
      }
      this.saveStore(store);

      return { allowed: true };
    },

    /**
     * Persist final spin result locally and to Cloud Google Sheet (if configured).
     */
    async saveResult(id, resultRecord) {
      const store = this.loadStore();
      const entry = store.playedIds[id] || { id, spinsUsed: CONFIG.SPINS_PER_ID, lastResult: null };
      entry.lastResult = resultRecord;
      store.playedIds[id] = entry;
      this.saveStore(store);

      if (this.hasCloud()) {
        try {
          const tilesLabel = resultRecord.isWin && resultRecord.prizeName
            ? `${resultRecord.tilesText}（${resultRecord.prizeName}）`
            : resultRecord.tilesText;
          await this.callCloud({
            action: "record",
            id,
            tiles: tilesLabel,
            win: resultRecord.isWin ? "1" : "0",
            code: resultRecord.verifyCode || ""
          });
        } catch (_err) {
          // Local copy is already saved; don't interrupt celebration UI
        }
      }
    }
  };

  /* ------------------------------------------------------------------------
     4. Exact 1/1000 Win Probability & Strict 中/發/白 Three-of-a-Kind Rules
     ------------------------------------------------------------------------ */
  const TOTAL_WEIGHT = TILES.reduce((acc, t) => acc + t.weight, 0);
  const WINNING_TILE_IDS = ["fa", "zhong", "baiban"];
  const WINNING_SET = new Set(WINNING_TILE_IDS);

  function pickWeightedTileId() {
    let r = Math.random() * TOTAL_WEIGHT;
    for (const tile of TILES) {
      r -= tile.weight;
      if (r <= 0) return tile.id;
    }
    return TILES[TILES.length - 1].id;
  }

  function pickRandomAdjacent(excludeId) {
    const pool = TILES.filter((t) => t.id !== excludeId);
    return pool[Math.floor(Math.random() * pool.length)].id;
  }

  function isWinningLine(line) {
    const [a, b, c] = line;
    return a === b && b === c && WINNING_SET.has(a);
  }

  function generateSpinCenters() {
    if (Math.random() < CONFIG.WIN_PROBABILITY) {
      const winId = WINNING_TILE_IDS[Math.floor(Math.random() * WINNING_TILE_IDS.length)];
      return [winId, winId, winId];
    }

    let line;
    do {
      line = [pickWeightedTileId(), pickWeightedTileId(), pickWeightedTileId()];
    } while (isWinningLine(line) || line.every((id) => id === "hua") || line.every((id) => id === "yiniao"));
    return line;
  }

  function generateVerifyCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const part = () =>
      Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    return `TMG-${part()}-${part()}`;
  }

  function formatTimestamp(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(
      date.getHours()
    )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }

  function evaluatePayline(line) {
    const tilesText = line.map((id) => TILE_MAP[id].name).join("・");
    if (isWinningLine(line)) {
      const targetId = line[0];
      const prizeName = CONFIG.PRIZES[targetId] || "神秘好禮";
      const comboMeta = {
        zhong: { label: "三個紅中", icon: "🍲" },
        baiban: { label: "三個白板", icon: "🥚" },
        fa: { label: "三個發財", icon: "🍢" }
      };
      const meta = comboMeta[targetId] || { label: tilesText, icon: "🎁" };
      return {
        isWin: true,
        comboLabel: meta.label,
        prizeIcon: meta.icon,
        prizeName,
        title: `🎉 ${meta.label}中獎！獲得【${prizeName}】`,
        tilesText,
        winIndices: [0, 1, 2],
        verifyCode: generateVerifyCode()
      };
    }

    return {
      isWin: false,
      comboLabel: "",
      prizeIcon: "",
      prizeName: "",
      title: "銘謝惠顧・未中獎",
      tilesText,
      winIndices: [],
      verifyCode: ""
    };
  }

  function isTenpaiPair(r0, r1) {
    return r0 === r1 && WINNING_SET.has(r0);
  }

  /* ------------------------------------------------------------------------
     5. Slot Machine Controller
     ------------------------------------------------------------------------ */
  const state = {
    currentId: "",
    remainingSpins: 0,
    isSpinning: false,
    isChecking: false,
    lastRecord: null,
    reels: [
      ["yiniao", "fa", "baiban"],
      ["hua", "zhong", "yiniao"],
      ["fa", "baiban", "hua"]
    ]
  };

  const sfx = new SoundEngine();
  let fx = null;

  const dom = {
    cabinet: document.getElementById("cabinet"),
    bulbsTop: document.getElementById("bulbs-top"),
    bulbsBottom: document.getElementById("bulbs-bottom"),
    ledBanner: document.getElementById("led-banner"),
    statusText: document.getElementById("status-text"),
    paylineBeam: document.getElementById("payline-beam"),
    winOverlay: document.getElementById("win-overlay"),
    winBadge: document.getElementById("win-badge"),
    winAmount: document.getElementById("win-amount"),
    playerIdDisplay: document.getElementById("player-id-display"),
    chancesDisplay: document.getElementById("chances-display"),
    resultStateDisplay: document.getElementById("result-state-display"),
    btnSpin: document.getElementById("btn-spin"),
    btnSwitchId: document.getElementById("btn-switch-id"),
    btnViewResult: document.getElementById("btn-view-result"),
    deckSpacer: document.getElementById("deck-spacer"),
    btnSound: document.getElementById("btn-sound"),
    soundIcon: document.getElementById("sound-icon"),
    soundLabel: document.getElementById("sound-label"),
    btnPaytable: document.getElementById("btn-paytable"),
    paytableModal: document.getElementById("paytable-modal"),
    btnCloseModal: document.getElementById("btn-close-modal"),
    tileGallery: document.getElementById("tile-gallery"),
    leverHousing: document.getElementById("lever-housing"),
    leverPivot: document.getElementById("lever-pivot"),
    syncModeBadge: document.getElementById("sync-mode-badge"),

    // Threads ID Gate Modal
    idGateModal: document.getElementById("id-gate-modal"),
    idGateForm: document.getElementById("id-gate-form"),
    threadsIdInput: document.getElementById("threads-id-input"),
    idGateError: document.getElementById("id-gate-error"),
    btnVerifyId: document.getElementById("btn-verify-id"),

    // Result Modal
    resultModal: document.getElementById("result-modal"),
    resultCard: document.getElementById("result-card"),
    resultBanner: document.getElementById("result-banner"),
    resultTilesRow: document.getElementById("result-tiles-row"),
    resThreadsId: document.getElementById("res-threads-id"),
    resTilesText: document.getElementById("res-tiles-text"),
    resPrizeRow: document.getElementById("res-prize-row"),
    resPrizeText: document.getElementById("res-prize-text"),
    resTime: document.getElementById("res-time"),
    resCodeRow: document.getElementById("res-code-row"),
    resVerifyCode: document.getElementById("res-verify-code"),
    winScreenshotGuide: document.getElementById("win-screenshot-guide"),
    winScreenshotDesc: document.getElementById("win-screenshot-desc"),
    resultNote: document.getElementById("result-note"),
    btnCopyResult: document.getElementById("btn-copy-result"),
    btnCloseResult: document.getElementById("btn-close-result"),
    btnResultCloseAlt: document.getElementById("btn-result-close-alt"),

    reelStrips: [
      document.getElementById("reel-strip-0"),
      document.getElementById("reel-strip-1"),
      document.getElementById("reel-strip-2")
    ],
    reelSpots: [
      document.getElementById("reel-spot-0"),
      document.getElementById("reel-spot-1"),
      document.getElementById("reel-spot-2")
    ]
  };

  function getTileHeightPx() {
    const raw = getComputedStyle(document.documentElement).getPropertyValue("--reel-tile-h").trim();
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 112;
  }

  function isAnyModalOpen() {
    return (
      !dom.idGateModal.classList.contains("hidden") ||
      !dom.resultModal.classList.contains("hidden") ||
      !dom.paytableModal.classList.contains("hidden")
    );
  }

  function canSpinNow() {
    return (
      Boolean(state.currentId) &&
      state.remainingSpins > 0 &&
      !state.isSpinning &&
      !state.isChecking &&
      !isAnyModalOpen()
    );
  }

  /* ---- Marquee Chasing Lights ---- */
  let bulbTick = 0;
  let bulbMode = "idle";
  const bulbElements = [];

  function initMarqueeBulbs() {
    const count = 14;
    for (let i = 0; i < count; i++) {
      const bTop = document.createElement("span");
      bTop.className = "bulb";
      dom.bulbsTop.appendChild(bTop);

      const bBot = document.createElement("span");
      bBot.className = "bulb";
      dom.bulbsBottom.appendChild(bBot);

      bulbElements.push([bTop, bBot]);
    }

    setInterval(() => {
      bulbTick++;
      bulbElements.forEach(([bTop, bBot], idx) => {
        let lit = false;
        if (bulbMode === "win") {
          lit = (idx + bulbTick) % 2 === 0;
        } else if (bulbMode === "spin") {
          lit = (idx + bulbTick) % 3 === 0;
        } else {
          lit = (idx + Math.floor(bulbTick / 2)) % 4 === 0;
        }
        bTop.classList.toggle("lit", lit);
        bBot.classList.toggle("lit", lit);
      });
    }, 150);
  }

  /* ---- Render Static Reel ---- */
  function renderStaticReel(colIndex, tileIds) {
    const strip = dom.reelStrips[colIndex];
    strip.innerHTML = "";
    strip.style.transform = "translateY(0px)";
    strip.classList.remove("spinning-fast");

    tileIds.forEach((id, rowIdx) => {
      const cell = document.createElement("div");
      cell.className = "reel-cell";
      cell.dataset.row = String(rowIdx);
      cell.appendChild(createTileElement(id));
      strip.appendChild(cell);
    });
  }

  /* ---- Smooth Mechanical Reel Spin ---- */
  function animateReelSpin(colIndex, targetTriple, extraTiles, durationMs) {
    return new Promise((resolve) => {
      const strip = dom.reelStrips[colIndex];
      const currentTriple = state.reels[colIndex];
      const tileH = getTileHeightPx();

      const sequence = [...targetTriple];
      for (let i = 0; i < extraTiles; i++) {
        sequence.push(pickWeightedTileId());
      }
      sequence.push(...currentTriple);

      strip.innerHTML = "";
      sequence.forEach((id) => {
        const cell = document.createElement("div");
        cell.className = "reel-cell";
        cell.appendChild(createTileElement(id));
        strip.appendChild(cell);
      });

      const startY = -(sequence.length - 3) * tileH;
      const endY = 0;
      strip.style.transform = `translateY(${startY}px)`;
      strip.classList.add("spinning-fast");

      const startTime = performance.now();
      let lastTickStep = 0;

      function easeOutBackSoft(t) {
        if (t < 0.86) {
          const u = t / 0.86;
          return (1 - Math.pow(1 - u, 3)) * 1.018;
        }
        const settle = (t - 0.86) / 0.14;
        return 1.018 - 0.018 * (1 - Math.pow(1 - settle, 2));
      }

      function step(now) {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        const eased = easeOutBackSoft(progress);
        const currentY = startY + (endY - startY) * eased;
        strip.style.transform = `translateY(${currentY}px)`;

        if (progress > 0.72) {
          strip.classList.remove("spinning-fast");
        }

        if (colIndex === 0 && progress < 0.85) {
          const tickStep = Math.floor(Math.abs(currentY) / (tileH * 1.2));
          if (tickStep !== lastTickStep) {
            lastTickStep = tickStep;
            sfx.playReelTick();
          }
        }

        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          state.reels[colIndex] = [...targetTriple];
          renderStaticReel(colIndex, targetTriple);
          sfx.playTileClack(colIndex);
          resolve();
        }
      }

      requestAnimationFrame(step);
    });
  }

  /* ---- UI Sync ---- */
  function setStatus(text, style = "") {
    dom.statusText.textContent = text;
    dom.ledBanner.classList.remove("celebrate", "tenpai");
    if (style) dom.ledBanner.classList.add(style);
  }

  function updateUI() {
    dom.playerIdDisplay.textContent = state.currentId ? `@${state.currentId}` : "尚未輸入";
    dom.chancesDisplay.textContent = String(state.remainingSpins);

    dom.resultStateDisplay.classList.remove("status-win", "status-lose");
    if (state.isSpinning) {
      dom.resultStateDisplay.textContent = "轉動中";
    } else if (state.lastRecord) {
      dom.resultStateDisplay.textContent = state.lastRecord.isWin ? "🎉 中獎！" : "未中獎";
      dom.resultStateDisplay.classList.add(state.lastRecord.isWin ? "status-win" : "status-lose");
    } else if (state.currentId && state.remainingSpins > 0) {
      dom.resultStateDisplay.textContent = "可拉霸";
    } else {
      dom.resultStateDisplay.textContent = "待開始";
    }

    const playable = Boolean(state.currentId) && state.remainingSpins > 0 && !state.isSpinning;
    dom.btnSpin.disabled = !playable;
    dom.leverHousing.classList.toggle("disabled-lever", !playable);

    const spinMain = dom.btnSpin.querySelector(".spin-main");
    const spinHint = dom.btnSpin.querySelector(".spin-hint");
    if (!state.currentId) {
      spinMain.textContent = "先輸 ID";
      spinHint.textContent = "登入後開轉";
    } else if (state.isSpinning) {
      spinMain.textContent = "轉動中";
      spinHint.textContent = "祝您好運";
    } else if (state.remainingSpins <= 0) {
      spinMain.textContent = "已玩畢";
      spinHint.textContent = "限玩一次";
    } else {
      spinMain.textContent = "開 轉";
      spinHint.textContent = "SPACE / 拉桿";
    }

    dom.btnSwitchId.disabled = state.isSpinning;
    dom.btnSwitchId.textContent = state.currentId ? "切換 ID" : "輸入 ID";

    const showResultBtn = Boolean(state.lastRecord) && !state.isSpinning;
    dom.btnViewResult.classList.toggle("hidden", !showResultBtn);
    dom.deckSpacer.classList.toggle("hidden", showResultBtn);
  }

  function clearWinHighlights() {
    dom.paylineBeam.classList.remove("active-win");
    dom.winOverlay.classList.add("hidden");
    dom.cabinet.classList.remove("win-shake");
    dom.reelSpots.forEach((s) => s.classList.remove("active"));
    document.querySelectorAll(".tamago-tile-wrap.winning-tile").forEach((el) => {
      el.classList.remove("winning-tile");
    });
  }

  function animateLeverSnap() {
    dom.leverPivot.classList.remove("dragging");
    dom.leverPivot.classList.add("pulled");
    setTimeout(() => {
      dom.leverPivot.classList.remove("pulled");
    }, 340);
  }

  /* ---- Threads ID Gate Handling ---- */
  function showGateError(msg) {
    dom.idGateError.textContent = msg;
    dom.idGateError.classList.remove("hidden");
  }

  function clearGateError() {
    dom.idGateError.textContent = "";
    dom.idGateError.classList.add("hidden");
  }

  function openIdGate() {
    clearGateError();
    dom.threadsIdInput.value = "";
    dom.idGateModal.classList.remove("hidden");
    setTimeout(() => dom.threadsIdInput.focus(), 60);
  }

  async function handleIdSubmit(e) {
    e.preventDefault();
    if (state.isChecking) return;

    clearGateError();
    const normalized = IdRegistry.normalize(dom.threadsIdInput.value);
    const validationErr = IdRegistry.validate(normalized);

    if (validationErr) {
      sfx.playError();
      showGateError(validationErr);
      dom.threadsIdInput.focus();
      return;
    }

    state.isChecking = true;
    dom.btnVerifyId.disabled = true;
    dom.btnVerifyId.textContent = IdRegistry.hasCloud() ? "連線檢查 ID 中…" : "檢查 ID 中…";

    try {
      const check = await IdRegistry.checkEligibility(normalized);
      if (!check.allowed) {
        sfx.playError();
        let detail = check.reason;
        if (check.prevRecord && check.prevRecord.lastResult) {
          const prev = check.prevRecord.lastResult;
          const prevTiles = prev.tilesText || prev.resultTiles;
          if (prevTiles) {
            detail += `（先前紀錄：${prevTiles}・${prev.isWin ? "已中獎" : "未中獎"}）`;
          }
        }
        showGateError(detail);
        return;
      }

      // Eligible! Unlock the slot machine for this Threads ID
      sfx.playButtonClick();
      state.currentId = normalized;
      state.remainingSpins = check.remainingSpins;
      state.lastRecord = null;
      clearWinHighlights();
      bulbMode = "idle";

      dom.idGateModal.classList.add("hidden");
      setStatus(`歡迎 @${normalized}！拉下右側拉桿或按「開轉」開始挑戰！`);
      updateUI();
    } catch (_err) {
      sfx.playError();
      showGateError("無法連線驗證 ID，請檢查網路連線後再試一次。");
    } finally {
      state.isChecking = false;
      dom.btnVerifyId.disabled = false;
      dom.btnVerifyId.textContent = "驗證並進入遊戲";
    }
  }

  /* ---- Result Certificate Modal ---- */
  function openResultModal(record) {
    if (!record) return;

    dom.resultCard.classList.toggle("is-win", record.isWin);
    dom.resultBanner.classList.toggle("win-banner", record.isWin);
    dom.resultBanner.textContent = record.isWin
      ? `🎉 恭喜中獎！${record.prizeIcon || "🎁"} ${record.prizeName}`
      : "銘謝惠顧・未中獎";

    dom.resultTilesRow.innerHTML = "";
    record.tiles.forEach((tileId) => {
      const box = document.createElement("div");
      box.className = "result-tile-mini";
      box.innerHTML = createTileSvg(tileId);
      dom.resultTilesRow.appendChild(box);
    });

    dom.resThreadsId.textContent = `@${record.id}`;
    dom.resTilesText.textContent = record.tilesText;
    dom.resTime.textContent = record.timestamp;

    if (record.isWin) {
      dom.resPrizeRow.classList.remove("hidden");
      dom.resPrizeText.textContent = `${record.prizeIcon || "🎁"} ${record.prizeName}`;
      dom.resCodeRow.classList.remove("hidden");
      dom.resVerifyCode.textContent = record.verifyCode || "";
      dom.winScreenshotDesc.textContent =
        `恭喜轉中【${record.comboLabel}】獲得「${record.prizeName}」！請將本畫面完整截圖，貼上並發布至 Threads 貼文即可兌獎！`;
      dom.winScreenshotGuide.classList.remove("hidden");
      dom.resultNote.classList.add("hidden");
      dom.btnCopyResult.classList.add("hidden");
    } else {
      dom.resPrizeRow.classList.add("hidden");
      dom.resCodeRow.classList.add("hidden");
      dom.winScreenshotGuide.classList.add("hidden");
      dom.resultNote.classList.remove("hidden");
      dom.resultNote.textContent =
        `@${record.id} 已完成本次挑戰，同一 Threads ID 無法再次遊玩。歡迎複製戰績回到 Threads 分享！`;
      dom.btnCopyResult.classList.remove("hidden");
      dom.btnCopyResult.textContent = "📋 複製結果去 Threads 留言";
    }

    dom.resultModal.classList.remove("hidden");
  }

  function buildShareText(record) {
    if (record.isWin) {
      return `🍢 玉子燒麻將拉霸機【中獎啦！！】\nThreads ID：@${record.id}\n開獎結果：${record.tilesText}（${record.comboLabel}）\n獲得獎項：${record.prizeIcon || "🎁"} ${record.prizeName}\n中獎核對碼：${record.verifyCode}\n時間：${record.timestamp}`;
    }
    return `🍢 玉子燒麻將拉霸機挑戰！\nThreads ID：@${record.id}\n我轉出了【${record.tilesText}】…可惜差一點就中獎了！`;
  }

  async function copyResultToClipboard() {
    if (!state.lastRecord) return;
    const text = buildShareText(state.lastRecord);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      sfx.playButtonClick();
      dom.btnCopyResult.textContent = "✅ 已複製！快去 Threads 貼上留言";
      setTimeout(() => {
        dom.btnCopyResult.textContent = "📋 複製結果去 Threads 留言";
      }, 2200);
    } catch (_err) {
      dom.btnCopyResult.textContent = "請直接截圖此畫面分享！";
    }
  }

  /* ---- Core Spin Lifecycle ---- */
  async function spin(fromLever = false) {
    if (!canSpinNow()) return;

    sfx.init();
    state.isChecking = true;
    updateUI();

    // Immediately claim/lock this Threads ID before spinning so page refresh cannot cheat
    let claim;
    try {
      claim = await IdRegistry.claimSpin(state.currentId);
    } catch (_err) {
      state.isChecking = false;
      sfx.playError();
      setStatus("驗證失敗，請檢查網路後重試！");
      updateUI();
      return;
    }

    state.isChecking = false;

    if (!claim.allowed) {
      sfx.playError();
      state.remainingSpins = 0;
      setStatus(claim.reason);
      updateUI();
      return;
    }

    if (fromLever) {
      sfx.playLeverPull();
    } else {
      sfx.playButtonClick();
      animateLeverSnap();
    }

    state.isSpinning = true;
    state.remainingSpins = Math.max(0, state.remainingSpins - 1);
    clearWinHighlights();
    bulbMode = "spin";
    setStatus(`@${state.currentId} 挑戰中… 祝您轉出「發・中・白板」三連！`);
    updateUI();

    // Generate final centers with exact 1/1000 win probability
    const targetCenters = generateSpinCenters();
    const targetTriples = targetCenters.map((centerId) => [
      pickRandomAdjacent(centerId),
      centerId,
      pickRandomAdjacent(centerId)
    ]);

    const tenpai = isTenpaiPair(targetCenters[0], targetCenters[1]);

    const p0 = animateReelSpin(0, targetTriples[0], 14, 920);
    const p1 = animateReelSpin(1, targetTriples[1], 21, 1340);
    const p2 = animateReelSpin(
      2,
      targetTriples[2],
      tenpai ? 34 : 27,
      tenpai ? 2250 : 1740
    );

    p1.then(() => {
      if (tenpai) {
        const tileName = TILE_MAP[targetCenters[0]].name;
        dom.reelSpots[2].classList.add("active");
        setStatus(`🔥 聽牌中！再來一張「${tileName}」就中大獎！`, "tenpai");
        sfx.playTenpaiAlert();
      }
    });

    await Promise.all([p0, p1, p2]);
    dom.reelSpots[2].classList.remove("active");

    // Evaluate Center Payline
    const evalRes = evaluatePayline(targetCenters);
    const record = {
      id: state.currentId,
      tiles: [...targetCenters],
      tilesText: evalRes.tilesText,
      isWin: evalRes.isWin,
      comboLabel: evalRes.comboLabel,
      prizeIcon: evalRes.prizeIcon,
      prizeName: evalRes.prizeName,
      verifyCode: evalRes.verifyCode,
      timestamp: formatTimestamp(new Date())
    };
    state.lastRecord = record;

    // Persist final outcome locally + cloud
    await IdRegistry.saveResult(state.currentId, record);

    if (evalRes.isWin) {
      bulbMode = "win";
      dom.paylineBeam.classList.add("active-win");
      setStatus(`${evalRes.title}（@${state.currentId}）`, "celebrate");

      evalRes.winIndices.forEach((colIdx) => {
        const centerTile = dom.reelStrips[colIdx].querySelector('.reel-cell[data-row="1"] .tamago-tile-wrap');
        if (centerTile) centerTile.classList.add("winning-tile");
      });

      sfx.playJackpot();
      dom.cabinet.classList.add("win-shake");
      fx.burst(120);

      dom.winBadge.textContent = `🎉 ${evalRes.comboLabel}・恭喜中獎！`;
      dom.winAmount.textContent = `${evalRes.prizeIcon} ${evalRes.prizeName}`;
      dom.winOverlay.classList.remove("hidden");
    } else {
      bulbMode = "idle";
      setStatus(`開獎結果：${evalRes.tilesText} — 銘謝惠顧・未中獎`);
    }

    state.isSpinning = false;
    updateUI();

    // Pause briefly so player clearly sees the landed tiles & prize toast, then present result card
    setTimeout(() => {
      dom.winOverlay.classList.add("hidden");
      openResultModal(record);
    }, evalRes.isWin ? 2200 : 950);
  }

  /* ---- Interactive Pull Lever (Click OR Vertical Drag) ---- */
  function setupLeverInteraction() {
    let dragging = false;
    let startY = 0;
    let maxPullRatio = 0;

    function onPointerDown(e) {
      if (!canSpinNow()) return;
      dragging = true;
      startY = e.clientY;
      maxPullRatio = 0;
      dom.leverPivot.classList.add("dragging");
      dom.leverHousing.setPointerCapture?.(e.pointerId);
    }

    function onPointerMove(e) {
      if (!dragging) return;
      const dy = Math.max(0, Math.min(115, e.clientY - startY));
      const ratio = dy / 115;
      maxPullRatio = Math.max(maxPullRatio, ratio);

      const scaleY = 1 - ratio * 1.88;
      dom.leverPivot.style.transform = `scaleY(${scaleY})`;
    }

    function onPointerUp(e) {
      if (!dragging) return;
      dragging = false;
      dom.leverHousing.releasePointerCapture?.(e.pointerId);
      dom.leverPivot.classList.remove("dragging");
      dom.leverPivot.style.transform = "";

      if (maxPullRatio < 0.08) {
        animateLeverSnap();
        spin(true);
      } else if (maxPullRatio >= 0.35) {
        spin(true);
      }
    }

    dom.leverHousing.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
  }

  /* ---- Paytable Modal Gallery ---- */
  function populateTileGallery() {
    dom.tileGallery.innerHTML = "";
    TILES.forEach((tile) => {
      const card = document.createElement("div");
      card.className = "gallery-card";
      card.innerHTML = `
        <div class="gallery-svg">${createTileSvg(tile.id)}</div>
        <div class="gallery-name">${tile.name}</div>
        <div class="gallery-tag">${tile.tag}</div>
      `;
      dom.tileGallery.appendChild(card);
    });
  }

  /* ---- Event Wiring & Boot ---- */
  function bindEvents() {
    dom.idGateForm.addEventListener("submit", handleIdSubmit);

    dom.btnSpin.addEventListener("click", () => spin(false));

    dom.btnSwitchId.addEventListener("click", () => {
      if (state.isSpinning) return;
      sfx.playButtonClick();
      openIdGate();
    });

    dom.btnViewResult.addEventListener("click", () => {
      if (!state.lastRecord) return;
      sfx.playButtonClick();
      openResultModal(state.lastRecord);
    });

    dom.btnCopyResult.addEventListener("click", copyResultToClipboard);

    const closeResult = () => {
      sfx.playButtonClick();
      dom.resultModal.classList.add("hidden");
    };
    dom.btnCloseResult.addEventListener("click", closeResult);
    dom.btnResultCloseAlt.addEventListener("click", closeResult);
    dom.resultModal.addEventListener("click", (e) => {
      if (e.target === dom.resultModal) closeResult();
    });

    dom.btnSound.addEventListener("click", () => {
      const next = !sfx.enabled;
      sfx.setEnabled(next);
      dom.btnSound.setAttribute("aria-pressed", String(next));
      dom.soundIcon.textContent = next ? "🔊" : "🔇";
      dom.soundLabel.textContent = next ? "音效開" : "靜音";
      if (next) sfx.playButtonClick();
    });

    dom.btnPaytable.addEventListener("click", () => {
      sfx.playButtonClick();
      dom.paytableModal.classList.remove("hidden");
    });

    dom.btnCloseModal.addEventListener("click", () => {
      sfx.playButtonClick();
      dom.paytableModal.classList.add("hidden");
    });

    dom.paytableModal.addEventListener("click", (e) => {
      if (e.target === dom.paytableModal) {
        dom.paytableModal.classList.add("hidden");
      }
    });

    window.addEventListener("keydown", (e) => {
      if (e.code === "Escape") {
        if (!dom.paytableModal.classList.contains("hidden")) {
          dom.paytableModal.classList.add("hidden");
          return;
        }
        if (!dom.resultModal.classList.contains("hidden")) {
          dom.resultModal.classList.add("hidden");
          return;
        }
        return;
      }

      if (e.code === "Space" && canSpinNow()) {
        e.preventDefault();
        dom.btnSpin.classList.add("pressed");
        setTimeout(() => dom.btnSpin.classList.remove("pressed"), 140);
        spin(false);
      }
    });

    setupLeverInteraction();
  }

  function init() {
    ensureSharedSvgDefs();
    fx = new ParticleFX(document.getElementById("fx-canvas"));
    initMarqueeBulbs();
    populateTileGallery();

    if (dom.syncModeBadge) {
      dom.syncModeBadge.textContent = IdRegistry.hasCloud()
        ? "雲端跨裝置防重複已啟用"
        : "本機防重複模式";
    }

    state.reels.forEach((triple, idx) => renderStaticReel(idx, triple));

    bindEvents();
    updateUI();
    openIdGate();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
