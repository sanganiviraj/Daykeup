// 3D-projected ten-pin bowling lane with hook spin, pin-to-pin chain collisions & pinsetter sweep.
export const getBowlingHtml = (
  mode: 'frames' | 'pins' = 'frames',
  targetValue: number = 5,
): string => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Bowling</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
      -webkit-tap-highlight-color: transparent;
      touch-action: none;
    }
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #080c18;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    }
    #gameCanvas {
      display: block;
      width: 100%;
      height: 100%;
    }
    .hud {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }
    /* Frames Mode Scoreboard */
    .scoreboard {
      position: absolute;
      top: 10px;
      left: 10px;
      right: 10px;
      display: flex;
      align-items: stretch;
      gap: 4px;
      background: rgba(11, 17, 24, 0.86);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 14px;
      padding: 6px;
      backdrop-filter: blur(8px);
    }
    .frames-row {
      flex: 1;
      display: flex;
      gap: 4px;
    }
    .frame-box {
      flex: 1;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 8px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .frame-box.active {
      border-color: #ff7315;
      background: rgba(255, 115, 21, 0.14);
    }
    .frame-head {
      font-size: 9px;
      font-weight: 800;
      color: #94a3b8;
      text-align: center;
      padding: 2px 0;
      background: rgba(0, 0, 0, 0.25);
    }
    .frame-box.active .frame-head {
      color: #ffb677;
    }
    .frame-rolls {
      display: flex;
      border-bottom: 1px solid rgba(255, 255, 255, 0.07);
      height: 17px;
    }
    .roll-cell {
      flex: 1;
      font-size: 10px;
      font-weight: 800;
      color: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .roll-cell + .roll-cell {
      border-left: 1px solid rgba(255, 255, 255, 0.08);
    }
    .roll-cell.strike {
      color: #fde047;
    }
    .roll-cell.spare {
      color: #38bdf8;
    }
    .frame-total {
      font-size: 12px;
      font-weight: 900;
      color: #ffffff;
      text-align: center;
      padding: 3px 0;
      min-height: 20px;
    }
    .total-pill {
      width: 58px;
      background: linear-gradient(180deg, rgba(255, 115, 21, 0.28), rgba(255, 115, 21, 0.12));
      border: 1px solid rgba(255, 115, 21, 0.55);
      border-radius: 10px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 2px 4px;
    }
    .total-lbl {
      font-size: 8px;
      font-weight: 900;
      letter-spacing: 0.8px;
      color: #ffb677;
    }
    .total-val {
      font-size: 20px;
      font-weight: 900;
      color: #fff;
      line-height: 1.1;
    }

    /* Pins (Alarm Challenge) HUD - leaves top-right open for GameTimerBadge */
    .pins-hud {
      position: absolute;
      top: 10px;
      left: 12px;
      right: 92px;
      background: rgba(11, 17, 24, 0.86);
      border: 1px solid rgba(255, 115, 21, 0.45);
      border-radius: 14px;
      padding: 8px 12px;
      backdrop-filter: blur(8px);
    }
    .pins-top {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
    }
    .pins-title {
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 1px;
      color: #ffb677;
      text-transform: uppercase;
    }
    .pins-count {
      font-size: 18px;
      font-weight: 900;
      color: #fff;
    }
    .pins-count small {
      font-size: 12px;
      font-weight: 700;
      color: #94a3b8;
    }
    .pins-bar {
      margin-top: 6px;
      height: 7px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.12);
      overflow: hidden;
    }
    .pins-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #ff7315, #fde047);
      border-radius: 4px;
      transition: width 0.25s ease-out;
    }

    /* Mid-screen Callout Banner */
    .banner {
      position: absolute;
      top: 25%;
      left: 0;
      right: 0;
      text-align: center;
      opacity: 0;
      transform: scale(0.7);
      pointer-events: none;
    }
    .banner.show {
      animation: popBanner 1.15s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .banner-main {
      font-size: 46px;
      font-weight: 900;
      letter-spacing: 3px;
      color: #fff;
      text-shadow: 0 6px 24px rgba(0, 0, 0, 0.75);
    }
    .banner-sub {
      margin-top: 2px;
      font-size: 14px;
      font-weight: 800;
      letter-spacing: 1.5px;
      color: #fde047;
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.75);
    }
    @keyframes popBanner {
      0% { opacity: 0; transform: scale(1.7); }
      18% { opacity: 1; transform: scale(1); }
      78% { opacity: 1; transform: scale(1); }
      100% { opacity: 0; transform: scale(0.92) translateY(-10px); }
    }

    /* Bottom Helper + Spin Pill */
    .bottom-bar {
      position: absolute;
      left: 14px;
      right: 14px;
      bottom: 14px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }
    .meter-row {
      display: flex;
      align-items: center;
      gap: 10px;
      background: rgba(11, 17, 24, 0.76);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 999px;
      padding: 5px 14px;
      opacity: 0;
      transition: opacity 0.15s;
    }
    .meter-row.visible {
      opacity: 1;
    }
    .meter-lbl {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1px;
      color: #94a3b8;
    }
    .meter-val {
      font-size: 12px;
      font-weight: 900;
      color: #38bdf8;
      min-width: 58px;
      text-align: center;
    }
    .helper {
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 1.2px;
      color: rgba(255, 255, 255, 0.78);
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.8);
      transition: opacity 0.35s;
      text-align: center;
    }
    .hidden {
      display: none !important;
    }
  </style>
</head>
<body>
  <canvas id="gameCanvas"></canvas>

  <div class="hud">
    <!-- Frames Scoreboard -->
    <div class="scoreboard ${mode === 'pins' ? 'hidden' : ''}" id="scoreboard">
      <div class="frames-row" id="framesRow"></div>
      <div class="total-pill">
        <span class="total-lbl">SCORE</span>
        <span class="total-val" id="totalScoreVal">0</span>
      </div>
    </div>

    <!-- Pins Challenge HUD -->
    <div class="pins-hud ${mode === 'frames' ? 'hidden' : ''}" id="pinsHud">
      <div class="pins-top">
        <span class="pins-title" id="pinsSub">KNOCK ${targetValue} PINS</span>
        <span class="pins-count"><span id="pinsGotVal">0</span><small> / ${targetValue}</small></span>
      </div>
      <div class="pins-bar"><div class="pins-fill" id="pinsFill"></div></div>
    </div>

    <div class="banner" id="banner">
      <div class="banner-main" id="bannerMain">STRIKE!</div>
      <div class="banner-sub" id="bannerSub">ALL 10 PINS</div>
    </div>

    <div class="bottom-bar">
      <div class="meter-row" id="meterRow">
        <span class="meter-lbl">PWR</span>
        <span class="meter-val" id="pwrVal">80%</span>
        <span class="meter-lbl">SPIN</span>
        <span class="meter-val" id="spinVal">STRAIGHT</span>
      </div>
      <div class="helper" id="helper">DRAG TO LINE UP &bull; FLICK UP TO BOWL</div>
    </div>
  </div>

  <script>
    (function () {
      const MODE = '${mode}';
      const TARGET_VAL = ${targetValue};

      // World Constants
      const LANE_HALF_W = 82;
      const GUTTER_OUTER = 104;
      const FOUL_Z = 0;
      const OIL_END_Z = 330;
      const HEADPIN_Z = 480;
      const ROW_STEP = 34;
      const COL_STEP = 38;
      const DECK_END_Z = 626;
      const PIT_END_Z = 700;
      const BALL_START_Z = -48;
      const BALL_R = 13.5;
      const PIN_R = 7.6;
      const PIN_H = 54;
      const BALL_MASS = 7.5;
      const PIN_MASS = 1.0;
      const STEP = 1 / 240;

      // DOM refs
      const canvas = document.getElementById('gameCanvas');
      const ctx = canvas.getContext('2d');
      const framesRow = document.getElementById('framesRow');
      const totalScoreVal = document.getElementById('totalScoreVal');
      const pinsGotVal = document.getElementById('pinsGotVal');
      const pinsFill = document.getElementById('pinsFill');
      const pinsSub = document.getElementById('pinsSub');
      const bannerEl = document.getElementById('banner');
      const bannerMain = document.getElementById('bannerMain');
      const bannerSub = document.getElementById('bannerSub');
      const meterRow = document.getElementById('meterRow');
      const pwrVal = document.getElementById('pwrVal');
      const spinVal = document.getElementById('spinVal');
      const helperEl = document.getElementById('helper');

      function sendNative(data) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(data));
        }
      }

      // --- Web Audio Synthesizer ---
      const Sound = {
        ctx: null,
        init() {
          if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) this.ctx = new AC();
          }
          if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
          }
        },
        playLaunch() {
          if (!this.ctx) return;
          try {
            const t = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(125, t);
            osc.frequency.exponentialRampToValueAtTime(55, t + 0.14);
            gain.gain.setValueAtTime(0.24, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.15);
          } catch (e) {}
        },
        playPinHit(strength) {
          if (!this.ctx) return;
          try {
            const t = this.ctx.currentTime;
            const vol = Math.min(0.45, 0.12 + strength * 0.25);
            // Crisp wooden clack (triangle + bandpass click)
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(720 + Math.random() * 240, t);
            osc.frequency.exponentialRampToValueAtTime(190, t + 0.085);
            gain.gain.setValueAtTime(vol, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.09);
          } catch (e) {}
        },
        playGutter() {
          if (!this.ctx) return;
          try {
            const t = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(110, t);
            osc.frequency.exponentialRampToValueAtTime(48, t + 0.18);
            gain.gain.setValueAtTime(0.18, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.19);
          } catch (e) {}
        },
        playChord(freqs) {
          if (!this.ctx) return;
          try {
            const t = this.ctx.currentTime;
            freqs.forEach((f, idx) => {
              const osc = this.ctx.createOscillator();
              const gain = this.ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(f, t + idx * 0.065);
              gain.gain.setValueAtTime(0.22, t + idx * 0.065);
              gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.065 + 0.36);
              osc.connect(gain);
              gain.connect(this.ctx.destination);
              osc.start(t + idx * 0.065);
              osc.stop(t + idx * 0.065 + 0.36);
            });
          } catch (e) {}
        }
      };

      // --- Responsive Camera ---
      let W = 390, H = 800, dpr = 1;
      let camZ = -280, FOV = 480, camY = 250, horizonY = 110;

      function updateCamera() {
        FOV = Math.min(W * 1.25, H * 0.72);
        const sStart = FOV / (BALL_START_Z - camZ);
        const sBack = FOV / (DECK_END_Z - camZ);
        camY = (0.48 * H) / (sStart - sBack);
        horizonY = 0.29 * H - camY * sBack;
      }

      function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth || 390;
        H = window.innerHeight || 800;
        canvas.width = Math.floor(W * dpr);
        canvas.height = Math.floor(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        updateCamera();
      }
      window.addEventListener('resize', resize);
      resize();

      function proj(x, y, z) {
        const dz = z - camZ;
        const s = FOV / Math.max(dz, 35);
        return {
          x: W * 0.5 + x * s,
          y: horizonY + (camY - y) * s,
          s,
        };
      }

      // --- Game State ---
      const NUM_FRAMES = MODE === 'frames' ? TARGET_VAL : 99;
      let phase = 'AIM'; // 'AIM' | 'ROLLING' | 'SETTLING' | 'SWEEPING' | 'DONE'
      let ball = null;
      let pins = [];
      let particles = [];
      let ballTrail = [];
      let shake = 0;

      // Scoring state
      let rolls = []; // flat array of pin counts knocked per roll
      let frameIndex = 0; // 0-based
      let rollInFrame = 0; // 0, 1 (or 2 on final bonus frame)
      let standingBeforeRoll = 10;
      let totalPinsKnocked = 0;
      let totalStrikes = 0;
      let settleTimer = 0;
      let sweepProgress = 0;
      let sweepWillResetAll = false;
      let hitCooldownSound = 0;
      let sentPinHitThisRoll = false;
      let hasEverLaunched = false;

      // Touch / Swipe state
      let touchActive = false;
      let touchId = null;
      let swipeHistory = []; // { x, y, t }
      let startTouch = null;
      let aimPreview = { vx: 0, vz: 620, spin: 0, active: false };

      function createRack() {
        const list = [];
        const rows = [
          [0],
          [-0.5, 0.5],
          [-1, 0, 1],
          [-1.5, -0.5, 0.5, 1.5],
        ];
        let id = 1;
        for (let r = 0; r < rows.length; r++) {
          const z = HEADPIN_Z + r * ROW_STEP;
          for (let c = 0; c < rows[r].length; c++) {
            list.push({
              id: id++,
              x: rows[r][c] * COL_STEP,
              z,
              vx: 0,
              vz: 0,
              y: 0,
              vy: 0,
              knocked: false,
              cleared: false,
              tilt: 0,       // 0 = upright, PI/2 = flat on deck
              tiltVel: 0,
              fallAngle: 0,  // direction of lean in XZ plane
              spinAngle: 0,
              spinVel: 0,
            });
          }
        }
        return list;
      }

      function resetBall(xPos) {
        const clampedX = Math.max(-LANE_HALF_W + BALL_R + 4, Math.min(LANE_HALF_W - BALL_R - 4, xPos ?? 0));
        ball = {
          x: clampedX,
          y: 0,
          z: BALL_START_Z,
          vx: 0,
          vy: 0,
          vz: 0,
          spin: 0,
          rollAngle: 0,
          inGutter: false,
          inPit: false,
        };
        ballTrail = [];
      }

      function showBanner(main, sub, color) {
        bannerMain.textContent = main;
        bannerMain.style.color = color || '#ffffff';
        bannerSub.textContent = sub || '';
        bannerEl.classList.remove('show');
        void bannerEl.offsetWidth;
        bannerEl.classList.add('show');
      }

      // Compute standard bowling frame totals for NUM_FRAMES
      function computeFrames() {
        const out = [];
        let ri = 0;
        let running = 0;
        for (let f = 0; f < NUM_FRAMES; f++) {
          const isLast = f === NUM_FRAMES - 1;
          const r1 = rolls[ri];
          const r2 = rolls[ri + 1];
          const r3 = rolls[ri + 2];
          let d1 = '', d2 = '', d3 = '';
          let score = null;

          if (!isLast) {
            if (r1 !== undefined) {
              if (r1 === 10) {
                d1 = 'X';
                if (r2 !== undefined && r3 !== undefined) {
                  running += 10 + r2 + r3;
                  score = running;
                }
                ri += 1;
              } else {
                d1 = r1 === 0 ? '-' : String(r1);
                if (r2 !== undefined) {
                  if (r1 + r2 === 10) {
                    d2 = '/';
                    if (r3 !== undefined) {
                      running += 10 + r3;
                      score = running;
                    }
                  } else {
                    d2 = r2 === 0 ? '-' : String(r2);
                    running += r1 + r2;
                    score = running;
                  }
                }
                ri += 2;
              }
            }
          } else {
            // Final frame: up to 3 rolls
            if (r1 !== undefined) {
              d1 = r1 === 10 ? 'X' : (r1 === 0 ? '-' : String(r1));
            }
            if (r2 !== undefined) {
              if (r1 === 10) {
                d2 = r2 === 10 ? 'X' : (r2 === 0 ? '-' : String(r2));
              } else if (r1 + r2 === 10) {
                d2 = '/';
              } else {
                d2 = r2 === 0 ? '-' : String(r2);
              }
            }
            if (r3 !== undefined) {
              if (r3 === 10) d3 = 'X';
              else if (r2 !== undefined && r1 === 10 && r2 < 10 && r2 + r3 === 10) d3 = '/';
              else d3 = r3 === 0 ? '-' : String(r3);
            }
            const needsThird = r1 === 10 || (r1 !== undefined && r2 !== undefined && r1 + r2 === 10);
            if (needsThird && r3 !== undefined) {
              running += r1 + r2 + r3;
              score = running;
            } else if (!needsThird && r1 !== undefined && r2 !== undefined) {
              running += r1 + r2;
              score = running;
            }
          }
          out.push({ d1, d2, d3, isLast, score });
        }
        return { frames: out, total: running };
      }

      function renderHud() {
        if (MODE === 'frames') {
          const { frames, total } = computeFrames();
          framesRow.innerHTML = frames.map((fr, idx) => {
            const active = idx === frameIndex && phase !== 'DONE' ? 'active' : '';
            const c1 = fr.d1 === 'X' ? 'strike' : '';
            const c2 = fr.d2 === 'X' ? 'strike' : (fr.d2 === '/' ? 'spare' : '');
            const c3 = fr.d3 === 'X' ? 'strike' : (fr.d3 === '/' ? 'spare' : '');
            const thirdCell = fr.isLast ? '<div class="roll-cell ' + c3 + '">' + fr.d3 + '</div>' : '';
            return (
              '<div class="frame-box ' + active + '">' +
                '<div class="frame-head">' + (idx + 1) + '</div>' +
                '<div class="frame-rolls">' +
                  '<div class="roll-cell ' + c1 + '">' + fr.d1 + '</div>' +
                  '<div class="roll-cell ' + c2 + '">' + fr.d2 + '</div>' +
                  thirdCell +
                '</div>' +
                '<div class="frame-total">' + (fr.score !== null ? fr.score : '') + '</div>' +
              '</div>'
            );
          }).join('');
          totalScoreVal.textContent = String(total);
        } else {
          const clamped = Math.min(totalPinsKnocked, TARGET_VAL);
          pinsGotVal.textContent = String(clamped);
          pinsFill.style.width = Math.min(100, (clamped / TARGET_VAL) * 100) + '%';
          pinsSub.textContent = 'FRAME ' + (frameIndex + 1) + ' \u2022 BALL ' + (rollInFrame + 1);
        }
      }

      function initGame() {
        phase = 'AIM';
        pins = createRack();
        resetBall(0);
        particles = [];
        shake = 0;
        rolls = [];
        frameIndex = 0;
        rollInFrame = 0;
        standingBeforeRoll = 10;
        totalPinsKnocked = 0;
        totalStrikes = 0;
        settleTimer = 0;
        sweepProgress = 0;
        aimPreview.active = false;
        meterRow.classList.remove('visible');
        if (!hasEverLaunched) {
          helperEl.style.opacity = '1';
        }
        renderHud();
      }

      window.addEventListener('message', (e) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.action === 'RESTART') initGame();
        } catch (err) {}
      });
      document.addEventListener('message', (e) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.action === 'RESTART') initGame();
        } catch (err) {}
      });

      // --- Touch / Mouse Aim & Flick Input ---
      function getSwipeMetrics() {
        if (swipeHistory.length < 2) return null;
        const first = swipeHistory[0];
        const last = swipeHistory[swipeHistory.length - 1];
        const totalDy = first.y - last.y; // positive = swiped upward
        if (totalDy < 26) return null;

        // Recent velocity over last ~110ms for snappy flick speed & curve spin
        const cutoff = last.t - 120;
        let ref = first;
        for (let i = swipeHistory.length - 1; i >= 0; i--) {
          if (swipeHistory[i].t <= cutoff) {
            ref = swipeHistory[i];
            break;
          }
        }
        const dt = Math.max(0.016, (last.t - ref.t) / 1000);
        const vyScreen = (ref.y - last.y) / dt; // px/s upward
        const vxScreen = (last.x - ref.x) / dt; // px/s lateral at release

        // Overall direction vector from start to end
        const overallDx = last.x - first.x;
        const dirAngle = Math.atan2(overallDx, Math.max(totalDy, 40));

        // Curvature: difference between end horizontal slope and early horizontal slope
        const midIdx = Math.floor(swipeHistory.length / 2);
        const mid = swipeHistory[midIdx];
        const earlyDx = mid.x - first.x;
        const earlyDy = Math.max(12, first.y - mid.y);
        const lateDx = last.x - mid.x;
        const lateDy = Math.max(12, mid.y - last.y);
        const curveRatio = (lateDx / lateDy) - (earlyDx / earlyDy);

        const speedNorm = Math.min(1, Math.max(0.25, (vyScreen - 180) / 1500));
        const vz = 440 + speedNorm * 400; // 440..840 world units/sec
        const vx = Math.max(-240, Math.min(240, Math.sin(dirAngle) * vz * 0.42));

        // Spin: positive spin hooks right, negative spin hooks left
        const rawSpin = curveRatio * 145 + (vxScreen * 0.045);
        const spin = Math.max(-190, Math.min(190, rawSpin));

        return { vx, vz, spin, powerPct: Math.round(45 + speedNorm * 55) };
      }

      function updateMeterUI(metrics) {
        if (!metrics) {
          meterRow.classList.remove('visible');
          return;
        }
        meterRow.classList.add('visible');
        pwrVal.textContent = metrics.powerPct + '%';
        const s = metrics.spin;
        if (Math.abs(s) < 22) {
          spinVal.textContent = 'STRAIGHT';
          spinVal.style.color = '#e2e8f0';
        } else if (s < 0) {
          spinVal.textContent = '\u21B0 HOOK L';
          spinVal.style.color = '#38bdf8';
        } else {
          spinVal.textContent = 'HOOK R \u21B1';
          spinVal.style.color = '#ff9e44';
        }
      }

      function onPointerDown(px, py, id) {
        Sound.init();
        if (phase !== 'AIM') return;
        touchActive = true;
        touchId = id;
        const now = performance.now();
        startTouch = { x: px, y: py, t: now };
        swipeHistory = [{ x: px, y: py, t: now }];
        aimPreview.active = false;

        // If tapping in the bottom zone, immediately line up ball X
        if (py > H * 0.56) {
          const sStart = FOV / (BALL_START_Z - camZ);
          const worldX = (px - W * 0.5) / sStart;
          ball.x = Math.max(-LANE_HALF_W + BALL_R + 4, Math.min(LANE_HALF_W - BALL_R - 4, worldX));
        }
      }

      function onPointerMove(px, py, id) {
        if (!touchActive || id !== touchId || phase !== 'AIM') return;
        const now = performance.now();
        swipeHistory.push({ x: px, y: py, t: now });
        if (swipeHistory.length > 18) swipeHistory.shift();

        const upward = startTouch.y - py;
        if (upward < 18) {
          // Sliding sideways to position ball — reset flick anchor so positioning doesn't skew aim/spin
          startTouch = { x: px, y: py, t: now };
          swipeHistory = [{ x: px, y: py, t: now }];
          const sStart = FOV / (BALL_START_Z - camZ);
          const worldX = (px - W * 0.5) / sStart;
          ball.x = Math.max(-LANE_HALF_W + BALL_R + 4, Math.min(LANE_HALF_W - BALL_R - 4, worldX));
          aimPreview.active = false;
          updateMeterUI(null);
        } else {
          const metrics = getSwipeMetrics();
          if (metrics) {
            aimPreview = { vx: metrics.vx, vz: metrics.vz, spin: metrics.spin, active: true };
            updateMeterUI(metrics);
          }
        }
      }

      function onPointerUp(id) {
        if (!touchActive || id !== touchId) return;
        touchActive = false;
        touchId = null;

        if (phase !== 'AIM') return;
        const metrics = getSwipeMetrics();
        aimPreview.active = false;

        if (!metrics) {
          updateMeterUI(null);
          return;
        }

        // Launch ball!
        hasEverLaunched = true;
        helperEl.style.opacity = '0';
        ball.vx = metrics.vx;
        ball.vz = metrics.vz;
        ball.spin = metrics.spin;
        ball.inGutter = false;
        ball.inPit = false;
        sentPinHitThisRoll = false;
        phase = 'ROLLING';
        Sound.playLaunch();
      }

      canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (touchActive) return;
        const t = e.changedTouches[0];
        onPointerDown(t.clientX, t.clientY, t.identifier);
      }, { passive: false });

      canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === touchId) {
            onPointerMove(t.clientX, t.clientY, t.identifier);
          }
        }
      }, { passive: false });

      canvas.addEventListener('touchend', (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === touchId) {
            onPointerUp(touchId);
          }
        }
      }, { passive: false });

      canvas.addEventListener('touchcancel', (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === touchId) {
            onPointerUp(touchId);
          }
        }
      });

      canvas.addEventListener('mousedown', (e) => onPointerDown(e.clientX, e.clientY, 'mouse'));
      window.addEventListener('mousemove', (e) => onPointerMove(e.clientX, e.clientY, 'mouse'));
      window.addEventListener('mouseup', () => onPointerUp('mouse'));

      // --- Particles ---
      function spawnBurst(x, y, z, color, count) {
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 40 + Math.random() * 140;
          particles.push({
            x, y: y + 6, z,
            vx: Math.cos(a) * sp,
            vy: 60 + Math.random() * 140,
            vz: Math.sin(a) * sp,
            life: 0.45 + Math.random() * 0.35,
            maxLife: 0.75,
            size: 2.2 + Math.random() * 3,
            color,
          });
        }
      }

      // --- Physics Step ---
      function stepPhysics(dt) {
        if (hitCooldownSound > 0) hitCooldownSound -= dt;

        // Update particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.vy -= 420 * dt;
          p.x += p.vx * dt;
          p.y = Math.max(0, p.y + p.vy * dt);
          p.z += p.vz * dt;
          p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
        }

        if (shake > 0) shake = Math.max(0, shake - dt * 28);

        if (phase === 'SWEEPING') {
          sweepProgress += dt * 1.45;
          if (sweepProgress >= 0.55) {
            for (let i = 0; i < pins.length; i++) {
              if (pins[i].knocked) pins[i].cleared = true;
            }
          }
          if (sweepProgress >= 1) {
            if (sweepWillResetAll) {
              pins = createRack();
              standingBeforeRoll = 10;
            } else {
              pins = pins.filter(p => !p.cleared);
              standingBeforeRoll = pins.length;
            }
            resetBall(ball ? ball.x : 0);
            phase = 'AIM';
            meterRow.classList.remove('visible');
            renderHud();
          }
          return;
        }

        if (phase !== 'ROLLING' && phase !== 'SETTLING') return;

        // Ball motion
        if (!ball.inPit) {
          if (!ball.inGutter && Math.abs(ball.x) > LANE_HALF_W - BALL_R * 0.28 && ball.z > FOUL_Z) {
            ball.inGutter = true;
            ball.spin = 0;
            ball.vx = 0;
            ball.x = ball.x > 0 ? (LANE_HALF_W + 10) : -(LANE_HALF_W + 10);
            Sound.playGutter();
            sendNative({ type: 'GUTTER' });
            showBanner('GUTTER', 'TRY CURVING INWARD', '#ef4444');
          }

          if (ball.inGutter) {
            const targetGutterX = ball.x > 0 ? (LANE_HALF_W + 11) : -(LANE_HALF_W + 11);
            ball.x += (targetGutterX - ball.x) * 12 * dt;
            ball.vz *= (1 - 0.18 * dt);
          } else {
            // Oil pattern: light hook early, strong hook after OIL_END_Z
            const grip = ball.z < OIL_END_Z ? 0.24 : 1.55;
            ball.vx += ball.spin * grip * dt;
            ball.spin *= (1 - 0.55 * grip * dt);
            ball.vz *= (1 - 0.08 * dt);
          }

          ball.x += ball.vx * dt;
          ball.z += ball.vz * dt;
          ball.rollAngle += ball.vz * dt / BALL_R;

          if (ball.z > DECK_END_Z + 12) {
            ball.inPit = true;
          }
        } else {
          // Ball drops slightly into pit behind deck
          ball.y = Math.max(-22, ball.y - 95 * dt);
          ball.vz *= (1 - 4.5 * dt);
          ball.vx *= (1 - 4.5 * dt);
          ball.z = Math.min(PIT_END_Z, ball.z + ball.vz * dt);
        }

        // Ball-to-Pin collisions
        if (!ball.inGutter && !ball.inPit) {
          const hitDist = BALL_R + PIN_R;
          for (let i = 0; i < pins.length; i++) {
            const p = pins[i];
            if (p.cleared) continue;
            const dx = p.x - ball.x;
            const dz = p.z - ball.z;
            const d2 = dx * dx + dz * dz;
            if (d2 < hitDist * hitDist && d2 > 0.0001) {
              const d = Math.sqrt(d2);
              const nx = dx / d;
              const nz = dz / d;

              // Separate overlap
              const overlap = hitDist - d;
              p.x += nx * overlap * 0.88;
              p.z += nz * overlap * 0.88;
              ball.x -= nx * overlap * 0.12;
              ball.z -= nz * overlap * 0.12;

              const rvx = p.vx - ball.vx;
              const rvz = p.vz - ball.vz;
              const relNorm = rvx * nx + rvz * nz;
              if (relNorm < 0) {
                const restitution = 0.72;
                const j = -(1 + restitution) * relNorm / (1 / BALL_MASS + 1 / PIN_MASS);
                p.vx += (j / PIN_MASS) * nx + (Math.random() - 0.5) * 28;
                p.vz += (j / PIN_MASS) * nz;
                ball.vx -= (j / BALL_MASS) * nx * 0.65;
                ball.vz -= (j / BALL_MASS) * nz * 0.55;

                if (!p.knocked) {
                  p.knocked = true;
                  p.fallAngle = Math.atan2(p.vx, p.vz);
                  p.tiltVel = 5.5 + Math.random() * 4.5;
                  p.spinVel = (Math.random() - 0.5) * 14;
                  p.vy = 28 + Math.random() * 45;
                }
                shake = Math.min(10, shake + 4.5);
                spawnBurst(p.x, 18, p.z, '#ffb677', 7);
                if (hitCooldownSound <= 0) {
                  Sound.playPinHit(Math.min(1, Math.abs(relNorm) / 550));
                  hitCooldownSound = 0.045;
                }
                if (!sentPinHitThisRoll) {
                  sentPinHitThisRoll = true;
                  sendNative({ type: 'PIN_HIT' });
                }
              }
            }
          }
        }

        // Pin-to-Pin collisions + pin motion
        const pinHitDist = PIN_R * 2;
        for (let i = 0; i < pins.length; i++) {
          const a = pins[i];
          if (a.cleared) continue;
          for (let k = i + 1; k < pins.length; k++) {
            const b = pins[k];
            if (b.cleared) continue;
            const dx = b.x - a.x;
            const dz = b.z - a.z;
            const d2 = dx * dx + dz * dz;
            if (d2 < pinHitDist * pinHitDist && d2 > 0.0001) {
              const d = Math.sqrt(d2);
              const nx = dx / d;
              const nz = dz / d;
              const overlap = (pinHitDist - d) * 0.5;
              a.x -= nx * overlap;
              a.z -= nz * overlap;
              b.x += nx * overlap;
              b.z += nz * overlap;

              const rvx = b.vx - a.vx;
              const rvz = b.vz - a.vz;
              const relNorm = rvx * nx + rvz * nz;
              if (relNorm < 0) {
                const j = -(1 + 0.65) * relNorm * 0.5;
                a.vx -= j * nx;
                a.vz -= j * nz;
                b.vx += j * nx;
                b.vz += j * nz;

                const impactSpeed = Math.abs(relNorm);
                if (impactSpeed > 26) {
                  if (!a.knocked) {
                    a.knocked = true;
                    a.fallAngle = Math.atan2(a.vx, a.vz);
                    a.tiltVel = 4.5 + Math.random() * 4;
                    a.spinVel = (Math.random() - 0.5) * 12;
                  }
                  if (!b.knocked) {
                    b.knocked = true;
                    b.fallAngle = Math.atan2(b.vx, b.vz);
                    b.tiltVel = 4.5 + Math.random() * 4;
                    b.spinVel = (Math.random() - 0.5) * 12;
                  }
                  spawnBurst((a.x + b.x) * 0.5, 16, (a.z + b.z) * 0.5, '#fde047', 4);
                  if (hitCooldownSound <= 0) {
                    Sound.playPinHit(Math.min(1, impactSpeed / 400));
                    hitCooldownSound = 0.05;
                  }
                }
              }
            }
          }
        }

        // Update each pin velocity, bounce off kickbacks, topple
        let anyMoving = false;
        for (let i = 0; i < pins.length; i++) {
          const p = pins[i];
          if (p.cleared) continue;

          p.x += p.vx * dt;
          p.z += p.vz * dt;

          // Kickback sideboards near pin deck
          if (p.z > HEADPIN_Z - 40 && p.z < DECK_END_Z) {
            if (p.x < -LANE_HALF_W + PIN_R) {
              p.x = -LANE_HALF_W + PIN_R;
              p.vx = Math.abs(p.vx) * 0.58;
            } else if (p.x > LANE_HALF_W - PIN_R) {
              p.x = LANE_HALF_W - PIN_R;
              p.vx = -Math.abs(p.vx) * 0.58;
            }
          }

          if (p.z > DECK_END_Z) {
            p.y = Math.max(-22, p.y - 180 * dt);
            p.vx *= (1 - 4.5 * dt);
            p.vz *= (1 - 4.5 * dt);
            if (p.z > PIT_END_Z) p.z = PIT_END_Z;
          } else {
            p.vx *= (1 - 2.6 * dt);
            p.vz *= (1 - 2.6 * dt);
            if (p.y > 0 || p.vy !== 0) {
              p.vy -= 480 * dt;
              p.y += p.vy * dt;
              if (p.y < 0) {
                p.y = 0;
                p.vy = Math.abs(p.vy) > 35 ? -p.vy * 0.3 : 0;
              }
            }
          }

          if (p.knocked) {
            p.tilt = Math.min(Math.PI * 0.5, p.tilt + p.tiltVel * dt);
            p.tiltVel += 9.5 * dt;
            p.spinAngle += p.spinVel * dt;
            p.spinVel *= (1 - 2.2 * dt);
          }

          const speedSq = p.vx * p.vx + p.vz * p.vz;
          if (speedSq > 220 || (p.knocked && p.tilt < Math.PI * 0.46)) {
            anyMoving = true;
          }
        }

        // Transition ROLLING -> SETTLING once ball reaches deck/pit
        if (phase === 'ROLLING' && (ball.inPit || ball.z > DECK_END_Z || ball.vz < 25)) {
          phase = 'SETTLING';
          settleTimer = 0;
        }

        if (phase === 'SETTLING') {
          settleTimer += dt;
          if (!anyMoving && settleTimer > 0.45 || settleTimer > 1.85) {
            finishRoll();
          }
        }
      }

      function finishRoll() {
        const knockedCount = pins.filter(p => p.knocked).length;
        const remaining = pins.length - knockedCount;
        rolls.push(knockedCount);
        totalPinsKnocked += knockedCount;

        const isStrike = rollInFrame === 0 && knockedCount === 10;
        const isSpare = rollInFrame === 1 && remaining === 0 && !isStrike;

        if (isStrike) {
          totalStrikes++;
          Sound.playChord([523.25, 659.25, 783.99, 1046.5]);
          sendNative({ type: 'STRIKE' });
          showBanner('STRIKE!', 'ALL 10 PINS CRUSHED', '#fde047');
          spawnBurst(0, 26, HEADPIN_Z + 30, '#fde047', 22);
        } else if (isSpare) {
          Sound.playChord([440, 554.37, 659.25]);
          sendNative({ type: 'SPARE' });
          showBanner('SPARE!', 'CLEAN PICKUP', '#38bdf8');
        } else if (knockedCount === 0 && !ball.inGutter) {
          showBanner('MISS', 'AIM FOR THE POCKET', '#94a3b8');
        } else if (knockedCount >= 7) {
          showBanner(knockedCount + ' PINS!', remaining + ' LEFT TO SPARE', '#ff9e44');
        }

        // Check Alarm Challenge ('pins') win
        if (MODE === 'pins') {
          renderHud();
          if (totalPinsKnocked >= TARGET_VAL) {
            phase = 'DONE';
            const { total } = computeFrames();
            setTimeout(() => {
              sendNative({
                type: 'STAGE_CLEAR',
                score: total,
                strikes: totalStrikes,
                pins: totalPinsKnocked,
              });
            }, 950);
            return;
          }

          if (remaining === 0 || rollInFrame === 1) {
            frameIndex++;
            rollInFrame = 0;
            sweepWillResetAll = true;
          } else {
            rollInFrame = 1;
            sweepWillResetAll = false;
          }
          phase = 'SWEEPING';
          sweepProgress = 0;
          return;
        }

        // Frames mode progression
        const isLastFrame = frameIndex === NUM_FRAMES - 1;
        let matchDone = false;

        if (!isLastFrame) {
          if (isStrike || rollInFrame === 1) {
            frameIndex++;
            rollInFrame = 0;
            sweepWillResetAll = true;
          } else {
            rollInFrame = 1;
            sweepWillResetAll = false;
          }
        } else {
          // Final frame bonus logic
          const rStart = rolls.length - 1 - rollInFrame;
          const r1 = rolls[rStart];
          const r2 = rolls[rStart + 1];
          if (rollInFrame === 0) {
            if (r1 === 10) {
              rollInFrame = 1;
              sweepWillResetAll = true;
            } else {
              rollInFrame = 1;
              sweepWillResetAll = false;
            }
          } else if (rollInFrame === 1) {
            if (r1 === 10 || r1 + r2 === 10) {
              rollInFrame = 2;
              sweepWillResetAll = remaining === 0;
            } else {
              matchDone = true;
            }
          } else {
            matchDone = true;
          }
        }

        renderHud();

        if (matchDone) {
          phase = 'DONE';
          const { total } = computeFrames();
          setTimeout(() => {
            sendNative({
              type: 'STAGE_CLEAR',
              score: total,
              strikes: totalStrikes,
              pins: totalPinsKnocked,
            });
          }, 1100);
          return;
        }

        phase = 'SWEEPING';
        sweepProgress = 0;
      }

      // --- Rendering ---
      function drawQuad(p1, p2, p3, p4, fill) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.lineTo(p4.x, p4.y);
        ctx.closePath();
        ctx.fill();
      }

      function renderLane() {
        // Cosmic alley backdrop
        const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
        bgGrad.addColorStop(0, '#070b17');
        bgGrad.addColorStop(0.35, '#131836');
        bgGrad.addColorStop(1, '#080b14');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        // Ambient ceiling neon glow arches
        const archZs = [120, 260, 410, 560];
        for (let i = 0; i < archZs.length; i++) {
          const az = archZs[i];
          const al = proj(-GUTTER_OUTER - 32, 0, az);
          const ar = proj(GUTTER_OUTER + 32, 0, az);
          const atop = proj(0, 145, az);
          ctx.strokeStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.16)' : 'rgba(255, 115, 21, 0.16)';
          ctx.lineWidth = Math.max(1.5, 4 * al.s);
          ctx.beginPath();
          ctx.moveTo(al.x, al.y);
          ctx.quadraticCurveTo(W * 0.5, atop.y, ar.x, ar.y);
          ctx.stroke();
        }

        const zNear = -120;
        const zFar = DECK_END_Z;

        // Left & right gutters
        const glN1 = proj(-GUTTER_OUTER, -5, zNear);
        const glN2 = proj(-LANE_HALF_W, -5, zNear);
        const glF2 = proj(-LANE_HALF_W, -5, zFar);
        const glF1 = proj(-GUTTER_OUTER, -5, zFar);
        drawQuad(glN1, glN2, glF2, glF1, '#111827');

        const grN1 = proj(LANE_HALF_W, -5, zNear);
        const grN2 = proj(GUTTER_OUTER, -5, zNear);
        const grF2 = proj(GUTTER_OUTER, -5, zFar);
        const grF1 = proj(LANE_HALF_W, -5, zFar);
        drawQuad(grN1, grN2, grF2, grF1, '#111827');

        // Neon gutter rails
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(glN1.x, glN1.y); ctx.lineTo(glF1.x, glF1.y);
        ctx.moveTo(grN2.x, grN2.y); ctx.lineTo(grF2.x, grF2.y);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 115, 21, 0.65)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(glN2.x, glN2.y); ctx.lineTo(glF2.x, glF2.y);
        ctx.moveTo(grN1.x, grN1.y); ctx.lineTo(grF1.x, grF1.y);
        ctx.stroke();

        // Polished maple lane planks (12 longitudinal boards)
        const numPlanks = 12;
        const plankW = (LANE_HALF_W * 2) / numPlanks;
        for (let i = 0; i < numPlanks; i++) {
          const x1 = -LANE_HALF_W + i * plankW;
          const x2 = x1 + plankW;
          const p1 = proj(x1, 0, zNear);
          const p2 = proj(x2, 0, zNear);
          const p3 = proj(x2, 0, zFar);
          const p4 = proj(x1, 0, zFar);
          const shade = i % 2 === 0 ? '#d89b52' : '#c78840';
          drawQuad(p1, p2, p3, p4, shade);
        }

        // Depth shading & oil sheen over lane
        const laneTop = proj(0, 0, zFar).y;
        const laneBot = proj(0, 0, zNear).y;
        const sheen = ctx.createLinearGradient(0, laneTop, 0, laneBot);
        sheen.addColorStop(0, 'rgba(15, 23, 42, 0.25)');
        sheen.addColorStop(0.45, 'rgba(255, 235, 195, 0.14)');
        sheen.addColorStop(1, 'rgba(15, 23, 42, 0.18)');
        const l1 = proj(-LANE_HALF_W, 0, zNear);
        const l2 = proj(LANE_HALF_W, 0, zNear);
        const l3 = proj(LANE_HALF_W, 0, zFar);
        const l4 = proj(-LANE_HALF_W, 0, zFar);
        drawQuad(l1, l2, l3, l4, sheen);

        // Foul Line (z = 0)
        const fl1 = proj(-LANE_HALF_W, 0, FOUL_Z);
        const fl2 = proj(LANE_HALF_W, 0, FOUL_Z);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = Math.max(2, 3.5 * fl1.s);
        ctx.beginPath();
        ctx.moveTo(fl1.x, fl1.y);
        ctx.lineTo(fl2.x, fl2.y);
        ctx.stroke();

        // Approach Dots (z = -18)
        for (let i = -3; i <= 3; i++) {
          const dp = proj(i * 19, 0, -18);
          ctx.fillStyle = 'rgba(20, 18, 16, 0.45)';
          ctx.beginPath();
          ctx.ellipse(dp.x, dp.y, 2.5 * dp.s, 1.4 * dp.s, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Targeting Chevrons / Arrows (z = 165)
        for (let i = -3; i <= 3; i++) {
          const ax = i * 19;
          const az = 165 + (3 - Math.abs(i)) * 8;
          const tip = proj(ax, 0, az + 14);
          const left = proj(ax - 4.5, 0, az);
          const right = proj(ax + 4.5, 0, az);
          ctx.fillStyle = i === 0 ? '#ff7315' : 'rgba(30, 27, 24, 0.55)';
          ctx.beginPath();
          ctx.moveTo(tip.x, tip.y);
          ctx.lineTo(right.x, right.y);
          ctx.lineTo(left.x, left.y);
          ctx.closePath();
          ctx.fill();
        }

        // Pin-deck back hood / masking unit
        const bkL = proj(-GUTTER_OUTER, 0, zFar);
        const bkR = proj(GUTTER_OUTER, 0, zFar);
        const bkTopL = proj(-GUTTER_OUTER, 86, zFar);
        const bkTopR = proj(GUTTER_OUTER, 86, zFar);
        drawQuad(bkL, bkR, bkTopR, bkTopL, '#090d16');

        // Dark pit opening
        const pitL = proj(-LANE_HALF_W, 0, zFar);
        const pitR = proj(LANE_HALF_W, 0, zFar);
        const pitTL = proj(-LANE_HALF_W, 56, zFar);
        const pitTR = proj(LANE_HALF_W, 56, zFar);
        drawQuad(pitL, pitR, pitTR, pitTL, '#04060c');

        // Glowing neon header bar over pit
        const barL = proj(-GUTTER_OUTER + 4, 72, zFar);
        const barR = proj(GUTTER_OUTER - 4, 72, zFar);
        ctx.strokeStyle = '#ff7315';
        ctx.lineWidth = Math.max(2, 4 * barL.s);
        ctx.beginPath();
        ctx.moveTo(barL.x, barL.y);
        ctx.lineTo(barR.x, barR.y);
        ctx.stroke();
      }

      function renderAimGuide() {
        if (phase !== 'AIM') return;
        const previewVx = aimPreview.active ? aimPreview.vx : 0;
        const previewVz = aimPreview.active ? aimPreview.vz : 600;
        const previewSpin = aimPreview.active ? aimPreview.spin : 0;

        let sx = ball.x;
        let sz = ball.z + BALL_R;
        let svx = previewVx;
        let svz = previewVz;
        let sspin = previewSpin;
        const dtSim = 0.055;

        for (let step = 0; step < 12; step++) {
          const grip = sz < OIL_END_Z ? 0.24 : 1.55;
          svx += sspin * grip * dtSim;
          sspin *= (1 - 0.55 * grip * dtSim);
          sx += svx * dtSim;
          sz += svz * dtSim;
          if (sz > HEADPIN_Z + 10) break;
          const p = proj(sx, 2, sz);
          const alpha = (1 - step / 13) * (aimPreview.active ? 0.88 : 0.42);
          ctx.fillStyle = aimPreview.active
            ? 'rgba(253, 224, 71, ' + alpha + ')'
            : 'rgba(255, 255, 255, ' + alpha + ')';
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(2, 4.2 * p.s), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      function drawPin(p) {
        if (p.cleared) return;
        const base = proj(p.x, Math.max(0, p.y), p.z);
        const sc = base.s;
        const r = PIN_R * sc;
        const h = PIN_H * sc;

        // Ground shadow
        const sh = proj(p.x, 0, p.z);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.beginPath();
        ctx.ellipse(sh.x, sh.y, r * 1.15, r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(base.x, base.y);

        // Rotate in 2D screen space according to tilt & fall direction
        if (p.tilt > 0.01) {
          const horizSign = Math.sin(p.fallAngle) >= 0 ? 1 : -1;
          const screenRot = horizSign * p.tilt * 0.92 + Math.sin(p.spinAngle) * p.tilt * 0.15;
          ctx.rotate(screenRot);
          const foreshorten = 1 - Math.abs(Math.cos(p.fallAngle)) * Math.sin(p.tilt) * 0.35;
          ctx.scale(1, Math.max(0.45, foreshorten));
        }

        // Pin silhouette (classic bowling pin shape)
        ctx.beginPath();
        ctx.moveTo(-r * 0.72, 0);
        ctx.bezierCurveTo(-r * 1.08, -h * 0.28, -r * 0.95, -h * 0.50, -r * 0.42, -h * 0.68);
        ctx.bezierCurveTo(-r * 0.36, -h * 0.80, -r * 0.54, -h * 0.90, -r * 0.36, -h);
        ctx.quadraticCurveTo(0, -h * 1.06, r * 0.36, -h);
        ctx.bezierCurveTo(r * 0.54, -h * 0.90, r * 0.36, -h * 0.80, r * 0.42, -h * 0.68);
        ctx.bezierCurveTo(r * 0.95, -h * 0.50, r * 1.08, -h * 0.28, r * 0.72, 0);
        ctx.closePath();

        const grad = ctx.createLinearGradient(-r, 0, r, 0);
        grad.addColorStop(0, '#cbd5e1');
        grad.addColorStop(0.38, '#ffffff');
        grad.addColorStop(0.75, '#f1f5f9');
        grad.addColorStop(1, '#94a3b8');
        ctx.fillStyle = grad;
        ctx.fill();

        // Red/orange neck stripes
        ctx.fillStyle = '#ff7315';
        ctx.fillRect(-r * 0.44, -h * 0.74, r * 0.88, h * 0.065);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-r * 0.42, -h * 0.64, r * 0.84, h * 0.045);

        ctx.restore();
      }

      function drawBall() {
        // Motion trail
        if (phase === 'ROLLING') {
          ballTrail.push({ x: ball.x, y: ball.y, z: ball.z });
          if (ballTrail.length > 14) ballTrail.shift();
        }
        for (let i = 0; i < ballTrail.length; i++) {
          const t = ballTrail[i];
          const tp = proj(t.x, t.y + BALL_R * 0.85, t.z);
          const frac = (i + 1) / ballTrail.length;
          ctx.fillStyle = 'rgba(255, 115, 21, ' + (frac * 0.25) + ')';
          ctx.beginPath();
          ctx.arc(tp.x, tp.y, BALL_R * tp.s * frac * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }

        const c = proj(ball.x, ball.y + BALL_R, ball.z);
        const sh = proj(ball.x, 0, ball.z);
        const r = BALL_R * c.s;

        // Shadow on lane
        if (!ball.inPit) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.beginPath();
          ctx.ellipse(sh.x, sh.y, r * 1.05, r * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Main glossy cosmic bowling ball
        const grad = ctx.createRadialGradient(
          c.x - r * 0.32, c.y - r * 0.34, r * 0.08,
          c.x, c.y, r,
        );
        grad.addColorStop(0, '#ffd4a3');
        grad.addColorStop(0.28, '#ff7315');
        grad.addColorStop(0.74, '#9a3412');
        grad.addColorStop(1, '#290f05');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
        ctx.fill();

        // Spinning finger holes
        const rot = ball.rollAngle;
        const holeOffset = Math.sin(rot);
        if (holeOffset > -0.3) {
          const hy = c.y - Math.cos(rot) * r * 0.36;
          const hx = c.x + Math.sin(ball.spin * 0.02) * r * 0.15;
          const hr = Math.max(1.2, r * 0.12);
          ctx.fillStyle = 'rgba(15, 10, 8, 0.72)';
          ctx.beginPath();
          ctx.arc(hx - hr * 1.3, hy, hr, 0, Math.PI * 2);
          ctx.arc(hx + hr * 1.3, hy, hr, 0, Math.PI * 2);
          ctx.arc(hx, hy + hr * 2.1, hr * 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      function drawSweepBar() {
        if (phase !== 'SWEEPING') return;
        const t = Math.sin(sweepProgress * Math.PI); // 0 -> 1 -> 0
        const barZ = HEADPIN_Z - 35 + sweepProgress * 155;
        const barY = (1 - t) * 58 + 4;
        const pL = proj(-LANE_HALF_W, barY, barZ);
        const pR = proj(LANE_HALF_W, barY, barZ);
        const pTL = proj(-LANE_HALF_W, barY + 18, barZ);
        const pTR = proj(LANE_HALF_W, barY + 18, barZ);
        drawQuad(pL, pR, pTR, pTL, '#1e293b');
        ctx.strokeStyle = '#ff7315';
        ctx.lineWidth = Math.max(2, 3 * pL.s);
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
      }

      function drawParticles() {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const pp = proj(p.x, p.y, p.z);
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(pp.x, pp.y, p.size * pp.s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      function render() {
        ctx.save();
        if (shake > 0.1) {
          ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        }

        renderLane();
        renderAimGuide();

        // Depth-sort pins + ball (furthest Z first)
        const drawables = [];
        for (let i = 0; i < pins.length; i++) {
          if (!pins[i].cleared) {
            drawables.push({ z: pins[i].z, kind: 'pin', item: pins[i] });
          }
        }
        if (ball) {
          drawables.push({ z: ball.z, kind: 'ball', item: ball });
        }
        drawables.sort((a, b) => b.z - a.z);

        for (let i = 0; i < drawables.length; i++) {
          if (drawables[i].kind === 'pin') drawPin(drawables[i].item);
          else drawBall();
        }

        drawParticles();
        drawSweepBar();

        ctx.restore();
      }

      // --- Main Loop ---
      let lastTime = performance.now();
      let acc = 0;

      function loop(now) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        acc += dt;
        while (acc >= STEP) {
          stepPhysics(STEP);
          acc -= STEP;
        }
        render();
        requestAnimationFrame(loop);
      }

      initGame();
      requestAnimationFrame(loop);
    })();
  </script>
</body>
</html>
`;
