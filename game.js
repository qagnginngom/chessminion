// Đông Tây Đối Quyết: Cờ Vua vs Cờ Tướng (9x10)
const APP_VERSION = '17.0.0';
// Dán link raw tới file version.json của bạn (ví dụ trên GitHub/Gist) để bản tải offline tự kiểm tra khi có mạng:
const UPDATE_MANIFEST_URL = 'https://raw.githubusercontent.com/qagnginngom/chessminion/refs/heads/main/version.json';
// Dán link Discord Webhook / Formspree / Google Apps Script của bạn vào đây để nhận báo cáo mặc định:
const DEFAULT_WEBHOOK_URL = '';

let ROWS = 10;
let COLS = 9;
let gameVariant = 'hybrid'; // 'hybrid' | 'chess' | 'xiangqi'
const SIDE_CHESS = 'chess';     // Phe Dưới: Trắng (Cờ Lai & Cờ Vua) / Đỏ (Cờ Tướng)
const SIDE_XIANGQI = 'xiangqi'; // Phe Trên: Đỏ (Cờ Lai) / Đen (Cờ Vua & Cờ Tướng)

const BLACK_CHESS_SYM = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
const BLACK_XQ_SYM = { k: '將', a: '士', e: '象', h: '馬', r: '車', c: '砲', p: '卒' };

function getPieceSymbol(p) {
  if (!p) return '';
  if (gameVariant === 'chess' && p.side === SIDE_XIANGQI) return BLACK_CHESS_SYM[p.type] || PIECE_META[p.type].symbol;
  if (gameVariant === 'xiangqi' && p.side === SIDE_XIANGQI) return BLACK_XQ_SYM[p.type] || PIECE_META[p.type].symbol;
  return PIECE_META[p.type].symbol;
}

function getPieceCssClass(p) {
  if (gameVariant === 'chess') return p.side === SIDE_CHESS ? 'chess' : 'chess-black';
  if (gameVariant === 'xiangqi') return p.side === SIDE_CHESS ? 'xiangqi' : 'xiangqi-black';
  return p.side;
}

function sideDisplayName(side) {
  if (gameVariant === 'chess') return side === SIDE_CHESS ? 'Quân Trắng (♔)' : 'Quân Đen (♚)';
  if (gameVariant === 'xiangqi') return side === SIDE_CHESS ? 'Quân Đỏ (帥)' : 'Quân Đen (將)';
  return side === SIDE_CHESS ? 'Phe Cờ Vua (Trắng)' : 'Phe Cờ Tướng (Đỏ)';
}

function sideShortName(side) {
  if (gameVariant === 'chess') return side === SIDE_CHESS ? 'Trắng (♔)' : 'Đen (♚)';
  if (gameVariant === 'xiangqi') return side === SIDE_CHESS ? 'Đỏ (帥)' : 'Đen (將)';
  return side === SIDE_CHESS ? 'Cờ Vua (Trắng)' : 'Cờ Tướng (Đỏ)';
}

const PIECE_META = {
  // Chess pieces (Hybrid balanced values -> tổng đầu trận = 36.0)
  K: { name: 'Vua', symbol: '♔', value: 1000, side: SIDE_CHESS },
  Q: { name: 'Hậu (chéo ≤2, thẳng 1)', symbol: '♕', value: 4.5, side: SIDE_CHESS },
  R: { name: 'Xe Vua', symbol: '♖', value: 5.5, side: SIDE_CHESS },
  B: { name: 'Tượng Vua (≤2 ô)', symbol: '♗', value: 2.5, side: SIDE_CHESS },
  N: { name: 'Mã Vua', symbol: '♘', value: 4.0, side: SIDE_CHESS },
  G: { name: 'Cận Vệ', symbol: '✠', value: 3.0, side: SIDE_CHESS },
  P: { name: 'Tốt Vua', symbol: '♙', value: 1.4, side: SIDE_CHESS },

  // Xiangqi pieces (Hybrid balanced values -> tổng đầu trận = 36.0)
  k: { name: 'Tướng', symbol: '帥', value: 1000, side: SIDE_XIANGQI },
  a: { name: 'Sĩ', symbol: '仕', value: 1.0, side: SIDE_XIANGQI },
  e: { name: 'Tượng Đỏ (≤2 ô)', symbol: '相', value: 2.0, side: SIDE_XIANGQI },
  h: { name: 'Mã Đỏ', symbol: '馬', value: 3.0, side: SIDE_XIANGQI },
  r: { name: 'Xe Đỏ', symbol: '車', value: 5.0, side: SIDE_XIANGQI },
  c: { name: 'Pháo', symbol: '炮', value: 4.5, side: SIDE_XIANGQI },
  p: { name: 'Tốt Đỏ', symbol: '兵', value: 1.0, side: SIDE_XIANGQI },
};

let board = [];
let turn = SIDE_CHESS;
let selected = null;
let validMoves = [];
let history = [];
let captured = { chess: [], xiangqi: [] };
let lastMove = null;
let gameOver = false;
let gameResult = null; // null | 'chess' | 'xiangqi' | 'draw'
let halfMoveClock = 0;
let positionCounts = new Map();
let gameMode = 'pvp'; // 'pvp' | 'ai' | 'aivai' | 'online'
let pendingPromo = null;

// Online (PeerJS) state
const PEER_PREFIX = 'dtdq-hybrid-';
let peer = null;
let conn = null;
let mySide = null;
let isHost = false;
let onlineConnected = false;
let myPref = null;
let oppPref = null;
let sidesAgreed = false;
let onlineMap = 'hero'; // 'hero' | 'classic' | 'deathmatch' | 'bluff'
let royalRevealed = { chess: false, xiangqi: false };

// Deathmatch (Bản đồ Tử Chiến Online) & FX state
let soundEnabled = true;
let audioCtx = null;
let fxTimer = null;
let oppHoverCell = null;
let oppIsSelecting = false;
let mindReadCooldown = 0;
let mindRevealedCell = null;
let mindRevealTimer = null;

// DOM elements
const boardEl = document.getElementById('board');
const boardLabelTopEl = document.querySelector('.board-label-top');
const boardLabelBottomEl = document.querySelector('.board-label-bottom');
const turnTextEl = document.getElementById('turn-text');
const turnIndicatorEl = document.getElementById('turn-indicator');
const statusBannerEl = document.getElementById('status-banner');
const moveHistoryEl = document.getElementById('move-history');
const capturedXiangqiEl = document.getElementById('captured-xiangqi');
const capturedChessEl = document.getElementById('captured-chess');
const scoreXiangqiEl = document.getElementById('score-xiangqi');
const scoreChessEl = document.getElementById('score-chess');
const barXiangqiEl = document.getElementById('bar-xiangqi');
const barChessEl = document.getElementById('bar-chess');
const btnUndo = document.getElementById('btn-undo');
const btnReset = document.getElementById('btn-reset');
const btnVarHybrid = document.getElementById('btn-var-hybrid');
const btnVarChess = document.getElementById('btn-var-chess');
const btnVarXiangqi = document.getElementById('btn-var-xiangqi');
const btnPvP = document.getElementById('btn-mode-pvp');
const btnAI = document.getElementById('btn-mode-ai');
const btnAivai = document.getElementById('btn-mode-aivai');
const btnOnline = document.getElementById('btn-mode-online');
const onlineBarEl = document.getElementById('online-bar');
const btnCreateRoom = document.getElementById('btn-create-room');
const roomInfoEl = document.getElementById('room-info');
const roomCodeDisplayEl = document.getElementById('room-code-display');
const btnCopyRoom = document.getElementById('btn-copy-room');
const inputRoomCode = document.getElementById('input-room-code');
const btnJoinRoom = document.getElementById('btn-join-room');
const onlineStatusEl = document.getElementById('online-status');
const negotiationBarEl = document.getElementById('negotiation-bar');
const negSummaryEl = document.getElementById('neg-summary');
const btnPickChess = document.getElementById('btn-pick-chess');
const btnPickXiangqi = document.getElementById('btn-pick-xiangqi');
const btnPickRandom = document.getElementById('btn-pick-random');
const btnRenegotiate = document.getElementById('btn-renegotiate');
const btnRules = document.getElementById('btn-rules');
const btnFullscreen = document.getElementById('btn-fullscreen');
const btnExitFullscreen = document.getElementById('btn-exit-fullscreen');
const fsMiniBarEl = document.getElementById('fs-mini-bar');
const fsTurnTextEl = document.getElementById('fs-turn-text');
const btnFsSound = document.getElementById('btn-fs-sound');
const btnFsExit = document.getElementById('btn-fs-exit');
const btnSound = document.getElementById('btn-sound');
const btnMapClassic = document.getElementById('btn-map-classic');
const btnMapDeathmatch = document.getElementById('btn-map-deathmatch');
const btnMapBluff = document.getElementById('btn-map-bluff');
const deathmatchBarEl = document.getElementById('deathmatch-bar');
const stormStatusEl = document.getElementById('storm-status');
const oppMindHintEl = document.getElementById('opp-mind-hint');
const btnMindRead = document.getElementById('btn-mind-read');
const boardFrameEl = document.getElementById('board-frame');
const vfxCanvasEl = document.getElementById('vfx-canvas');
const fxOverlayEl = document.getElementById('fx-overlay');
const fxTitleEl = document.getElementById('fx-title');
const fxSubEl = document.getElementById('fx-sub');
const btnCloseRules = document.getElementById('btn-close-rules');
const rulesModal = document.getElementById('rules-modal');
const promoModal = document.getElementById('promo-modal');
const promoOptionsEl = document.getElementById('promo-options');

function createInitialBoard() {
  const b = Array.from({ length: ROWS }, () => Array(COLS).fill(null));

  if (gameVariant === 'chess') {
    const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
    back.forEach((type, col) => {
      b[0][col] = { type, side: SIDE_XIANGQI }; // Đen (trên)
      b[7][col] = { type, side: SIDE_CHESS };   // Trắng (dưới)
    });
    for (let col = 0; col < 8; col++) {
      b[1][col] = { type: 'P', side: SIDE_XIANGQI };
      b[6][col] = { type: 'P', side: SIDE_CHESS };
    }
    return b;
  }

  if (gameVariant === 'xiangqi') {
    const xBack = ['r', 'h', 'e', 'a', 'k', 'a', 'e', 'h', 'r'];
    xBack.forEach((type, col) => {
      b[0][col] = { type, side: SIDE_XIANGQI }; // Đen (trên)
      b[9][col] = { type, side: SIDE_CHESS };   // Đỏ (dưới)
    });
    b[2][1] = { type: 'c', side: SIDE_XIANGQI };
    b[2][7] = { type: 'c', side: SIDE_XIANGQI };
    b[7][1] = { type: 'c', side: SIDE_CHESS };
    b[7][7] = { type: 'c', side: SIDE_CHESS };
    [0, 2, 4, 6, 8].forEach((col) => {
      b[3][col] = { type: 'p', side: SIDE_XIANGQI };
      b[6][col] = { type: 'p', side: SIDE_CHESS };
    });
    return b;
  }

  // Cờ Lai 9x10 (Hybrid)
  const xBack = ['r', 'h', 'e', 'a', 'k', 'a', 'e', 'h', 'r'];
  xBack.forEach((type, col) => {
    b[0][col] = { type, side: SIDE_XIANGQI };
  });
  b[2][1] = { type: 'c', side: SIDE_XIANGQI };
  b[2][7] = { type: 'c', side: SIDE_XIANGQI };
  [0, 2, 4, 6, 8].forEach((col) => {
    b[3][col] = { type: 'p', side: SIDE_XIANGQI };
  });

  const cBack = ['R', 'N', null, 'B', 'K', 'Q', null, 'N', 'R'];
  cBack.forEach((type, col) => {
    if (type) b[9][col] = { type, side: SIDE_CHESS };
  });
  b[8][4] = { type: 'G', side: SIDE_CHESS };
  [0, 2, 3, 5, 6, 8].forEach((col) => {
    b[8][col] = { type: 'P', side: SIDE_CHESS };
  });

  return b;
}

function boardKey(b, side) {
  let s = side === SIDE_CHESS ? '0:' : '1:';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = b[r][c];
      s += p ? (p.side === SIDE_CHESS ? p.type : p.type + '_') : '.';
    }
  }
  return s;
}

function shuffleArr(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

function createBluffBoard() {
  const b = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  const allSlots = [
    [0,0,'r'],[0,1,'h'],[0,2,'e'],[0,3,'a'],[0,4,'k'],[0,5,'a'],[0,6,'e'],[0,7,'h'],[0,8,'r'],
    [2,1,'c'],[2,7,'c'],[3,0,'p'],[3,2,'p'],[3,4,'p'],[3,6,'p'],[3,8,'p'],
    [9,0,'R'],[9,1,'N'],[9,3,'B'],[9,4,'K'],[9,5,'Q'],[9,7,'N'],[9,8,'R'],
    [8,0,'P'],[8,2,'P'],[8,3,'P'],[8,4,'G'],[8,5,'P'],[8,6,'P'],[8,8,'P'],
  ];
  const allPieces = shuffleArr([
    ...['r','h','e','a','k','a','e','h','r','c','c','p','p','p','p','p'].map((type) => ({ type, side: SIDE_XIANGQI })),
    ...['R','N','B','K','Q','N','R','G','P','P','P','P','P','P'].map((type) => ({ type, side: SIDE_CHESS })),
  ]);
  allSlots.forEach(([r, c, slotType], idx) => {
    const piece = allPieces[idx];
    b[r][c] = { type: piece.type, side: piece.side, slotType, revealed: false };
  });
  return b;
}

function initGame(customBoard = null) {
  board = customBoard || (isBluffActive() ? createBluffBoard() : createInitialBoard());
  turn = gameVariant === 'hybrid' ? SIDE_XIANGQI : SIDE_CHESS;
  royalRevealed = { chess: false, xiangqi: false };
  selected = null;
  validMoves = [];
  history = [];
  captured = { chess: [], xiangqi: [] };
  lastMove = null;
  gameOver = false;
  gameResult = null;
  halfMoveClock = 0;
  positionCounts = new Map([[boardKey(board, turn), 1]]);
  pendingPromo = null;
  oppHoverCell = null;
  oppIsSelecting = false;
  mindReadCooldown = 0;
  mindRevealedCell = null;
  if (mindRevealTimer) { clearTimeout(mindRevealTimer); mindRevealTimer = null; }
  promoModal.classList.add('hidden');
  aiRequestId++;
  aiThinking = false;
  if (window.HeroArena) {
    const activeMySide = gameMode === 'online' ? mySide : (gameMode === 'ai' ? (aiSide === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS) : SIDE_CHESS);
    window.HeroArena.resetMatchState(board, ROWS, COLS, activeMySide);
  }
  render();
  if (gameMode === 'ai') scheduleAI(500);
  else if (gameMode === 'aivai' && aivaiRunning) scheduleAI(aivaiDelay());
}

// --- Âm thanh Web Audio & Hiệu ứng Tuyệt Kỹ Tu Tiên ---
function playSfx(kind) {
  if (!soundEnabled) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;

    const tone = (freq, dur, type = 'sine', vol = 0.14, delay = 0, endFreq = null) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + delay + dur);
      gain.gain.setValueAtTime(vol, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur);
    };

    if (kind === 'move') tone(260, 0.06, 'triangle', 0.12, 0, 140);
    else if (kind === 'capture') tone(190, 0.11, 'sawtooth', 0.14, 0, 75);
    else if (kind === 'heavy') {
      tone(140, 0.22, 'sawtooth', 0.18, 0, 55);
      tone(440, 0.18, 'triangle', 0.12, 0.04, 220);
    } else if (kind === 'check') {
      tone(740, 0.14, 'sine', 0.14, 0);
      tone(980, 0.2, 'sine', 0.14, 0.09);
    } else if (kind === 'storm') {
      tone(110, 0.35, 'sawtooth', 0.2, 0, 42);
      tone(82, 0.42, 'square', 0.12, 0.06, 35);
    } else if (kind === 'mind') {
      tone(660, 0.16, 'sine', 0.12, 0, 1100);
      tone(880, 0.22, 'triangle', 0.1, 0.08, 1320);
    } else if (kind === 'win') {
      tone(523, 0.16, 'triangle', 0.15, 0);
      tone(659, 0.16, 'triangle', 0.15, 0.14);
      tone(784, 0.32, 'triangle', 0.18, 0.28);
    }
  } catch (e) { /* ignore audio errors */ }
}

// Âm thanh Meme khi ăn các quân tướng của 2 bên (chạy mọi chế độ & mọi bản đồ)
function playMemeSound(capturedType) {
  if (!soundEnabled) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;

    const oscPlay = (freq, dur, type, vol, delay = 0, endFreq = null) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + delay + dur);
      gain.gain.setValueAtTime(vol, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur);
    };

    const bigPieces = ['Q', 'R', 'r', 'c', 'K', 'k'];
    if (bigPieces.includes(capturedType)) {
      const pick = Math.floor(Math.random() * 2);
      if (pick === 0) {
        // Vine Boom trầm rền
        oscPlay(115, 0.48, 'sine', 0.35, 0, 28);
        oscPlay(72, 0.52, 'triangle', 0.25, 0, 24);
      } else {
        // Sad Trombone (Womp womp wooooomp)
        oscPlay(311, 0.16, 'sawtooth', 0.13, 0, 293);
        oscPlay(293, 0.16, 'sawtooth', 0.13, 0.18, 277);
        oscPlay(277, 0.16, 'sawtooth', 0.13, 0.36, 261);
        oscPlay(261, 0.42, 'sawtooth', 0.15, 0.54, 233);
      }
    } else {
      const pick = Math.floor(Math.random() * 2);
      if (pick === 0) {
        // BONK!
        oscPlay(540, 0.11, 'triangle', 0.24, 0, 150);
        oscPlay(220, 0.09, 'sine', 0.2, 0.02, 95);
      } else {
        // OOF!
        oscPlay(390, 0.14, 'square', 0.12, 0, 165);
        oscPlay(260, 0.12, 'triangle', 0.16, 0.03, 120);
      }
    }
  } catch (e) { /* ignore audio errors */ }
}
window.playMemeSound = playMemeSound;

function triggerFX(title, sub = '', shake = false) {
  if ((!isDeathmatchActive() && !isBluffActive()) || !fxOverlayEl) return;
  fxTitleEl.textContent = title;
  fxSubEl.textContent = sub;
  fxOverlayEl.classList.remove('hidden');
  // Restart CSS animation
  fxOverlayEl.style.animation = 'none';
  void fxOverlayEl.offsetWidth;
  fxOverlayEl.style.animation = '';
  if (shake && boardFrameEl) {
    boardFrameEl.classList.remove('shake');
    void boardFrameEl.offsetWidth;
    boardFrameEl.classList.add('shake');
  }
  if (fxTimer) clearTimeout(fxTimer);
  fxTimer = setTimeout(() => {
    fxOverlayEl.classList.add('hidden');
    if (boardFrameEl) boardFrameEl.classList.remove('shake');
  }, 1250);
}

// --- Bản đồ Tử Chiến (Chỉ hoạt động ở Solo Online) ---
// 5 vòng Bo theo đúng thứ tự: Đỏ -> Xanh dương -> Hồng -> Xanh lục -> Đen
const STORM_STAGES = [
  { id: 1, icon: '🔴', label: 'Bo 1 (Đỏ)', desc: 'giữa cột A & I', warnAt: 8, lockAt: 10, color: '#ef4444', match: (r, c) => (c === 0 || c === 8) && r >= 3 && r <= 6 },
  { id: 2, icon: '🔵', label: 'Bo 2 (Xanh dương)', desc: 'toàn bộ cột A & I', warnAt: 16, lockAt: 18, color: '#3b82f6', match: (r, c) => c === 0 || c === 8 },
  { id: 3, icon: '🩷', label: 'Bo 3 (Hồng)', desc: '2 đầu cột B & H', warnAt: 24, lockAt: 26, color: '#ec4899', match: (r, c) => (c === 1 || c === 7) && (r <= 2 || r >= 7) },
  { id: 4, icon: '🟢', label: 'Bo 4 (Xanh lục)', desc: 'toàn bộ cột B & H', warnAt: 32, lockAt: 34, color: '#22c55e', match: (r, c) => c === 1 || c === 7 },
  { id: 5, icon: '⚫', label: 'Bo 5 (Đen)', desc: 'hàng đáy 1 & 10', warnAt: 40, lockAt: 42, color: '#a855f7', match: (r, c) => r === 0 || r === 9 },
];

const CHECK_MEMES = [
  '👀 Chạy đi đâu bạn ei!',
  '💀 Alo 115 tới hốt Vua!',
  '😏 Né đi gà ơi!',
  '🔥 Chiếu phát rụng nụ!',
  '🗿 Hết cứu rồi bro!',
  '⚡ Tới công chuyện!',
  '😂 Khoanh tay chịu trói!',
  '🫡 Kiếp này bỏ đi bro!',
];

let isFullscreen = false;

function isDeathmatchActive() {
  return gameVariant === 'hybrid' && (gameMode === 'online' || gameMode === 'ai') && onlineMap === 'deathmatch';
}

function isBluffActive() {
  return gameVariant === 'hybrid' && (gameMode === 'online' || gameMode === 'ai') && onlineMap === 'bluff';
}

function controllerOf(p, r) {
  if (!p) return null;
  if (!isBluffActive() || p.revealed) return p.side;
  return r <= 4 ? SIDE_XIANGQI : SIDE_CHESS;
}

function getCellStormLockStage(r, c, plies = history.length) {
  if (!isDeathmatchActive()) return 0;
  for (let i = 0; i < STORM_STAGES.length; i++) {
    const st = STORM_STAGES[i];
    if (plies >= st.lockAt && st.match(r, c)) return st.id;
  }
  return 0;
}

function getCellStormWarnStage(r, c, plies = history.length) {
  if (!isDeathmatchActive()) return 0;
  if (getCellStormLockStage(r, c, plies) > 0) return 0;
  for (let i = 0; i < STORM_STAGES.length; i++) {
    const st = STORM_STAGES[i];
    if (plies >= st.warnAt && plies < st.lockAt && st.match(r, c)) return st.id;
  }
  return 0;
}

function isCellStormLocked(r, c, plies = history.length) {
  return getCellStormLockStage(r, c, plies) > 0;
}

// --- Donghua Tiên Nghịch Canvas VFX Engine ---
let vfxItems = [];
let vfxRaf = null;

let manualBoardFlip = false;

function isBoardFlipped() {
  const autoFlip = (gameMode === 'online' && mySide === SIDE_XIANGQI) || (gameMode === 'ai' && aiSide === SIDE_CHESS);
  return manualBoardFlip ? !autoFlip : autoFlip;
}
window.__isBoardFlipped = isBoardFlipped;

function cellCenterPx(r, c, w, h) {
  const flipped = isBoardFlipped();
  const vr = flipped ? ROWS - 1 - r : r;
  const vc = flipped ? COLS - 1 - c : c;
  return { x: ((vc + 0.5) / COLS) * w, y: ((vr + 0.5) / ROWS) * h };
}

function startVfxLoop() {
  if (vfxRaf || !vfxCanvasEl) return;
  const ctx = vfxCanvasEl.getContext('2d');
  const tick = (now) => {
    const rect = vfxCanvasEl.getBoundingClientRect();
    if (vfxCanvasEl.width !== Math.round(rect.width) || vfxCanvasEl.height !== Math.round(rect.height)) {
      vfxCanvasEl.width = Math.max(1, Math.round(rect.width));
      vfxCanvasEl.height = Math.max(1, Math.round(rect.height));
    }
    const w = vfxCanvasEl.width;
    const h = vfxCanvasEl.height;
    ctx.clearRect(0, 0, w, h);

    vfxItems = vfxItems.filter((it) => now - it.start < it.dur);
    for (const it of vfxItems) {
      const t = Math.min(1, (now - it.start) / it.dur);
      const alpha = 1 - t;

      if (it.kind === 'slash') {
        // Kiếm khí xé ngang từ quân đánh tới quân bị ăn
        const p1 = cellCenterPx(it.fromR, it.fromC, w, h);
        const p2 = cellCenterPx(it.toR, it.toC, w, h);
        const curX = p1.x + (p2.x - p1.x) * Math.min(1, t * 2.4);
        const curY = p1.y + (p2.y - p1.y) * Math.min(1, t * 2.4);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = it.color;
        ctx.shadowColor = it.color;
        ctx.shadowBlur = 18;
        ctx.lineWidth = (it.heavy ? 7 : 4) * (1 - t * 0.6);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(curX, curY);
        ctx.stroke();
        // Lõi sáng trắng bên trong kiếm khí
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = (it.heavy ? 2.5 : 1.5) * alpha;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(curX, curY);
        ctx.stroke();
        ctx.restore();
      } else if (it.kind === 'array') {
        // Trận pháp Tu Tiên xoay + sóng xung kích tại ô bị ăn
        const pt = cellCenterPx(it.r, it.c, w, h);
        const maxRad = (w / COLS) * (it.heavy ? 1.55 : 0.95);
        const rad = maxRad * (0.35 + t * 0.75);
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(t * Math.PI * 1.4);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = it.color;
        ctx.shadowColor = it.color;
        ctx.shadowBlur = 14;
        ctx.lineWidth = it.heavy ? 2.8 : 2;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.stroke();
        // Ngôi sao 6 cánh / ấn ký bát quái
        if (it.heavy) {
          for (let tri = 0; tri < 2; tri++) {
            ctx.beginPath();
            for (let k = 0; k < 3; k++) {
              const a = (k * 2 * Math.PI) / 3 + (tri * Math.PI) / 3;
              const px = Math.cos(a) * rad * 0.85;
              const py = Math.sin(a) * rad * 0.85;
              if (k === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
          }
        }
        ctx.restore();
      } else if (it.kind === 'sparks') {
        const pt = cellCenterPx(it.r, it.c, w, h);
        ctx.save();
        for (const sp of it.list) {
          const dist = sp.speed * t * (w / 9);
          const x = pt.x + Math.cos(sp.ang) * dist;
          const y = pt.y + Math.sin(sp.ang) * dist;
          ctx.globalAlpha = Math.max(0, 1 - t * 1.15);
          ctx.fillStyle = sp.color;
          ctx.shadowColor = sp.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(x, y, sp.size * (1 - t * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (it.kind === 'bolt') {
        // Tia sét Thiên Kiếp đánh từ trên xuống ô bo
        const pt = cellCenterPx(it.r, it.c, w, h);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = it.color;
        ctx.shadowColor = it.color;
        ctx.shadowBlur = 16;
        ctx.lineWidth = 3 * alpha + 1;
        ctx.beginPath();
        ctx.moveTo(pt.x + it.seed * 12, 0);
        const segs = 6;
        for (let s = 1; s <= segs; s++) {
          const ratio = s / segs;
          const jitter = s === segs ? 0 : Math.sin(s * 9 + it.seed * 20) * 14;
          ctx.lineTo(pt.x + jitter, pt.y * ratio);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    if (vfxItems.length > 0) {
      vfxRaf = requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, w, h);
      vfxRaf = null;
    }
  };
  vfxRaf = requestAnimationFrame(tick);
}

function spawnCaptureVFX(fromR, fromC, toR, toC, attackerSide, heavy) {
  if (!isDeathmatchActive()) return;
  const now = performance.now();
  const mainColor = attackerSide === SIDE_XIANGQI ? '#ff4d4f' : '#38bdf8';
  const subColor = heavy ? '#facc15' : '#e879f9';
  const count = heavy ? 42 : 20;
  const sparks = [];
  for (let i = 0; i < count; i++) {
    sparks.push({
      ang: Math.random() * Math.PI * 2,
      speed: (heavy ? 0.5 : 0.3) + Math.random() * (heavy ? 1.45 : 0.85),
      size: (heavy ? 2.5 : 1.8) + Math.random() * 2.5,
      color: i % 2 === 0 ? mainColor : subColor,
    });
  }
  vfxItems.push({ kind: 'slash', fromR, fromC, toR, toC, color: mainColor, heavy, start: now, dur: heavy ? 680 : 420 });
  vfxItems.push({ kind: 'array', r: toR, c: toC, color: subColor, heavy, start: now, dur: heavy ? 880 : 520 });
  vfxItems.push({ kind: 'sparks', r: toR, c: toC, list: sparks, start: now, dur: heavy ? 780 : 480 });
  startVfxLoop();
}

function spawnLightningVFX(cells, color) {
  if (!isDeathmatchActive()) return;
  const now = performance.now();
  cells.slice(0, 14).forEach((pos, idx) => {
    vfxItems.push({ kind: 'bolt', r: pos.r, c: pos.c, color, seed: idx + Math.random(), start: now + idx * 25, dur: 650 });
  });
  startVfxLoop();
}

function applyStormCollapse() {
  if (!isDeathmatchActive()) return false;
  const plies = history.length;
  const stage = STORM_STAGES.find((st) => st.lockAt === plies);
  if (!stage) return false;

  const struck = [];
  const struckCells = [];
  let kingDead = false;
  let genDead = false;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (stage.match(r, c)) {
        struckCells.push({ r, c });
        if (board[r][c]) {
          const p = board[r][c];
          struck.push(PIECE_META[p.type].symbol);
          if (p.type === 'K') kingDead = true;
          if (p.type === 'k') genDead = true;
          captured[p.side].push(p.type);
          board[r][c] = null;
        }
      }
    }
  }

  playSfx('storm');
  spawnLightningVFX(struckCells, stage.color);
  const sub = struck.length ? `${stage.icon} ${stage.label} (${stage.desc}) — Sét đánh tan: ${struck.join(' ')}` : `${stage.icon} ${stage.label} đã đóng băng ${stage.desc}!`;
  triggerFX('⚡ THIÊN KIẾP GIÁNG LÂM!', sub, true);

  if (kingDead || genDead) {
    gameOver = true;
    gameResult = kingDead && genDead ? 'draw' : kingDead ? SIDE_XIANGQI : SIDE_CHESS;
    recordScore(gameResult);
    playSfx('win');
    return true;
  }
  return false;
}

function updateDeathmatchHUD() {
  const show = isDeathmatchActive() && onlineConnected;
  deathmatchBarEl.classList.toggle('hidden', !show);
  if (btnExitFullscreen) btnExitFullscreen.classList.toggle('hidden', !isFullscreen);
  if (!show) return;

  const plies = history.length;
  const nextStage = STORM_STAGES.find((st) => plies < st.lockAt);
  if (nextStage) {
    const left = nextStage.lockAt - plies;
    if (plies >= nextStage.warnAt) {
      stormStatusEl.textContent = `🚨 SẮP GIẬT ${nextStage.icon} ${nextStage.label}: còn ${left} nước! Rời khỏi ${nextStage.desc}!`;
    } else {
      stormStatusEl.textContent = `${nextStage.icon} ${nextStage.label}: còn ${left} nước (khóa ${nextStage.desc})`;
    }
  } else {
    stormStatusEl.textContent = '⚫ BO CUỐI ĐÃ KHÉP — TỬ CHIẾN TRUNG TÂM!';
  }

  oppMindHintEl.textContent = oppIsSelecting
    ? '👁️ Đối thủ đang chạm vào 1 quân...'
    : oppHoverCell
      ? '👁️ Đối thủ vừa quan sát bàn cờ'
      : '👁️ Chờ đối thủ chạm quân...';

  if (!sidesAgreed || gameOver) {
    btnMindRead.disabled = true;
    btnMindRead.textContent = '👁️ Đọc Tâm Thuật';
  } else if (mindReadCooldown > 0) {
    btnMindRead.disabled = true;
    btnMindRead.textContent = `👁️ Hồi chiêu (${mindReadCooldown} lượt)`;
  } else {
    btnMindRead.disabled = !oppHoverCell;
    btnMindRead.textContent = oppHoverCell ? '👁️ Đọc Tâm Thuật (Sẵn sàng)' : '👁️ Đọc Tâm Thuật (Chờ địch)';
  }
}

let onlineMapDrawerOpen = false;

function updateMapCardsUI() {
  const isHybrid = gameVariant === 'hybrid';
  const mapCompact = document.getElementById('online-map-compact');
  const mapBadge = document.getElementById('online-map-badge');
  const btnToggleMaps = document.getElementById('btn-toggle-online-maps');
  const mapWrap = document.querySelector('.map-selector-wrap');

  if (mapCompact) mapCompact.classList.toggle('hidden', !isHybrid);
  if (mapBadge) {
    const labelMap = {
      classic: '🗺️ Map: Cổ Điển',
      hero: '⚡ Map: Chiến Thần',
      deathmatch: '🔥 Map: Tử Chiến',
      bluff: '🎭 Map: Cờ Bịp',
    };
    mapBadge.textContent = labelMap[onlineMap] || labelMap.classic;
    mapBadge.classList.toggle('is-deathmatch', onlineMap === 'deathmatch');
    mapBadge.classList.toggle('is-bluff', onlineMap === 'bluff');
  }

  const lockForGuest = onlineConnected && !isHost;
  if (lockForGuest) onlineMapDrawerOpen = false;
  if (btnToggleMaps) {
    btnToggleMaps.disabled = lockForGuest;
    btnToggleMaps.textContent = onlineMapDrawerOpen ? '✕ Đóng chọn map' : '⇄ Chọn map khác';
  }
  if (mapWrap) mapWrap.classList.toggle('hidden', !isHybrid || !onlineMapDrawerOpen);

  const btnMapHero = document.getElementById('btn-map-hero');
  btnMapClassic.classList.toggle('active', onlineMap === 'classic');
  if (btnMapHero) btnMapHero.classList.toggle('active', onlineMap === 'hero');
  btnMapDeathmatch.classList.toggle('active', onlineMap === 'deathmatch');
  btnMapDeathmatch.classList.toggle('deathmatch', onlineMap === 'deathmatch');
  if (btnMapBluff) {
    btnMapBluff.classList.toggle('active', onlineMap === 'bluff');
    btnMapBluff.classList.toggle('bluff', onlineMap === 'bluff');
  }
  btnMapClassic.disabled = lockForGuest;
  if (btnMapHero) btnMapHero.disabled = lockForGuest;
  btnMapDeathmatch.disabled = lockForGuest;
  if (btnMapBluff) btnMapBluff.disabled = lockForGuest;
}

document.getElementById('btn-toggle-online-maps')?.addEventListener('click', () => {
  if (onlineConnected && !isHost) return;
  onlineMapDrawerOpen = !onlineMapDrawerOpen;
  updateMapCardsUI();
});

function updateVariantLabels() {
  btnVarHybrid.classList.toggle('active', gameVariant === 'hybrid');
  btnVarChess.classList.toggle('active', gameVariant === 'chess');
  btnVarXiangqi.classList.toggle('active', gameVariant === 'xiangqi');

  const lockVarForGuest = gameMode === 'online' && onlineConnected && !isHost;
  btnVarHybrid.disabled = lockVarForGuest;
  btnVarChess.disabled = lockVarForGuest;
  btnVarXiangqi.disabled = lockVarForGuest;

  // Cập nhật nhãn chọn phe trong Đấu Máy & Thỏa thuận Online
  if (selAiSide && selAiSide.options.length >= 2) {
    if (gameVariant === 'chess') {
      selAiSide.options[0].textContent = '♔ Quân Trắng (đi trước)';
      selAiSide.options[1].textContent = '♚ Quân Đen';
    } else if (gameVariant === 'xiangqi') {
      selAiSide.options[0].textContent = '帥 Quân Đỏ (đi trước)';
      selAiSide.options[1].textContent = '將 Quân Đen';
    } else {
      selAiSide.options[0].textContent = '♔ Cờ Vua (Trắng)';
      selAiSide.options[1].textContent = '帥 Cờ Tướng (Đỏ — đi trước)';
    }
  }
  btnPickChess.textContent = `Chọn ${sideShortName(SIDE_CHESS)}`;
  btnPickXiangqi.textContent = `Chọn ${sideShortName(SIDE_XIANGQI)}`;
}

function setVariant(v, fromRemote = false) {
  if (!fromRemote && gameMode === 'online' && onlineConnected && !isHost) return;
  gameVariant = v === 'chess' || v === 'xiangqi' ? v : 'hybrid';
  ROWS = gameVariant === 'chess' ? 8 : 10;
  COLS = gameVariant === 'chess' ? 8 : 9;
  if (gameVariant !== 'hybrid' && onlineMap !== 'hero') onlineMap = 'classic';
  if (!fromRemote && gameMode === 'online' && isHost && conn && conn.open) {
    conn.send({ type: 'variant_config', variant: gameVariant, map: onlineMap });
  }
  updateVariantLabels();
  updateMapCardsUI();
  updateDeathmatchHUD();
  initGame();
}

function findCheckingPieces(b, checkedSide) {
  const royal = findRoyal(b, checkedSide);
  if (!royal) return [];
  const enemySide = checkedSide === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS;
  const attackers = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = b[r][c];
      if (p && controllerOf(p, r) === enemySide) {
        const attacks = getPseudoMoves(b, r, c);
        if (attacks.some((m) => m.r === royal.r && m.c === royal.c)) {
          attackers.push({ r, c });
        }
      }
    }
  }
  return attackers;
}

function toggleFullscreen(forceState = null) {
  isFullscreen = forceState !== null ? forceState : !isFullscreen;
  document.body.classList.toggle('fullscreen-mode', isFullscreen);
  if (fsMiniBarEl) fsMiniBarEl.classList.toggle('hidden', !isFullscreen);
  if (btnFullscreen) btnFullscreen.textContent = isFullscreen ? '✕ Thoát Full' : '⛶ Full';
  updateDeathmatchHUD();
  try {
    if (isFullscreen && !document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (!isFullscreen && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  } catch (e) { /* fallback CSS fullscreen works seamlessly */ }
}

function inBounds(r, c) {
  return r >= 0 && r < ROWS && c >= 0 && c < COLS;
}

function inPalace(r, c) {
  if (gameVariant === 'chess') return false;
  if (r >= 0 && r <= 2 && c >= 3 && c <= 5) return true;
  if (gameVariant === 'xiangqi' && r >= 7 && r <= 9 && c >= 3 && c <= 5) return true;
  return false;
}

function inPalaceForSide(r, c, side) {
  if (side === SIDE_XIANGQI) return r >= 0 && r <= 2 && c >= 3 && c <= 5;
  return gameVariant === 'xiangqi' && r >= 7 && r <= 9 && c >= 3 && c <= 5;
}

function inAdvisorZone(r, c, side) {
  if (side === SIDE_XIANGQI && gameVariant === 'hybrid') {
    return r >= 0 && r <= 2 && c >= 2 && c <= 6;
  }
  return inPalaceForSide(r, c, side);
}

function inGuardZone(r, c) {
  return r >= 8 && r <= 9 && c >= 3 && c <= 5;
}

// Generate pseudo-legal moves (without self-check filtering)
function getPseudoMoves(b, r, c) {
  const piece = b[r][c];
  if (!piece) return [];
  const moves = [];
  const side = controllerOf(piece, r);
  // Trong Cờ Bịp (như Cờ Úp): mọi quân chưa lộ diện đi theo vị trí ô ban đầu (slotType)
  const type = (isBluffActive() && !piece.revealed && piece.slotType) ? piece.slotType : piece.type;

  const canCaptureTarget = (target, tr) => {
    if (!target) return false;
    if (controllerOf(target, tr) !== side) return true;
    // Cho phép dùng quân mình ăn vào Vua/Tướng chưa lộ diện của phe mình để giải cứu về vùng 3x3
    return isBluffActive() && (target.type === 'K' || target.type === 'k') && target.side === side && !target.revealed;
  };

  const addIfValid = (nr, nc, canCapture = true, mustCapture = false) => {
    if (!inBounds(nr, nc) || isCellStormLocked(nr, nc)) return false;
    const target = b[nr][nc];
    if (!target) {
      if (!mustCapture) moves.push({ r: nr, c: nc });
      return true;
    }
    if (canCapture && canCaptureTarget(target, nr)) {
      moves.push({ r: nr, c: nc });
    }
    return false;
  };

  const slide = (dirs, maxSteps = 10) => {
    for (const [dr, dc] of dirs) {
      for (let step = 1; step <= maxSteps; step++) {
        const nr = r + dr * step;
        const nc = c + dc * step;
        if (!inBounds(nr, nc) || isCellStormLocked(nr, nc)) break;
        const target = b[nr][nc];
        if (!target) {
          moves.push({ r: nr, c: nc });
        } else {
          if (canCaptureTarget(target, nr)) moves.push({ r: nr, c: nc });
          break;
        }
      }
    }
  };

  const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const all8 = [...ortho, ...diag];

  switch (type) {
    // --- CHESS ---
    case 'K':
    case 'G':
      for (const [dr, dc] of all8) addIfValid(r + dr, c + dc);
      break;
    case 'Q':
      if (gameVariant === 'chess') {
        slide(all8, 10);
      } else {
        slide(diag, 2);
        slide(ortho, 1);
      }
      break;
    case 'R':
    case 'r':
      slide(ortho, 10);
      break;
    case 'B':
      slide(diag, gameVariant === 'chess' ? 10 : 2);
      break;
    case 'N': {
      const jumps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
      for (const [dr, dc] of jumps) addIfValid(r + dr, c + dc);
      break;
    }
    case 'P': {
      const dir = side === SIDE_CHESS ? -1 : 1;
      const canDouble = gameVariant === 'chess' && r === (side === SIDE_CHESS ? 6 : 1);
      if (inBounds(r + dir, c) && !isCellStormLocked(r + dir, c) && !b[r + dir][c]) {
        moves.push({ r: r + dir, c });
        if (canDouble && !isCellStormLocked(r + dir * 2, c) && !b[r + dir * 2][c]) {
          moves.push({ r: r + dir * 2, c });
        }
      }
      for (const dc of [-1, 1]) {
        addIfValid(r + dir, c + dc, true, true);
      }
      break;
    }

    // --- XIANGQI ---
    case 'k': {
      const kDirs = gameVariant === 'hybrid' ? all8 : ortho;
      const freeBluffK = isBluffActive() && !royalRevealed[side];
      for (const [dr, dc] of kDirs) {
        if (freeBluffK || inPalaceForSide(r + dr, c + dc, side)) addIfValid(r + dr, c + dc);
      }
      break;
    }
    case 'a':
      for (const [dr, dc] of diag) {
        if (isBluffActive() || inAdvisorZone(r + dr, c + dc, side)) addIfValid(r + dr, c + dc);
      }
      if (isDeathmatchActive()) {
        for (const [dr, dc] of [[0, -1], [0, 1]]) {
          if (inAdvisorZone(r + dr, c + dc, side)) addIfValid(r + dr, c + dc);
        }
      }
      break;
    case 'e':
      if (gameVariant === 'hybrid') {
        slide(diag, 2);
      } else {
        for (const [dr, dc] of diag) {
          const mr = r + dr;
          const mc = c + dc;
          const nr = r + dr * 2;
          const nc = c + dc * 2;
          if (side === SIDE_XIANGQI ? nr > 4 : nr < 5) continue;
          if (inBounds(nr, nc) && !b[mr][mc]) {
            addIfValid(nr, nc);
          }
        }
      }
      break;
    case 'h': {
      const horseSteps = [
        [-2, -1, -1, 0], [-2, 1, -1, 0],
        [2, -1, 1, 0], [2, 1, 1, 0],
        [-1, -2, 0, -1], [1, -2, 0, -1],
        [-1, 2, 0, 1], [1, 2, 0, 1],
      ];
      for (const [dr, dc, lr, lc] of horseSteps) {
        if (inBounds(r + lr, c + lc) && !b[r + lr][c + lc]) {
          addIfValid(r + dr, c + dc);
        }
      }
      break;
    }
    case 'c': {
      // Cannon: slides like rook without capturing, jumps over 1 screen piece (either side) to capture
      for (const [dr, dc] of ortho) {
        let jumped = false;
        for (let step = 1; step < 10; step++) {
          const nr = r + dr * step;
          const nc = c + dc * step;
          if (!inBounds(nr, nc) || isCellStormLocked(nr, nc)) break;
          const target = b[nr][nc];
          if (!jumped) {
            if (!target) {
              moves.push({ r: nr, c: nc });
            } else {
              jumped = true;
            }
          } else {
            if (target) {
              if (canCaptureTarget(target, nr)) moves.push({ r: nr, c: nc });
              break;
            }
          }
        }
      }
      break;
    }
    case 'p': {
      const dir = side === SIDE_XIANGQI ? 1 : -1;
      const crossed = side === SIDE_XIANGQI ? r >= 5 : r <= 4;
      addIfValid(r + dir, c);
      if (crossed) {
        addIfValid(r, c - 1);
        addIfValid(r, c + 1);
      }
      break;
    }
  }

  return moves;
}

function findRoyal(b, side) {
  const targetType = gameVariant === 'chess' ? 'K' : gameVariant === 'xiangqi' ? 'k' : (side === SIDE_CHESS ? 'K' : 'k');
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (b[r][c] && b[r][c].side === side && b[r][c].type === targetType) return { r, c };
    }
  }
  return null;
}

function royalsFacing(b) {
  if (gameVariant === 'chess') return false;
  const king = findRoyal(b, SIDE_CHESS);
  const gen = findRoyal(b, SIDE_XIANGQI);
  if (!king || !gen || king.c !== gen.c) return false;
  const minR = Math.min(king.r, gen.r);
  const maxR = Math.max(king.r, gen.r);
  for (let r = minR + 1; r < maxR; r++) {
    if (b[r][king.c]) return false;
  }
  return true;
}

function isInCheck(b, side) {
  const royal = findRoyal(b, side);
  if (!royal) return true;
  if (royalsFacing(b)) return true;

  const enemySide = side === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = b[r][c];
      if (p && controllerOf(p, r) === enemySide) {
        const attacks = getPseudoMoves(b, r, c);
        if (attacks.some((m) => m.r === royal.r && m.c === royal.c)) {
          return true;
        }
      }
    }
  }
  return false;
}

function cloneBoard(b) {
  return b.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function getLegalMoves(b, r, c) {
  const piece = b[r][c];
  if (!piece) return [];
  let pseudo = getPseudoMoves(b, r, c);
  if (window.HeroArena && b === board) {
    pseudo = window.HeroArena.augmentLegalMoves(b, r, c, pseudo, ROWS, COLS);
  }
  const ctrlSide = controllerOf(piece, r);
  if (isBluffActive() && !royalRevealed[ctrlSide]) {
    return pseudo;
  }
  return pseudo.filter((m) => {
    const next = cloneBoard(b);
    next[m.r][m.c] = next[r][c];
    next[r][c] = null;
    return !isInCheck(next, ctrlSide);
  });
}

function getAllLegalMovesForSide(b, side) {
  const all = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (b[r][c] && controllerOf(b[r][c], r) === side) {
        const moves = getLegalMoves(b, r, c);
        for (const m of moves) {
          all.push({ fromR: r, fromC: c, toR: m.r, toC: m.c });
        }
      }
    }
  }
  return all;
}

function colToLetter(c) {
  return String.fromCharCode(65 + c); // A..I
}

function formatCoord(r, c) {
  return `${colToLetter(c)}${ROWS - r}`;
}

function findBluffRescueSquare(side) {
  const rows = side === SIDE_CHESS ? [9, 8, 7] : [0, 1, 2];
  const cols = [4, 3, 5];
  for (const r of rows) {
    for (const c of cols) {
      if (!board[r][c]) return { r, c, occupied: false };
    }
  }
  return { r: rows[0], c: 4, occupied: true };
}

function executeMove(fromR, fromC, toR, toC, promoChoice = null, fromRemote = false) {
  const moving = board[fromR][fromC];
  const target = board[toR][toC];
  const moverCtrl = controllerOf(moving, fromR);

  // Hero Arena: Holy Shield blocks incoming capture!
  if (window.HeroArena && target && window.HeroArena.tryBlockCaptureWithShield(fromR, fromC, toR, toC, board)) {
    playSfx('heavy');
    finishTurn(false);
    return;
  }
  const isBluffSelfRescue =
    isBluffActive() &&
    target &&
    (target.type === 'K' || target.type === 'k') &&
    target.side === moverCtrl &&
    !target.revealed;

  // Save snapshot for Undo (trong Cờ Bịp giấu ký hiệu mọi quân chưa lộ, chỉ hiện Vua/Tướng đã lộ)
  const hideMoveNotation = isBluffActive() && !moving.revealed;
  const moveSym = hideMoveNotation ? '🎭' : PIECE_META[moving.type].symbol;
  const hideTargetNotation = isBluffActive() && target && !target.revealed && !isBluffSelfRescue;
  const targetSym = target ? (hideTargetNotation ? '🎭' : PIECE_META[target.type].symbol) : '';
  history.push({
    board: cloneBoard(board),
    turn,
    captured: {
      chess: [...captured.chess],
      xiangqi: [...captured.xiangqi],
    },
    lastMove,
    heroSnap: window.HeroArena?.state.enabled ? window.HeroArena.createSnapshot() : null,
    notation: `${moveSym} ${formatCoord(fromR, fromC)} → ${formatCoord(toR, toC)}${target ? ' ×' + targetSym : ''}`,
    side: moverCtrl,
  });

  // Hero Arena: Piece HP Combat (if attack is non-lethal, target loses HP & darkens; attacker stays put!)
  if (window.HeroArena && target && !isBluffSelfRescue && window.HeroArena.resolveAttackWithHp(board, fromR, fromC, toR, toC)) {
    spawnCaptureVFX(fromR, fromC, toR, toC, moving.side, false);
    playSfx('capture');
    finishTurn(false);
    return;
  }

  if (isBluffSelfRescue) {
    // Giải cứu Vua/Tướng chưa lộ diện về vùng 3x3 (ưu tiên từ dưới lên, từ trung tâm sang 2 bên)
    royalRevealed[target.side] = true;
    halfMoveClock = 0;

    const flippedMover = { ...moving };
    if (!flippedMover.revealed) flippedMover.revealed = true;

    board[toR][toC] = flippedMover;
    board[fromR][fromC] = null;

    const dest = findBluffRescueSquare(target.side);
    if (dest.occupied) {
      const occ = board[dest.r][dest.c];
      board[fromR][fromC] = { ...occ };
    }
    board[dest.r][dest.c] = { type: target.type, side: target.side, revealed: true };
    lastMove = { fromR, fromC, toR, toC };

    playMemeSound(target.type);
    const royalName = target.side === SIDE_CHESS ? 'Vua Trắng (♔)' : 'Tướng Đỏ (帥)';
    triggerFX('🎭 GIẢI CỨU THÀNH CÔNG!', `${royalName} đã lộ diện và trở về vùng 3×3!`, true);
  } else {
    if (target) {
      captured[target.side].push(target.type);
      halfMoveClock = 0;
    } else if (moving.type === 'P' || moving.type === 'p') {
      halfMoveClock = 0;
    } else {
      halfMoveClock++;
    }

    // Lật quân ngay sau nước đi đầu tiên trong Cờ Bịp (kể cả nếu là Vua/Tướng tự đi)
    const flippedPiece = { ...moving };
    if (isBluffActive() && !flippedPiece.revealed) {
      flippedPiece.revealed = true;
      if (flippedPiece.type === 'K' || flippedPiece.type === 'k') {
        royalRevealed[flippedPiece.side] = true;
      }
    }
    board[toR][toC] = flippedPiece;
    board[fromR][fromC] = null;
    lastMove = { fromR, fromC, toR, toC };
  }

  // Check Pawn promotion
  const needsChessPromo = moving.type === 'P' && (
    gameVariant === 'chess'
      ? (moving.side === SIDE_CHESS ? toR === 0 : toR === ROWS - 1)
      : toR === 0
  );
  const needsXiangqiPromo = gameVariant === 'hybrid' && moving.type === 'p' && toR === ROWS - 1;

  if ((needsChessPromo || needsXiangqiPromo) && !promoChoice) {
    if ((gameMode === 'ai' && moving.side === aiSide) || gameMode === 'aivai') {
      board[toR][toC].type = gameVariant === 'chess' ? 'Q' : (moving.side === SIDE_CHESS ? 'R' : 'c');
    } else {
      pendingPromo = { fromR, fromC, r: toR, c: toC, side: moving.side };
      showPromoModal(moving.side);
      render();
      return;
    }
  } else if (promoChoice) {
    board[toR][toC].type = promoChoice;
  }

  if (gameMode === 'online' && !fromRemote && conn && conn.open) {
    conn.send({ type: 'move', fromR, fromC, toR, toC, promoChoice });
  }

  // Giảm hồi chiêu Đọc Tâm Thuật sau mỗi lượt đi của chính mình
  if (isDeathmatchActive() && moving.side === mySide && mindReadCooldown > 0) {
    mindReadCooldown--;
  }
  if (moving.side !== mySide) {
    oppIsSelecting = false;
  }

  // Âm thanh Meme & Tuyệt Kỹ Tiên Nghịch khi ăn quân
  const heavyTypes = ['Q', 'R', 'r', 'c', 'B', 'N', 'h', 'e'];
  if (target && !isBluffSelfRescue) {
    const isMajor = target.type !== 'P' && target.type !== 'p';
    const isHeavy = heavyTypes.includes(target.type);
    spawnCaptureVFX(fromR, fromC, toR, toC, moving.side, isHeavy);
    if (isMajor) {
      playMemeSound(target.type);
    } else {
      playSfx('capture');
    }
    if (isHeavy && !isBluffActive()) {
      const xSkills = ['⚡ CỰC CẢNH THẦN THỨC!', '🔥 CẤM PHIÊN TẾ THIÊN!', '⚔️ ĐẠP THIÊN NHẤT KIẾM!', '☄️ SÁT LỤC TIÊN QUYẾT!'];
      const cSkills = ['👑 THÁNH QUANG TRẢM PHÁ!', '⚡ LÔI ĐÌNH VẠN QUÂN!', '🔥 PHÁ THIÊN NHẤT KÍCH!', '⚔️ HỦY DIỆT CHI KIẾM!'];
      const pool = moving.side === SIDE_XIANGQI ? xSkills : cSkills;
      const title = pool[(history.length + toR + toC) % pool.length];
      triggerFX(title, `${PIECE_META[moving.type].symbol} ${PIECE_META[moving.type].name} tiêu diệt ${PIECE_META[target.type].symbol} ${PIECE_META[target.type].name}!`, true);
    }
  } else {
    playSfx('move');
  }

  // Hero Arena: Portal Teleport, Hidden Traps, Rage Gain & Extra Turns!
  let heroExtraTurn = false;
  if (window.HeroArena && window.HeroArena.state.enabled) {
    const res = window.HeroArena.onAfterMove(board, ROWS, COLS, moverCtrl, fromR, fromC, toR, toC, target && !isBluffSelfRescue ? target : null);
    if (res) {
      heroExtraTurn = Boolean(res.extraTurn);
      if (res.finalR !== toR || res.finalC !== toC) {
        lastMove = { fromR, fromC, toR: res.finalR, toC: res.finalC };
      }
    }
  }

  finishTurn(heroExtraTurn);
}

function finishTurn(keepSameTurn = false) {
  selected = null;
  validMoves = [];
  if (!keepSameTurn) {
    turn = turn === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS;
  }

  // Kiểm tra Lôi Kiếp thu hẹp vòng Bo (chỉ trong Bản đồ Tử Chiến)
  const stormEndedGame = applyStormCollapse();
  if (stormEndedGame) {
    render();
    return;
  }

  const key = boardKey(board, turn);
  const count = (positionCounts.get(key) || 0) + 1;
  positionCounts.set(key, count);

  const oppMoves = getAllLegalMovesForSide(board, turn);
  const royalAlive = findRoyal(board, turn) !== null;
  const enemyRoyalAlive = findRoyal(board, turn === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS) !== null;
  if (!royalAlive || !enemyRoyalAlive || (oppMoves.length === 0 && (!isBluffActive() || royalRevealed[turn]))) {
    gameOver = true;
    gameResult = !enemyRoyalAlive ? turn : (turn === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS);
    recordScore(gameResult);
    playSfx('win');
    triggerFX('👑 ĐẠP THIÊN NHẤT KÍCH!', `CHIẾU BÍ — ${gameResult === SIDE_XIANGQI ? 'Phe Cờ Tướng' : 'Phe Cờ Vua'} toàn thắng!`, true);
  } else if (count >= 3 || halfMoveClock >= 120) {
    gameOver = true;
    gameResult = 'draw';
    recordScore('draw');
  } else if (isInCheck(board, turn) && (!isBluffActive() || royalRevealed[turn])) {
    playSfx('check');
    triggerFX('⚔️ KIẾM KHÍ BỨC NHÂN!', `${turn === SIDE_CHESS ? 'Vua Trắng' : 'Tướng Đỏ'} đang bị CHIẾU!`, false);
  }

  if (!gameOver && count === 2) {
    window.HeroArena?.showToastBanner(
      '⚠️ CẢNH BÁO LẶP THẾ (2/3)!',
      'Thế cờ này vừa lặp lại 2 lần — nếu đi giống thêm 1 lần nữa ván đấu sẽ tự động HÒA CỜ!'
    );
  }

  render();

  if (gameOver) {
    const entry = recordMatchReportEntry();
    const shouldAnalyze = geminiEnabled && !!geminiKey && (gameMode === 'ai' || gameMode === 'aivai');
    const reqId = aiRequestId;
    (async () => {
      if (shouldAnalyze) {
        const aiText = await analyzeMatchWithGemini();
        if (aiText && entry) {
          entry.geminiNote = aiText;
          saveMatchReports();
        }
      }
      if (reqId === aiRequestId && gameMode === 'aivai' && aivaiRunning && chkAivaiAuto.checked) {
        setTimeout(() => {
          if (reqId === aiRequestId && gameMode === 'aivai' && aivaiRunning) initGame();
        }, 1400);
      }
    })();
    return;
  }

  if (gameMode === 'ai' && turn === aiSide) {
    scheduleAI(250);
  } else if (gameMode === 'aivai' && aivaiRunning) {
    scheduleAI(aivaiDelay());
  } else if (gameMode === 'online' && onlineConnected && sidesAgreed && !gameOver) {
    startOrResetOnlineAfkTimer();
    if (onlineBotActive && turn !== mySide) {
      window.__triggerOnlineBotMove?.(320);
    }
  }
}

function showPromoModal(side) {
  promoOptionsEl.innerHTML = '';
  const options = gameVariant === 'chess'
    ? ['Q', 'R', 'N', 'B']
    : (side === SIDE_CHESS ? ['R', 'N', 'B'] : ['c', 'h']);
  for (const type of options) {
    const btn = document.createElement('button');
    btn.className = 'promo-btn';
    const sym = getPieceSymbol({ type, side });
    btn.innerHTML = `<span class="promo-icon">${sym}</span><span>${PIECE_META[type].name}</span>`;
    btn.addEventListener('click', () => {
      const { fromR, fromC, r, c } = pendingPromo;
      board[r][c].type = type;
      pendingPromo = null;
      promoModal.classList.add('hidden');
      if (gameMode === 'online' && conn && conn.open) {
        conn.send({ type: 'move', fromR, fromC, toR: r, toC: c, promoChoice: type });
      }
      finishTurn();
    });
    promoOptionsEl.appendChild(btn);
  }
  promoModal.classList.remove('hidden');
}

// ===================== AI: 21 Cảnh Giới (Bước 1 → Bước 4) + Gemini cố vấn =====================
const DEFAULT_GEMINI_KEY = 'AQ.Ab8RN6IYZ5emrfp46uDbLJ6YwY_DbGun5LBVNfDQuPZKRj6xUw';

const AI_LEVELS = [
  // Bước 1: Tân thủ → Nghiệp dư → Phong trào
  { step: 'Bước 1', name: 'Ngưng Khí', ref: 'Tân thủ mới tập chơi, hay bỏ quân', depth: 1, time: 120, noise: 260, blunder: 0.35, margin: 600 },
  { step: 'Bước 1', name: 'Trúc Cơ', ref: 'Mới quen luật, hay sót nước ăn', depth: 1, time: 160, noise: 200, blunder: 0.24, margin: 500 },
  { step: 'Bước 1', name: 'Kết Đan', ref: 'Bắt đầu biết ăn quân có lợi', depth: 2, time: 200, noise: 160, blunder: 0.16, margin: 420 },
  { step: 'Bước 1', name: 'Nguyên Anh', ref: 'Nhìn được đòn 1–2 nước', depth: 2, time: 260, noise: 120, blunder: 0.1, margin: 350 },
  { step: 'Bước 1', name: 'Hoá Thần', ref: 'Nghiệp dư, biết phòng thủ cơ bản', depth: 3, time: 340, noise: 85, blunder: 0.06, margin: 260 },
  { step: 'Bước 1', name: 'Anh Biến', ref: 'Bắt đầu phối hợp Pháo/Xe/Tượng', depth: 3, time: 450, noise: 60, blunder: 0.03, margin: 200 },
  { step: 'Bước 1', name: 'Vấn Đỉnh', ref: 'Trình câu lạc bộ, ít sai lầm ngớ ngẩn', depth: 4, time: 600, noise: 40, blunder: 0.01, margin: 150 },
  { step: 'Bước 1', name: 'Âm Hư', ref: 'Tính sâu 4 nước, tấn công sắc bén', depth: 4, time: 800, noise: 25, blunder: 0, margin: 100 },
  { step: 'Bước 1', name: 'Dương Thực', ref: 'Đỉnh cao Bước 1, gần như không hở sườn', depth: 5, time: 1000, noise: 15, blunder: 0, margin: 70 },

  // Bước 2: Bán chuyên → Cao thủ
  { step: 'Bước 2', name: 'Khuy Niết', ref: 'Bán chuyên, tính 5–6 nước cực chắc', depth: 5, time: 1300, noise: 8, blunder: 0, margin: 50 },
  { step: 'Bước 2', name: 'Tịnh Niết', ref: 'Cao thủ phòng trào, ép trận liên tục', depth: 6, time: 1700, noise: 4, blunder: 0, margin: 40 },
  { step: 'Bước 2', name: 'Toái Niết', ref: 'Chuẩn Kiện tướng, tính sâu 6–7 nước', depth: 6, time: 2200, noise: 0, blunder: 0, margin: 35 },
  { step: 'Bước 2', name: 'Thiên Nhân Suy Kiếp', ref: 'Đỉnh cao Bước 2, đòn chiến thuật hiểm hóc', depth: 7, time: 2800, noise: 0, blunder: 0, margin: 30 },

  // Bước 3: Đại kiện tướng → Kỳ vương
  { step: 'Bước 3', name: 'Không Niết', ref: 'Đại kiện tướng, tính sâu 7–8 nước', depth: 8, time: 3400, noise: 0, blunder: 0, margin: 28 },
  { step: 'Bước 3', name: 'Không Linh', ref: 'Nhìn thấu bẫy đổi quân từ xa', depth: 9, time: 4000, noise: 0, blunder: 0, margin: 26 },
  { step: 'Bước 3', name: 'Không Huyền', ref: 'Kiểm soát trung tâm và tàn cuộc cực mạnh', depth: 10, time: 4600, noise: 0, blunder: 0, margin: 24 },
  { step: 'Bước 3', name: 'Huyền Kiếp', ref: 'Áp lực toàn bàn, ít kẽ hở', depth: 12, time: 5400, noise: 0, blunder: 0, margin: 22 },
  { step: 'Bước 3', name: 'Không Kiếp', ref: 'Tư duy sâu ~10+ nước, phản công sắc lẹm', depth: 14, time: 6200, noise: 0, blunder: 0, margin: 20 },
  { step: 'Bước 3', name: 'Ngưng tụ Đại Thiên Tôn chi dương', ref: 'Cận đỉnh cao, nghĩ 7.2 giây/nước', depth: 16, time: 7200, noise: 0, blunder: 0, margin: 18 },
  { step: 'Bước 3', name: 'Đạp Thiên Cửu Kiều', ref: 'Siêu cao thủ, nghĩ 8.5 giây/nước', depth: 20, time: 8500, noise: 0, blunder: 0, margin: 16 },

  // Bước 4: Tối thượng
  { step: 'Bước 4', name: 'Đạp Thiên Cảnh', ref: 'Cảnh giới tối thượng — tối đa sức mạnh engine + Gemini', depth: 30, time: 10000, noise: 0, blunder: 0, margin: 15 },
];
const GEMINI_MIN_LEVEL = 13; // Từ Bước 3 (Không Niết) trở lên

const TYPE_CODE = { K: 1, Q: 2, R: 3, B: 4, N: 5, G: 6, P: 7, k: 9, a: 10, e: 11, h: 12, r: 13, c: 14, p: 15 };
const CODE_TYPE = {};
for (const [t, code] of Object.entries(TYPE_CODE)) CODE_TYPE[code] = t;

let aiSide = SIDE_XIANGQI;
let aiLevelIdx = 6; // Vấn Đỉnh mặc định
let aiRedLevelIdx = 12; // Thiên Nhân Suy Kiếp
let aiWhiteLevelIdx = 12;
let aivaiRunning = false;
let aiThinking = false;
let aiRequestId = 0;
let geminiEnabled = false;
let geminiKey = '';
let geminiModel = 'gemini-2.5-flash';
let geminiTokens = 0;
const geminiCache = new Map();
let scoreboard = { xiangqi: 0, chess: 0, draw: 0 };

const aiBarEl = document.getElementById('ai-bar');
const aiSingleRowEl = document.getElementById('ai-single-row');
const aiVsAiRowEl = document.getElementById('ai-vs-ai-row');
const selAiLevel = document.getElementById('sel-ai-level');
const selAiSide = document.getElementById('sel-ai-side');
const selAiRed = document.getElementById('sel-ai-red');
const selAiWhite = document.getElementById('sel-ai-white');
const selAiSpeed = document.getElementById('sel-ai-speed');
const btnAivaiToggle = document.getElementById('btn-aivai-toggle');
const chkAivaiAuto = document.getElementById('chk-aivai-auto');
const aiLevelDescEl = document.getElementById('ai-level-desc');
const chkGemini = document.getElementById('chk-gemini');
const inputGeminiKey = document.getElementById('input-gemini-key');
const inputGeminiModel = document.getElementById('input-gemini-model');
const btnSaveGemini = document.getElementById('btn-save-gemini');
const btnClearGemini = document.getElementById('btn-clear-gemini');
const geminiStatusEl = document.getElementById('gemini-status');
const aiCommentCardEl = document.getElementById('ai-comment-card');
const aiCommentEl = document.getElementById('ai-comment');
const winsXiangqiEl = document.getElementById('wins-xiangqi');
const winsDrawEl = document.getElementById('wins-draw');
const winsChessEl = document.getElementById('wins-chess');
const btnResetScore = document.getElementById('btn-reset-score');

function lsGet(key, fallback) {
  try { const v = localStorage.getItem(key); return v === null ? fallback : v; } catch (e) { return fallback; }
}
function lsSet(key, value) {
  try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
}
function lsRemove(key) {
  try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
}

function populateLevelSelect(selectEl) {
  selectEl.innerHTML = '';
  const groups = new Map();
  AI_LEVELS.forEach((lv, i) => {
    let g = groups.get(lv.step);
    if (!g) {
      g = document.createElement('optgroup');
      g.label = lv.step;
      groups.set(lv.step, g);
      selectEl.appendChild(g);
    }
    const opt = document.createElement('option');
    opt.value = String(i);
    opt.textContent = `${i + 1}. ${lv.name}`;
    g.appendChild(opt);
  });
}

function renderScoreboard() {
  winsXiangqiEl.textContent = String(scoreboard.xiangqi);
  winsDrawEl.textContent = String(scoreboard.draw);
  winsChessEl.textContent = String(scoreboard.chess);
}

function recordScore(winner) {
  if (winner === SIDE_XIANGQI) scoreboard.xiangqi++;
  else if (winner === SIDE_CHESS) scoreboard.chess++;
  else scoreboard.draw++;
  lsSet('dtdq_scoreboard', JSON.stringify(scoreboard));
  renderScoreboard();

  // v9.0.0: Cập nhật chỉ số GATO (Elo) & Hồ Sơ Chiến Thần
  if (window.GatoProfile && (gameMode === 'ai' || gameMode === 'online')) {
    const myActualSide = gameMode === 'online'
      ? mySide
      : (aiSide === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS);
    if (myActualSide) {
      const outcome = winner === 'draw' ? 'draw' : (winner === myActualSide ? 'win' : 'loss');
      const oppGato = gameMode === 'online' ? (remoteOppGato || 1000) : (700 + aiLevelIdx * 55);
      const heroId = window.HeroArena?.state.enabled ? window.HeroArena.state.myHeroId : null;
      const oppId = gameMode === 'online' ? remoteOppPeerId : null;
      window.GatoProfile.recordMatchOutcome(outcome, oppGato, heroId, oppId);
    }
  }
}

function loadAISettings() {
  aiLevelIdx = Math.min(AI_LEVELS.length - 1, Math.max(0, parseInt(lsGet('dtdq_ai_level', '6'), 10) || 0));
  aiRedLevelIdx = Math.min(AI_LEVELS.length - 1, Math.max(0, parseInt(lsGet('dtdq_ai_red', '12'), 10) || 0));
  aiWhiteLevelIdx = Math.min(AI_LEVELS.length - 1, Math.max(0, parseInt(lsGet('dtdq_ai_white', '12'), 10) || 0));
  aiSide = lsGet('dtdq_ai_side', SIDE_XIANGQI) === SIDE_CHESS ? SIDE_CHESS : SIDE_XIANGQI;
  const savedKey = lsGet('dtdq_gemini_key', null);
  geminiKey = savedKey === null ? DEFAULT_GEMINI_KEY : savedKey;
  const ALLOWED_MODELS = ['gemini-flash-lite-latest', 'gemini-2.5-flash-lite', 'gemini-3.5-flash-lite'];
  const savedModel = lsGet('dtdq_gemini_model', 'gemini-flash-lite-latest');
  geminiModel = ALLOWED_MODELS.includes(savedModel) ? savedModel : 'gemini-flash-lite-latest';
  lsSet('dtdq_gemini_model', geminiModel);
  geminiEnabled = lsGet('dtdq_gemini_on', '0') === '1';
  geminiTokens = parseInt(lsGet('dtdq_gemini_tokens', '0'), 10) || 0;

  try {
    const sb = JSON.parse(lsGet('dtdq_scoreboard', 'null'));
    if (sb && typeof sb.xiangqi === 'number') scoreboard = sb;
  } catch (e) { /* ignore */ }
  renderScoreboard();

  populateLevelSelect(selAiLevel);
  populateLevelSelect(selAiRed);
  populateLevelSelect(selAiWhite);

  selAiLevel.value = String(aiLevelIdx);
  selAiRed.value = String(aiRedLevelIdx);
  selAiWhite.value = String(aiWhiteLevelIdx);
  selAiSide.value = aiSide === SIDE_CHESS ? 'xiangqi' : 'chess';
  inputGeminiKey.value = geminiKey;
  inputGeminiModel.value = geminiModel;
  chkGemini.checked = geminiEnabled;
  updateAILevelDesc();
  updateGeminiStatus();
}

function updateAILevelDesc() {
  const lv = AI_LEVELS[aiLevelIdx];
  const geminiNote = aiLevelIdx >= GEMINI_MIN_LEVEL ? ' • Hỗ trợ Gemini cố vấn' : '';
  aiLevelDescEl.textContent = `[${lv.step}] ${lv.ref}${geminiNote}`;
}

function updateGeminiStatus(extra = '', state = '') {
  let base;
  if (!geminiEnabled) base = 'Gemini: tắt';
  else if (!geminiKey) base = 'Gemini: chưa có key';
  else base = 'Gemini: bật (phân tích cuối trận)';
  geminiStatusEl.textContent = `${base}${extra ? ' • ' + extra : ''} • Tokens đã dùng: ${geminiTokens}`;
  geminiStatusEl.className = `online-status ${state}`.trim();
}

function aivaiDelay() {
  return parseInt(selAiSpeed.value, 10) || 450;
}

function setAIComment(text) {
  aiCommentEl.textContent = text;
}

const CHESS_KIND = { K: 1, Q: 2, R: 3, B: 4, N: 5, G: 6, P: 7 };
const XQ_KIND = { k: 1, a: 2, e: 3, h: 4, r: 5, c: 6, p: 7 };
const CHESS_KIND_TYPE = { 1: 'K', 2: 'Q', 3: 'R', 4: 'B', 5: 'N', 6: 'G', 7: 'P' };
const XQ_KIND_TYPE = { 1: 'k', 2: 'a', 3: 'e', 4: 'h', 5: 'r', 6: 'c', 7: 'p' };

function pieceToCode(p) {
  if (!p) return 0;
  const off = p.side === SIDE_CHESS ? 0 : 8;
  if (gameVariant === 'chess') return (CHESS_KIND[p.type] || 0) + off;
  if (gameVariant === 'xiangqi') return (XQ_KIND[p.type] || 0) + off;
  return TYPE_CODE[p.type] || 0;
}

function decodePromoCode(code) {
  if (!code) return null;
  const kind = code > 8 ? code - 8 : code;
  if (gameVariant === 'chess') return CHESS_KIND_TYPE[kind] || null;
  if (gameVariant === 'xiangqi') return XQ_KIND_TYPE[kind] || null;
  return CODE_TYPE[code] || null;
}

function boardToCodes(b) {
  const codes = new Array(ROWS * COLS).fill(0);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = b[r][c];
      if (p) codes[r * COLS + c] = pieceToCode(p);
    }
  }
  return codes;
}

// Bàn cờ dạng chữ gọn (10 dòng × 9 ký tự) — ít token nhất có thể
function boardToText(b) {
  const lines = [];
  for (let r = 0; r < ROWS; r++) {
    let s = '';
    for (let c = 0; c < COLS; c++) s += b[r][c] ? b[r][c].type : '.';
    lines.push(`${ROWS - r} ${s}`);
  }
  lines.push('  ABCDEFGHI');
  return lines.join('\n');
}

// --- Chạy engine trong Web Worker (không đơ giao diện); lỗi thì chạy trực tiếp ---
let engineWorker = null;
let engineWorkerBroken = false;
let engineLocal = null;
let engineMsgId = 0;

function runEngineLocal(params) {
  return new Promise((resolve) => {
    setTimeout(() => {
      engineLocal = engineLocal || DTDQ_ENGINE_SOURCE();
      resolve(engineLocal.search(params));
    }, 30);
  });
}

function runEngine(params) {
  if (engineWorkerBroken || typeof Worker === 'undefined') return runEngineLocal(params);
  try {
    if (!engineWorker) {
      const src = `(${DTDQ_ENGINE_SOURCE.toString()})();`;
      engineWorker = new Worker(URL.createObjectURL(new Blob([src], { type: 'application/javascript' })));
    }
  } catch (e) {
    engineWorkerBroken = true;
    return runEngineLocal(params);
  }
  const w = engineWorker;
  return new Promise((resolve) => {
    const id = ++engineMsgId;
    const cleanup = () => {
      w.removeEventListener('message', onMsg);
      w.removeEventListener('error', onErr);
    };
    const onMsg = (e) => {
      if (!e.data || e.data.id !== id) return;
      cleanup();
      resolve(e.data.result);
    };
    const onErr = () => {
      cleanup();
      engineWorkerBroken = true;
      engineWorker = null;
      runEngineLocal(params).then(resolve);
    };
    w.addEventListener('message', onMsg);
    w.addEventListener('error', onErr);
    w.postMessage({ id, params });
  });
}

function gauss() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function pickMoveForLevel(moves, level) {
  const scored = moves.filter((m) => m.s !== null);
  const pool = scored.length ? scored : moves;
  if (level.blunder && Math.random() < level.blunder) {
    return moves[Math.floor(Math.random() * moves.length)];
  }
  if (level.noise) {
    let best = pool[0], bestVal = -Infinity;
    for (const m of pool) {
      const v = m.s + gauss() * level.noise;
      if (v > bestVal) { bestVal = v; best = m; }
    }
    return best;
  }
  return pool[0];
}

function fmtScore(s) {
  if (s === null || s === undefined) return '?';
  if (Math.abs(s) > 99000) {
    const plies = 100000 - Math.abs(s);
    const n = Math.ceil(plies / 2);
    return s > 0 ? `máy chiếu bí sau ${n} nước` : `máy sắp bị chiếu bí (${n} nước)`;
  }
  const v = s / 100;
  return `${v >= 0 ? '+' : ''}${v.toFixed(1)}`;
}

function moveLabel(m) {
  const p = board[m.fromR][m.fromC];
  const sym = p ? PIECE_META[p.type].symbol : '?';
  const promo = m.promo ? `=${PIECE_META[CODE_TYPE[m.promo]].symbol}` : '';
  return `${sym} ${formatCoord(m.fromR, m.fromC)}→${formatCoord(m.toR, m.toC)}${promo}`;
}

const GEMINI_BALANCE_SYSTEM =
  'Bạn là chuyên gia cân bằng game Cờ Lai 9x10 (Cờ Tướng Đỏ 16 quân đi trước vs Cờ Vua Trắng 13 quân — 5 Tốt, bỏ 1 Tịnh cánh phải; Hậu & Tịnh tối đa 2 ô; Tượng Đỏ qua sông; Pháo dùng ngòi 2 phe). ' +
  'Dựa vào kết quả ván vừa xong, hãy trả lời cực ngắn (tối đa 3 dòng tiếng Việt, không markdown): ' +
  '1) Nguyên nhân chính thắng/thua; 2) Đề xuất 1 chỉnh sửa Buff/Nerf cụ thể để 2 bên cân 50-50.';

async function analyzeMatchWithGemini() {
  if (!geminiEnabled || !geminiKey) return;
  const { cScore, xScore } = calcMaterial();
  const winnerLabel = gameResult === 'draw' ? 'Hòa' : sideShortName(gameResult);
  const tailMoves = history.slice(-6).map((h) => h.notation).join(', ');
  const prompt =
    `Thể loại:${gameVariant}|Thắng:${winnerLabel}|Tổng nước:${history.length}|` +
    `Quân còn Đỏ/Đen:${xScore.toFixed(1)} vs Trắng/Đỏ:${cScore.toFixed(1)}|` +
    `Tỉ số:${scoreboard.xiangqi}-${scoreboard.draw}-${scoreboard.chess}|6 nước cuối:${tailMoves}`;

  const body = {
    systemInstruction: { parts: [{ text: GEMINI_BALANCE_SYSTEM }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 160,
      thinkingConfig: { thinkingBudget: 0 },
    },
  };

  const MODELS_FALLBACK = ['gemini-flash-lite-latest', 'gemini-2.5-flash-lite', 'gemini-3.5-flash-lite'];
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 9000);
  const call = (modelId) =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });

  try {
    updateGeminiStatus('đang phân tích ván...');
    let res = await call(geminiModel);
    if (res.status === 400 && body.generationConfig.thinkingConfig) {
      delete body.generationConfig.thinkingConfig;
      res = await call(geminiModel);
    }
    if (res.status === 404) {
      for (const alt of MODELS_FALLBACK) {
        if (alt === geminiModel) continue;
        res = await call(alt);
        if (res.ok) {
          geminiModel = alt;
          inputGeminiModel.value = alt;
          lsSet('dtdq_gemini_model', alt);
          break;
        }
      }
    }
    if (!res.ok) {
      let detail = '';
      try {
        const errJson = await res.json();
        if (errJson && errJson.error && errJson.error.message) detail = ` (${errJson.error.message.slice(0, 50)})`;
      } catch (e) { /* ignore */ }
      updateGeminiStatus(`lỗi ${res.status}${detail}`, 'error');
      return;
    }

    const data = await res.json();
    const used = (data.usageMetadata && data.usageMetadata.totalTokenCount) || 0;
    geminiTokens += used;
    lsSet('dtdq_gemini_tokens', String(geminiTokens));

    const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    const text = parts.map((p) => p.text || '').join('').trim();
    if (text) {
      setAIComment(`📊 Đánh giá cân bằng (Gemini - ${used} tokens):\n${text}`);
      updateGeminiStatus(`ván vừa xong +${used} tokens`, 'connected');
      return text;
    }
    return null;
  } catch (e) {
    updateGeminiStatus(e.name === 'AbortError' ? 'quá lâu' : 'không kết nối được', 'error');
  } finally {
    clearTimeout(timer);
  }
}

function currentAILevelIdx() {
  if (gameMode === 'aivai') {
    return turn === SIDE_XIANGQI ? aiRedLevelIdx : aiWhiteLevelIdx;
  }
  return aiLevelIdx;
}

function scheduleAI(delay = 250) {
  if (gameOver || pendingPromo) return;
  if (gameMode === 'ai' && turn !== aiSide) return;
  if (gameMode === 'aivai' && !aivaiRunning) return;
  if (window.HeroArena && window.HeroArena.state.enabled && gameMode === 'ai' && turn === aiSide) {
    window.HeroArena.maybeAiCastSkill(aiSide, board, ROWS, COLS, captured, render);
  }
  if (gameMode !== 'ai' && gameMode !== 'aivai') return;
  const reqId = ++aiRequestId;
  aiThinking = true;
  render();
  setTimeout(() => runAIMove(reqId), delay);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runAIMove(reqId) {
  if (reqId !== aiRequestId || gameOver) return;
  if (gameMode === 'ai' && turn !== aiSide) return;
  if (gameMode === 'aivai' && !aivaiRunning) return;
  if (gameMode !== 'ai' && gameMode !== 'aivai') return;

  const movingSide = turn;
  const lvlIdx = currentAILevelIdx();
  const level = AI_LEVELS[lvlIdx];
  const sideNum = movingSide === SIDE_CHESS ? 0 : 1;
  const needMargin = level.noise || level.blunder;
  const t0 = performance.now();

  // Gửi tối đa 16 thế cờ gần nhất để engine tránh lặp nước
  const recentHistory = history.slice(-16).map((h) => ({
    codes: boardToCodes(h.board),
    side: h.turn === SIDE_CHESS ? 0 : 1,
  }));

  const result = await runEngine({
    variant: gameVariant,
    board: boardToCodes(board),
    side: sideNum,
    maxDepth: level.depth,
    timeMs: level.time,
    margin: needMargin ? level.margin : 0,
    history: recentHistory,
  });
  if (reqId !== aiRequestId) return;
  if (!result || !result.moves.length) {
    aiThinking = false;
    render();
    return;
  }

  const chosen = pickMoveForLevel(result.moves, level);
  const comment = `[${level.name}] độ sâu ${result.depth}, ${result.nodes.toLocaleString('vi-VN')} thế cờ, đánh giá ${fmtScore(result.moves[0].s)}`;

  const minWait = gameMode === 'aivai' ? aivaiDelay() : 280;
  const elapsed = performance.now() - t0;
  if (elapsed < minWait) await sleep(minWait - elapsed);
  if (reqId !== aiRequestId || turn !== movingSide) return;
  if (gameMode === 'aivai' && !aivaiRunning) {
    aiThinking = false;
    render();
    return;
  }

  aiThinking = false;
  setAIComment(`${moveLabel(chosen)} — ${comment}`);
  const promoType = decodePromoCode(chosen.promo);
  executeMove(chosen.fromR, chosen.fromC, chosen.toR, chosen.toC, promoType);
}

let turnWarnTimer = null;
function showTurnWarningOnRoyal(sideToWarn, message = '⏳ Lượt của đối thủ!') {
  const wrap = boardEl?.parentElement;
  if (!wrap) return;
  wrap.querySelectorAll('.turn-warn-bubble').forEach((el) => el.remove());

  const royal = findRoyal(board, sideToWarn);
  if (!royal) return;

  const isFlipped = isBoardFlipped();
  const vr = isFlipped ? ROWS - 1 - royal.r : royal.r;
  const vc = isFlipped ? COLS - 1 - royal.c : royal.c;

  const bubble = document.createElement('div');
  bubble.className = 'turn-warn-bubble';
  bubble.textContent = message;
  bubble.style.left = `${((vc + 0.5) / COLS) * 100}%`;
  bubble.style.top = `${(vr / ROWS) * 100}%`;
  bubble.style.bottom = 'auto';
  bubble.style.marginTop = '-32px';
  wrap.appendChild(bubble);

  if (turnWarnTimer) clearTimeout(turnWarnTimer);
  turnWarnTimer = setTimeout(() => {
    bubble.remove();
    turnWarnTimer = null;
  }, 1450);
}

function onCellClick(r, c) {
  if (gameOver || pendingPromo) return;
  if (gameMode === 'aivai') return;

  // Hero Arena: If player is aiming an active Hero Skill, consume this click as skill target!
  if (window.HeroArena && window.HeroArena.state.enabled && window.HeroArena.state.targeting) {
    if (window.HeroArena.handleSkillTargetClick(r, c, board, ROWS, COLS, render)) {
      return;
    }
  }

  const clicked = board[r][c];
  if (gameMode === 'ai' && (turn === aiSide || aiThinking)) {
    const humanSide = aiSide === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS;
    if (clicked && controllerOf(clicked, r) === humanSide) {
      showTurnWarningOnRoyal(humanSide, '⏳ Lượt của đối thủ!');
    }
    return;
  }
  if (gameMode === 'online') {
    if (!onlineConnected || !sidesAgreed) return;
    if (turn !== mySide) {
      if (clicked && controllerOf(clicked, r) === mySide) {
        showTurnWarningOnRoyal(mySide, '⏳ Lượt của đối thủ!');
      }
      return;
    }
  }

  const isTargetValid = validMoves.some((m) => m.r === r && m.c === c);

  if (selected && isTargetValid) {
    executeMove(selected.r, selected.c, r, c);
    return;
  }

  if (clicked && controllerOf(clicked, r) === turn) {
    if (selected && selected.r === r && selected.c === c) {
      selected = null;
      validMoves = [];
      if (isDeathmatchActive() && conn && conn.open) {
        conn.send({ type: 'hover_select', r: null, c: null });
      }
    } else {
      selected = { r, c };
      validMoves = getLegalMoves(board, r, c);
      if (isDeathmatchActive() && conn && conn.open) {
        conn.send({ type: 'hover_select', r, c });
      }
    }
    render();
  } else {
    const wrongTurnSide = (!selected && clicked && controllerOf(clicked, r) !== turn)
      ? controllerOf(clicked, r)
      : null;
    selected = null;
    validMoves = [];
    if (isDeathmatchActive() && conn && conn.open) {
      conn.send({ type: 'hover_select', r: null, c: null });
    }
    render();
    if (wrongTurnSide) {
      showTurnWarningOnRoyal(wrongTurnSide, '⏳ Lượt của đối thủ!');
    }
  }
}

const PURE_CHESS_VAL = { Q: 9, R: 5, B: 3.3, N: 3.2, P: 1 };
const PURE_XQ_VAL = { r: 9, c: 4.5, h: 4, e: 2, a: 2, p: 1 };

function calcMaterial() {
  let cScore = 0;
  let xScore = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p || p.type === 'K' || p.type === 'k') continue;
      let v = PIECE_META[p.type].value;
      if (gameVariant === 'chess') v = PURE_CHESS_VAL[p.type] || v;
      else if (gameVariant === 'xiangqi') v = PURE_XQ_VAL[p.type] || v;
      if (p.side === SIDE_CHESS) cScore += v;
      else xScore += v;
    }
  }
  return { cScore, xScore };
}

function render() {
  boardEl.innerHTML = '';
  boardEl.classList.toggle('board-chess', gameVariant === 'chess');
  const rawInCheck = isInCheck(board, turn) ? turn : null;
  const inCheckSide = rawInCheck && (!isBluffActive() || royalRevealed[rawInCheck]) ? rawInCheck : null;
  const royalPos = inCheckSide ? findRoyal(board, inCheckSide) : null;
  const checkingAttackers = inCheckSide && isDeathmatchActive() ? findCheckingPieces(board, inCheckSide) : [];
  const isFlipped = isBoardFlipped();

  const topSide = isFlipped ? SIDE_CHESS : SIDE_XIANGQI;
  const botSide = isFlipped ? SIDE_XIANGQI : SIDE_CHESS;
  boardLabelTopEl.textContent = sideDisplayName(topSide).toUpperCase();
  boardLabelTopEl.style.color = topSide === SIDE_CHESS ? '#a8d5ff' : '#ff9c9c';
  boardLabelBottomEl.textContent = sideDisplayName(botSide).toUpperCase();
  boardLabelBottomEl.style.color = botSide === SIDE_CHESS ? '#a8d5ff' : '#ff9c9c';

  for (let vr = 0; vr < ROWS; vr++) {
    for (let vc = 0; vc < COLS; vc++) {
      const r = isFlipped ? ROWS - 1 - vr : vr;
      const c = isFlipped ? COLS - 1 - vc : vc;

      const cell = document.createElement('div');
      const isLight = (r + c) % 2 === 0;
      cell.className = `cell ${isLight ? 'light' : 'dark'}`;

      if (inPalace(r, c)) cell.classList.add('palace');
      if (isBluffActive() && r >= 7 && r <= 9 && c >= 3 && c <= 5) cell.classList.add('guard-zone');
      const lockSt = getCellStormLockStage(r, c);
      const warnSt = getCellStormWarnStage(r, c);
      if (lockSt > 0) cell.classList.add('storm-locked', `storm-locked-${lockSt}`);
      else if (warnSt > 0) cell.classList.add('storm-warn', `storm-warn-${warnSt}`);
      if (mindRevealedCell && mindRevealedCell.r === r && mindRevealedCell.c === c) {
        cell.classList.add('mind-revealed');
      }
      if (gameVariant !== 'chess') {
        if (!isFlipped) {
          if (r === 4) cell.classList.add('river-top');
          if (r === 5) cell.classList.add('river-bottom');
        } else {
          if (r === 5) cell.classList.add('river-top');
          if (r === 4) cell.classList.add('river-bottom');
        }
      }

      if (lastMove && ((lastMove.fromR === r && lastMove.fromC === c) || (lastMove.toR === r && lastMove.toC === c))) {
        cell.classList.add('last-move');
      }
      if (selected && selected.r === r && selected.c === c) {
        cell.classList.add('selected');
      }
      if (royalPos && royalPos.r === r && royalPos.c === c) {
        cell.classList.add('in-check');
      }

      const isMoveHint = validMoves.some((m) => m.r === r && m.c === c);
      if (isMoveHint) {
        cell.classList.add(board[r][c] ? 'valid-capture' : 'valid-move');
      }

      const p = board[r][c];
      if (p) {
        const isMyOwnRoyal = (p.type === 'K' || p.type === 'k') && p.side === mySide;
        const hidePiece = isBluffActive() && !p.revealed && !isMyOwnRoyal;
        const pieceEl = document.createElement('div');
        if (hidePiece) {
          pieceEl.className = `piece ${getPieceCssClass(p)} bluff-hidden`;
          pieceEl.title = p.side === mySide ? 'Quân ẩn của bạn (bấm để xem nước đi)' : 'Quân ẩn đối thủ';
          pieceEl.textContent = '?';
        } else {
          const isCrossedPawn = p.type === 'p' && (p.side === SIDE_XIANGQI ? r >= 5 : r <= 4);
          pieceEl.className = `piece ${getPieceCssClass(p)}${isCrossedPawn ? ' crossed' : ''}`;
          pieceEl.title = PIECE_META[p.type].name;
          if (p.type === 'G') {
            // Crisp inline SVG Shield+Cross so Cận Vệ renders sharply on ALL devices (incl. iPhone 7 Plus / iOS 15)
            pieceEl.innerHTML = '<svg class="guard-svg-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2L4 5.4v5.7c0 5.1 3.4 9.6 8 10.9 4.6-1.3 8-5.8 8-10.9V5.4L12 2.2z" fill="currentColor" opacity="0.16" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 6.8v9.4M7.8 11.2h8.4" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>';
          } else {
            pieceEl.textContent = getPieceSymbol(p);
          }
          if (gameVariant === 'hybrid' && (p.type === 'Q' || p.type === 'B' || p.type === 'e')) {
            const badge = document.createElement('span');
            badge.className = 'piece-badge';
            badge.textContent = '≤2';
            pieceEl.appendChild(badge);
          }
        }
        cell.appendChild(pieceEl);

        // Meme hài hước trên quân đang Chiếu Tướng (Map Tử Chiến)
        if (checkingAttackers.length > 0 && checkingAttackers[0].r === r && checkingAttackers[0].c === c) {
          const memeEl = document.createElement('div');
          memeEl.className = 'meme-bubble';
          memeEl.textContent = CHECK_MEMES[(history.length + r + c) % CHECK_MEMES.length];
          cell.appendChild(memeEl);
        }
      }

      cell.addEventListener('click', () => onCellClick(r, c));
      boardEl.appendChild(cell);
    }
  }

  // Hero Arena: Decorate Portals, Power ×2 Tiles, Fog of War, Traps, Frozen & Shields!
  if (window.HeroArena && window.HeroArena.state.enabled) {
    const viewerSide = gameMode === 'online' ? mySide : (gameMode === 'ai' ? (aiSide === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS) : turn);
    window.HeroArena.decorateBoardCells(boardEl, board, ROWS, COLS, isFlipped, viewerSide);
    window.HeroArena.updateSkillHUD();
  }

  // Turn indicator
  turnIndicatorEl.className = `turn-indicator ${turn === SIDE_XIANGQI ? 'xiangqi' : ''}`;
  if (gameMode === 'online') {
    if (!onlineConnected) {
      turnTextEl.textContent = 'Chờ kết nối phòng Online...';
    } else if (!sidesAgreed) {
      turnTextEl.textContent = 'Đang thỏa thuận chọn phe...';
    } else {
      const isMyTurn = turn === mySide;
      const sideName = turn === SIDE_CHESS ? 'Phe Cờ Vua (Trắng)' : 'Phe Cờ Tướng (Đỏ)';
      turnTextEl.textContent = `${sideName} ${isMyTurn ? '— Lượt bạn!' : '— Chờ đối thủ'}`;
    }
  } else {
    const sideName = turn === SIDE_CHESS ? 'Phe Cờ Vua (Trắng)' : 'Phe Cờ Tướng (Đỏ)';
    if (gameMode === 'ai') {
      turnTextEl.textContent = turn === aiSide
        ? `${sideName} — ${AI_LEVELS[aiLevelIdx].name} đang nghĩ...`
        : `${sideName} — Lượt bạn!`;
    } else if (gameMode === 'aivai') {
      const lvName = AI_LEVELS[currentAILevelIdx()].name;
      turnTextEl.textContent = aivaiRunning
        ? `${sideName} — ${lvName} đang đánh...`
        : `${sideName} — Đang tạm dừng`;
    } else {
      turnTextEl.textContent = sideName;
    }
  }

  // Status banner (Only show floating overlay on Game Over; Check is shown directly by glowing red King/General so board NEVER shifts!)
  if (gameOver) {
    if (gameResult === 'draw') {
      statusBannerEl.textContent = '🤝 HÒA CỜ! (Lặp lại 3 lần hoặc quá 60 nước không ăn quân)';
      statusBannerEl.className = 'card status-banner arena-float-status win';
    } else {
      const winner = turn === SIDE_CHESS ? 'Phe Cờ Tướng (Đỏ)' : 'Phe Cờ Vua (Trắng)';
      statusBannerEl.textContent = `🏆 CHIẾU BÍ! ${winner} chiến thắng!`;
      statusBannerEl.className = 'card status-banner arena-float-status win';
    }
  } else {
    statusBannerEl.className = 'card status-banner arena-float-status hidden';
  }

  // Material bar (always aligned to visual Top vs Bottom dock!)
  const { cScore, xScore } = calcMaterial();
  const total = cScore + xScore || 1;
  const topScore = isFlipped ? cScore : xScore;
  const botScore = isFlipped ? xScore : cScore;
  scoreXiangqiEl.textContent = topScore.toFixed(1);
  scoreChessEl.textContent = botScore.toFixed(1);
  barXiangqiEl.style.width = `${(topScore / total) * 100}%`;
  barChessEl.style.width = `${(botScore / total) * 100}%`;

  // Captured lists (Left rail = captured by TOP side, Right rail = captured by BOTTOM side!)
  const hideCap = isBluffActive() && !gameOver;
  const topCapList = isFlipped ? captured.xiangqi : captured.chess;
  const botCapList = isFlipped ? captured.chess : captured.xiangqi;
  capturedChessEl.innerHTML = topCapList.map((t) => `<span>${hideCap ? '❓' : PIECE_META[t].symbol}</span>`).join('') || '<span class="empty-cap">Chưa có</span>';
  capturedXiangqiEl.innerHTML = botCapList.map((t) => `<span>${hideCap ? '❓' : PIECE_META[t].symbol}</span>`).join('') || '<span class="empty-cap">Chưa có</span>';

  // Move history
  moveHistoryEl.innerHTML = '';
  history.forEach((item, idx) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="move-side ${item.side === SIDE_XIANGQI ? 'xiangqi-text' : 'chess-text'}">#${idx + 1}</span><span>${item.notation}</span>`;
    moveHistoryEl.appendChild(li);
  });
  moveHistoryEl.scrollTop = moveHistoryEl.scrollHeight;

  btnUndo.disabled = gameMode === 'online' || gameMode === 'aivai' || history.length === 0 || pendingPromo !== null;
  if (fsTurnTextEl) fsTurnTextEl.textContent = turnTextEl.textContent;
  updateDeathmatchHUD();
  updateMapCardsUI();
}

// Event listeners
window.__recordHeroSkillHistory = (notation, castSide) => {
  if (!window.HeroArena?.state.enabled) return;
  history.push({
    board: cloneBoard(board),
    turn,
    captured: {
      chess: [...captured.chess],
      xiangqi: [...captured.xiangqi],
    },
    lastMove,
    heroSnap: window.HeroArena.createSnapshot(),
    notation,
    side: castSide,
    isSkill: true,
  });
};

btnUndo.addEventListener('click', () => {
  if (gameMode === 'online' || gameMode === 'aivai' || history.length === 0 || pendingPromo) return;
  // Pop cleanly: if AI moved/cast last while it's player's turn, unwind back through AI's actions + 1 player action;
  // if player just cast a skill (still player's turn), unwind just that 1 skill!
  let snap;
  if (gameMode === 'ai' && turn !== aiSide) {
    const topItem = history[history.length - 1];
    if (topItem && topItem.side !== aiSide) {
      snap = history.pop();
    } else {
      while (history.length > 0 && history[history.length - 1].side === aiSide) {
        snap = history.pop();
      }
      if (history.length > 0) {
        snap = history.pop();
      }
    }
  } else {
    snap = history.pop();
  }
  if (!snap) return;
  board = snap.board;
  turn = snap.turn;
  captured = snap.captured;
  lastMove = snap.lastMove;
  if (window.HeroArena && snap.heroSnap) {
    window.HeroArena.restoreSnapshot(snap.heroSnap);
  }
  selected = null;
  validMoves = [];
  gameOver = false;
  aiRequestId++;
  aiThinking = false;
  render();
  scheduleAI(400);
});

btnReset.addEventListener('click', () => {
  initGame();
  if (gameMode === 'online' && conn && conn.open) {
    if (isBluffActive()) {
      conn.send({ type: 'bluff_reset', board });
    } else {
      conn.send({ type: 'reset' });
    }
  }
});

function setMode(mode) {
  gameMode = mode;
  aivaiRunning = false;
  btnAivaiToggle.textContent = '▶ Bắt đầu';
  btnPvP.classList.toggle('active', mode === 'pvp');
  btnAI.classList.toggle('active', mode === 'ai');
  btnAivai.classList.toggle('active', mode === 'aivai');
  btnOnline.classList.toggle('active', mode === 'online');
  document.body.classList.toggle('mode-online', mode === 'online');
  onlineBarEl.classList.toggle('hidden', mode !== 'online' || onlineConnected);
  const chatCardEl = document.getElementById('online-chat-card');
  if (chatCardEl) chatCardEl.classList.toggle('hidden', mode !== 'online');
  const isAnyAI = mode === 'ai' || mode === 'aivai';
  aiBarEl.classList.toggle('hidden', !isAnyAI);
  aiCommentCardEl.classList.toggle('hidden', !isAnyAI);
  aiSingleRowEl.classList.toggle('hidden', mode !== 'ai');
  aiVsAiRowEl.classList.toggle('hidden', mode !== 'aivai');
  if (mode !== 'online') {
    disconnectOnline();
  }
  updateGeminiStatus();
  initGame();
}

selAiLevel.addEventListener('change', () => {
  aiLevelIdx = parseInt(selAiLevel.value, 10) || 0;
  lsSet('dtdq_ai_level', String(aiLevelIdx));
  updateAILevelDesc();
  updateGeminiStatus();
  render();
});

selAiRed.addEventListener('change', () => {
  aiRedLevelIdx = parseInt(selAiRed.value, 10) || 0;
  lsSet('dtdq_ai_red', String(aiRedLevelIdx));
  updateGeminiStatus();
  render();
});

selAiWhite.addEventListener('change', () => {
  aiWhiteLevelIdx = parseInt(selAiWhite.value, 10) || 0;
  lsSet('dtdq_ai_white', String(aiWhiteLevelIdx));
  updateGeminiStatus();
  render();
});

btnAivaiToggle.addEventListener('click', () => {
  if (gameMode !== 'aivai') return;
  aivaiRunning = !aivaiRunning;
  btnAivaiToggle.textContent = aivaiRunning ? '⏸ Tạm dừng' : '▶ Tiếp tục';
  if (aivaiRunning) {
    if (gameOver) initGame();
    else scheduleAI(150);
  } else {
    aiRequestId++;
    aiThinking = false;
    render();
  }
});

btnResetScore.addEventListener('click', () => {
  scoreboard = { xiangqi: 0, chess: 0, draw: 0 };
  lsSet('dtdq_scoreboard', JSON.stringify(scoreboard));
  renderScoreboard();
});

selAiSide.addEventListener('change', () => {
  aiSide = selAiSide.value === 'chess' ? SIDE_XIANGQI : SIDE_CHESS;
  lsSet('dtdq_ai_side', aiSide);
  setAIComment('Chưa có nước đi.');
  initGame();
});

chkGemini.addEventListener('change', () => {
  geminiEnabled = chkGemini.checked;
  lsSet('dtdq_gemini_on', geminiEnabled ? '1' : '0');
  updateGeminiStatus();
});

inputGeminiModel.addEventListener('change', () => {
  geminiModel = inputGeminiModel.value.trim() || 'gemini-2.5-flash';
  lsSet('dtdq_gemini_model', geminiModel);
  updateGeminiStatus(`đã chọn ${geminiModel}`);
});

btnSaveGemini.addEventListener('click', () => {
  geminiKey = inputGeminiKey.value.trim();
  geminiModel = inputGeminiModel.value.trim() || 'gemini-flash-lite-latest';
  lsSet('dtdq_gemini_key', geminiKey);
  lsSet('dtdq_gemini_model', geminiModel);
  updateGeminiStatus(geminiKey ? 'đã lưu key' : 'chưa có key', geminiKey ? 'connected' : '');
});

btnClearGemini.addEventListener('click', () => {
  geminiKey = '';
  inputGeminiKey.value = '';
  lsSet('dtdq_gemini_key', '');
  updateGeminiStatus('đã xoá key');
});

loadAISettings();

btnVarHybrid.addEventListener('click', () => setVariant('hybrid'));
btnVarChess.addEventListener('click', () => setVariant('chess'));
btnVarXiangqi.addEventListener('click', () => setVariant('xiangqi'));
updateVariantLabels();

btnPvP.addEventListener('click', () => setMode('pvp'));
btnAI.addEventListener('click', () => setMode('ai'));
btnAivai.addEventListener('click', () => setMode('aivai'));
btnOnline.addEventListener('click', () => setMode('online'));

// --- Online (PeerJS WebRTC + v9.0.0 Ready -> Ban/Pick -> Color -> 20s GATO Matchmaking) ---
let myOnlineReady = false;
let oppOnlineReady = false;
let onlineBanPickDone = false;
let remoteOppGato = 1000;
let remoteOppPeerId = null;
let remoteOppName = '';
let remoteOppAvatar = '🌐';

let mmActive = false;
let onlineIsMatchmade = false;
let onlineBotActive = false;
let onlineBotProfile = null;
let onlineBotTimers = [];
let onlineBotMoveReqId = 0;

// ==================== V12.6.1: ANTI-REPEAT MATCHMAKING COOLDOWN (MAX 3 CONSECUTIVE -> 1h15m) ====================
const MM_CLIENT_UID_KEY = 'dtdq_client_uid_v1';
const MM_COOLDOWN_KEY = 'dtdq_mm_pair_cooldown_v1';
const MM_COOLDOWN_MS = 75 * 60 * 1000; // 1 hour 15 minutes
let remoteOppUid = '';
let mmCooldownSkipping = false;

function getMyStableClientUid() {
  try {
    const sess = JSON.parse(localStorage.getItem('dtdq_cloud_session_v12') || 'null');
    if (sess && sess.mode === 'account' && sess.username) {
      return `acc:${String(sess.username).toLowerCase()}`;
    }
  } catch (e) { /* ignore */ }
  try {
    let cid = localStorage.getItem(MM_CLIENT_UID_KEY);
    if (!cid) {
      cid = 'dev:' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem(MM_CLIENT_UID_KEY, cid);
    }
    return cid;
  } catch (e) {
    return 'dev:anon';
  }
}

function loadMmCooldownState() {
  try {
    const raw = JSON.parse(localStorage.getItem(MM_COOLDOWN_KEY) || '{}');
    if (raw && typeof raw === 'object') return raw;
  } catch (e) { /* ignore */ }
  return { lastOppUid: '', pairs: {} };
}

function saveMmCooldownState(st) {
  try { localStorage.setItem(MM_COOLDOWN_KEY, JSON.stringify(st)); } catch (e) { /* ignore */ }
}

function isRealOppOnCooldown(oppUid) {
  if (!oppUid) return false;
  const st = loadMmCooldownState();
  const rec = st.pairs?.[oppUid];
  if (!rec) return false;
  const now = Date.now();
  if (rec.blockedUntil && now < rec.blockedUntil) return true;
  if (rec.blockedUntil && now >= rec.blockedUntil) {
    rec.blockedUntil = 0;
    rec.streak = 0;
    saveMmCooldownState(st);
  }
  return false;
}

function recordRealMatchmadePair(oppUid) {
  if (!oppUid || onlineBotActive || !onlineIsMatchmade) return;
  const st = loadMmCooldownState();
  if (!st.pairs) st.pairs = {};
  const now = Date.now();
  const prev = st.pairs[oppUid] || { streak: 0, blockedUntil: 0, lastAt: 0 };
  if (prev.blockedUntil && now >= prev.blockedUntil) {
    prev.streak = 0;
    prev.blockedUntil = 0;
  }
  const nextStreak = st.lastOppUid === oppUid ? (prev.streak || 0) + 1 : 1;
  prev.streak = nextStreak;
  prev.lastAt = now;
  if (nextStreak >= 3) {
    prev.blockedUntil = now + MM_COOLDOWN_MS;
  }
  st.pairs[oppUid] = prev;
  st.lastOppUid = oppUid;
  saveMmCooldownState(st);
}

function clearOnlineBotTimers() {
  onlineBotMoveReqId++;
  onlineBotTimers.forEach((t) => clearTimeout(t));
  onlineBotTimers = [];
}

// ==================== V12.5.2: ONLINE 45s TRUE-AFK INACTIVITY TIMER & 10s GENTLE REMINDER ====================
const ONLINE_AFK_LIMIT_SEC = 45;
const ONLINE_AFK_WARN_SEC = 10;
let onlineAfkSeconds = ONLINE_AFK_LIMIT_SEC;
let onlineAfkInterval = null;
let onlineAfkWarnedTurn = false;
let lastAfkPingSentAt = 0;

function stopOnlineAfkTimer() {
  if (onlineAfkInterval) {
    clearInterval(onlineAfkInterval);
    onlineAfkInterval = null;
  }
  onlineAfkWarnedTurn = false;
  const pill = document.getElementById('online-afk-pill');
  const toast = document.getElementById('afk-warn-toast');
  if (pill) {
    pill.classList.add('hidden');
    pill.classList.remove('is-warn', 'is-urgent');
  }
  if (toast) toast.classList.add('hidden');
}

let afkBeepCtx = null;
function playAfkBeep(secLeft) {
  if (typeof soundEnabled !== 'undefined' && !soundEnabled) return;
  try {
    if (!afkBeepCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      afkBeepCtx = new AC();
    }
    if (afkBeepCtx.state === 'suspended') afkBeepCtx.resume();
    const ctx = afkBeepCtx;
    const now = ctx.currentTime;
    const isUrgent = secLeft <= 3;
    const beepOnce = (startAt, freq, dur) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.exponentialRampToValueAtTime(isUrgent ? 0.22 : 0.14, startAt + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + dur + 0.02);
    };
    if (isUrgent) {
      beepOnce(now, 1046, 0.11);
      beepOnce(now + 0.15, 1175, 0.13);
    } else {
      beepOnce(now, 880, 0.13);
    }
  } catch (e) { /* ignore */ }
}

function renderOnlineAfkUI() {
  const pill = document.getElementById('online-afk-pill');
  const toast = document.getElementById('afk-warn-toast');
  const bigNum = document.getElementById('afk-big-num');
  const isMyTurnNow = Boolean(mySide && turn === mySide);
  if (pill) {
    pill.classList.remove('hidden', 'is-warn', 'is-urgent');
    pill.textContent = `⏱️ ${onlineAfkSeconds}s`;
    if (onlineAfkSeconds <= ONLINE_AFK_WARN_SEC) {
      pill.classList.add('is-urgent');
    } else if (onlineAfkSeconds <= 15) {
      pill.classList.add('is-warn');
    }
  }
  if (toast) {
    if (isMyTurnNow && onlineAfkSeconds <= ONLINE_AFK_WARN_SEC && onlineAfkSeconds > 0) {
      if (bigNum) bigNum.textContent = String(onlineAfkSeconds);
      toast.classList.remove('hidden');
      playAfkBeep(onlineAfkSeconds);
    } else {
      toast.classList.add('hidden');
    }
  }
}

function touchOnlineAfkActivity(fromRemote = false) {
  if (gameMode !== 'online' || !onlineConnected || !sidesAgreed || gameOver) return;
  if (!fromRemote && (!mySide || turn !== mySide)) return;
  if (fromRemote && mySide && turn === mySide) return;
  onlineAfkSeconds = ONLINE_AFK_LIMIT_SEC;
  onlineAfkWarnedTurn = false;
  renderOnlineAfkUI();
  if (!fromRemote && conn && conn.open) {
    const now = Date.now();
    if (now - lastAfkPingSentAt >= 4500) {
      lastAfkPingSentAt = now;
      conn.send({ type: 'afk_ping' });
    }
  }
}

// Reset AFK inactivity countdown whenever the active player touches/clicks/interacts with the game!
['pointerdown', 'touchstart', 'keydown'].forEach((evName) => {
  window.addEventListener(evName, () => {
    if (document.body.classList.contains('in-arena')) {
      touchOnlineAfkActivity(false);
    }
  }, { passive: true });
});

function handleOnlineAfkTimeout(loserSide, fromRemote = false) {
  if (gameOver) return;
  stopOnlineAfkTimer();
  gameOver = true;
  clearOnlineBotTimers();
  const winnerSide = loserSide === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS;
  const iLostByAfk = Boolean(mySide && loserSide === mySide);

  if (!fromRemote && iLostByAfk && conn && conn.open) {
    conn.send({ type: 'afk_forfeit', loserSide });
  }

  recordScore(winnerSide);
  window.AccountSystem?.syncCurrentAccountSnapshot();
  render();

  try { playSfx(iLostByAfk ? 'lose' : 'win'); } catch (e) { /* ignore */ }
  window.previewMatchResult?.(winnerSide);

  setTimeout(() => {
    const descEl = document.getElementById('p3-result-desc');
    const tag1 = document.getElementById('p3-tag-1');
    if (descEl) {
      descEl.textContent = iLostByAfk
        ? '⏱️ Bạn đã quá 45 giây không thao tác / đi quân (AFK) nên bị xử thua ván này!'
        : `⏱️ ${remoteOppName || 'Đối thủ'} quá 45 giây không thao tác (AFK) — Bạn được xử CHIẾN THẮNG!`;
    }
    if (tag1) {
      tag1.textContent = iLostByAfk ? 'Xử thua do quá 45s AFK' : 'Đối thủ quá 45s AFK';
    }
  }, 60);
}

function startOrResetOnlineAfkTimer() {
  stopOnlineAfkTimer();
  if (gameMode !== 'online' || !onlineConnected || !sidesAgreed || gameOver) return;
  onlineAfkSeconds = ONLINE_AFK_LIMIT_SEC;
  onlineAfkWarnedTurn = false;
  renderOnlineAfkUI();
  onlineAfkInterval = setInterval(() => {
    if (gameMode !== 'online' || !onlineConnected || !sidesAgreed || gameOver) {
      stopOnlineAfkTimer();
      return;
    }
    onlineAfkSeconds--;
    if (onlineAfkSeconds <= 0) {
      handleOnlineAfkTimeout(turn, false);
      return;
    }
    renderOnlineAfkUI();
  }, 1000);
}
window.__resetOnlineAfkTimer = startOrResetOnlineAfkTimer;
window.__stopOnlineAfkTimer = stopOnlineAfkTimer;

function scheduleBotTimeout(fn, ms) {
  const id = setTimeout(() => {
    onlineBotTimers = onlineBotTimers.filter((x) => x !== id);
    fn();
  }, ms);
  onlineBotTimers.push(id);
  return id;
}

const FAKE_OPP_NAMES = [
  // Nhóm 1: Việt tự nhiên (đời thường, tên thật, không dấu, năm sinh) - 90 tên
  'minhquan_98', 'Hoàng Nam', 'thanhlong2k', 'LinhChi_KD', 'duykhanh04',
  'TuanAnhPro', 'baolong_xq', 'Quang Huy', 'ngocminh99', 'phuongnam79',
  'ducanh_gm', 'Thảo Vy', 'hieudang_vn', 'trungkiencf', 'khanhlinh03',
  'Anh Khoa', 'vietduc_88', 'haidang_vn', 'NhatMinh2k1', 'hoangphuc_7',
  'gia_bao_05', 'Minh Thư', 'khanhduy99', 'vanloc_pro', 'Huy Hoàng',
  'thienan_02', 'trongan_96', 'Quốc Bảo', 'phuonglinh', 'dat_nguyen8',
  'KienCuong', 'tuan_kiet97', 'phongvu_vn', 'kimngan_04', 'tienthanh92',
  'Đức Mạnh', 'haiyen_2k2', 'hoangtung95', 'Bảo Trâm', 'nguyenvan_a',
  'trinh_huy', 'Minh Khôi', 'quynhanh_01', 'tantai_94', 'Ngọc Hân',
  'vanhung_89', 'thanhdat_06', 'Thu Hà', 'hoangson_91', 'duy_tan2k',
  'Cẩm Tú', 'namphuong93', 'xuanbac_86', 'Gia Huy', 'thuytrang99',
  'quocviet_00', 'Hải Đăng', 'minhtri_97', 'bichngoc_03', 'Tuấn Tú',
  'hoanglong87', 'anh_tu_2k4', 'Phương Anh', 'congminh90', 'huyentrang',
  'Việt Anh', 'dang_khoa02', 'My Duyên', 'trungduc_96', 'thanh_tam98',
  'Chí Dũng', 'ngoc_lan05', 'hoanganh_93', 'Mạnh Quân', 'thuhien_2k1',
  'phuoc_loc88', 'Thanh Sơn', 'khanh_ngoc', 'dinh_trong9', 'Tuấn Kiệt',
  'bui_hieu95', 'Lan Phương', 'quang_vinh', 'le_minh_04', 'Ngọc Ánh',
  'truong_an92', 'Hoài Nam', 'duong_khang', 'Thùy Linh', 'pham_duc_99',

  // Nhóm 2: Hơi Anh tý / Việt-Anh pha gamer - 80 tên
  'DarkKnightVN', 'Shadow_Minh', 'KietChess99', 'Linh_Queen', 'DragonBoy2k',
  'Ace_Hoang', 'SkyWalkerVN', 'KingOfRiver', 'Nova_Khanh', 'Zenith98',
  'Phantom_Dat', 'Frosty_Vy', 'Blaze_Tuan', 'Viper_VN', 'LuckyStar04',
  'SilverFox97', 'Cyber_Nam', 'Storm_Huy', 'NightOwl2k1', 'Ghost_Long',
  'IronRook', 'GoldenPawn', 'CheckMateVN', 'SilentKing', 'RedCannon99',
  'BlueBishop', 'SwiftHorse', 'Alpha_Quan', 'Omega_Duc', 'Zero_Khang',
  'Neo_Trung', 'Vortex_An', 'Eclipse_Vy', 'Titan_Bao', 'Spark_Linh',
  'Jester_2k3', 'Rogue_Tuan', 'Mirage_VN', 'Pulse_Hieu', 'Sonic_Dat',
  'Mystic_Han', 'Crimson_Vu', 'Cobalt_Tri', 'Onyx_Phuc', 'Amber_Thu',
  'Nexus_Loc', 'Aegis_Son', 'Valor_Kiet', 'Fury_Manh', 'Drift_Khoa',
  'SoloLevel99', 'ProGamer_VN', 'ChillGuy2k', 'NoobMaster7', 'TryHard_98',
  'GG_WellPlay', 'EZ_Win_VN', 'FastHand02', 'BrainDiff', 'ClutchKing',
  'Top1Server', 'RankCaoThu', 'MetaBreaker', 'SpeedRun96', 'OneTap_VN',
  'Sniper_Phao', 'Tanker_Xe', 'Carry_Hau', 'Support_Si', 'Jungle_Ma',
  'MidOrFeed', 'AFK_5Phut', 'Ping999ms', 'LagQuaTroi', 'WifiYeuLam',
  'CoffeeTime', 'Midnight_VN', 'RainyDay99', 'SunnyBoy03', 'MoonLight2k',

  // Nhóm 3: Việt hịn (Kỳ đạo, kiếm hiệp, vỉa hè, hài hước chất Việt) - 80 tên
  'Độc Cô Cầu Bại', 'Lệnh Hồ Xung', 'Kỳ Thánh Bờ Hồ', 'Sát Thủ Pháo Đầu', 'Bình Phong Mã',
  'Pháo Đầu Mã Đội', 'Thiên Hạ Đệ Nhị', 'Lão Ngoan Đồng', 'Hòa Là Thắng', 'Đi Hậu Không Sợ',
  'Chấp 1 Xe', 'Cụ Rùa Hồ Gươm', 'Trà Đá Vỉa Hè', 'Ngồi Quán Cóc', 'Thánh Chiếu Bí',
  'Đừng Ăn Hậu Em', 'Gà Mờ Tập Đánh', 'Đánh Cho Vui', 'Thua Là Xóa Game', 'Cờ Bạc Không Chơi',
  'Sở Hà Hán Giới', 'Tượng Phi Biên', 'Mã Quỳ Cửu Cung', 'Song Xe Đoạt Mệnh', 'Pháo Lồng Sát Cục',
  'Tốt Qua Sông', 'Vua Lên Giữa Bàn', 'Tướng Xuất Cung', 'Hậu Tung Hoành', 'Xe Thông Lộ',
  'Bác Sáu Cờ Tướng', 'Chú Tư Bến Tre', 'Anh Ba Sài Gòn', 'Ông Nội Hà Nội', 'Cậu Út Miền Tây',
  'Mèo Béo Đi Cờ', 'Cáo Già Gian Xảo', 'Hổ Giấy Dọa Ai', 'Rồng Lộn Bàn Cờ', 'Phượng Hoàng Lửa',
  'Kiếm Khách Cô Đơn', 'Tiêu Dao Tử', 'Vô Danh Tiểu Tốt', 'Bạch Y Thư Sinh', 'Hắc Y Đao Khách',
  'Đông Tà Hoàng Dược', 'Tây Độc Âu Dương', 'Nam Đế Đoàn Trí', 'Bắc Cái Hồng Thất', 'Trung Thần Thông',
  'Gia Cát Dự', 'Tào Tháo Đa Nghi', 'Lữ Bố Vô Song', 'Quan Công Đỏ Mặt', 'Triệu Tử Long',
  'Thần Cờ Xóm Trọ', 'Cao Thủ Quán Net', 'Vua Cờ Công Viên', 'Trùm Xóm Lá', 'Bá Chủ Phố Cổ',
  'Đi Nhầm Bấm Lại', 'Xin Đừng Chiếu', 'Còn Cái Nịt', 'Tới Công Chuyện', 'Ảo Ma Canada',
  'Hết Nước Chấm', 'Căng Đét Khét Lẹt', 'Quá Nhanh Quá Nguy', 'Bình Tĩnh Tự Tin', 'Không Cay Cú',
  'Ván Này Chắc Thắng', 'Thua Kèo Này Bày Kèo Khác', 'Nghỉ Tay Uống Trà', 'Đánh Xong Đi Ngủ', 'Vợ Gọi Về Ăn Cơm',
  'Đang Đánh Bị Mắng', 'Lén Sếp Đánh Cờ', 'Cà Phê Sáng', 'Đêm Khuya Khó Ngủ', 'Kỳ Phùng Địch Thủ',
];
const FAKE_OPP_AVATARS = [
  'lubu', 'wukong', 'shadow', 'valkyrie', 'ronin', 'cultivator',
  'empress', 'dragonlord', 'frostqueen', 'thunderlord', 'archmage',
  'paladin', 'vampire', 'healer', 'berserker', 'venom',
];

function generateFakeOnlineOpponent(myGato) {
  const name = FAKE_OPP_NAMES[Math.floor(Math.random() * FAKE_OPP_NAMES.length)];
  const avatar = FAKE_OPP_AVATARS[Math.floor(Math.random() * FAKE_OPP_AVATARS.length)];
  const gato = Math.max(720, Math.round((myGato || 1000) + (Math.random() - 0.5) * 160));
  const biases = [-1, 0, 0, 1, 2];
  const skillBias = biases[Math.floor(Math.random() * biases.length)];
  return { name, avatar, gato, skillBias, waveSeed: Math.random() * 10, moveCount: 0 };
}

function calcSideMaterial(sideKey) {
  let total = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r]?.[c];
      if (p && p.side === sideKey) {
        total += PIECE_META[p.type]?.value || 1;
      }
    }
  }
  return total;
}

function computeAdaptiveBotConfig(botSide) {
  const myGato = window.GatoProfile?.data?.gato || 1000;
  // Smooth skill curve across 200 GATO (beginner) -> 1000 GATO (strong mid) -> 1500+ GATO (peak grandmaster)
  const clampedGato = Math.max(200, Math.min(1500, myGato));
  const ratio = (clampedGato - 200) / 1300;
  const maxIdx = AI_LEVELS.length - 1;
  const base = Math.round(ratio * maxIdx);

  // Peak tier (1450+ GATO): play at full grandmaster strength without artificial softening
  if (myGato >= 1450) {
    return { level: AI_LEVELS[maxIdx], softInaccuracy: 0, maxTimeMs: 1200 };
  }

  const bias = onlineBotProfile?.skillBias || 0;
  const mc = onlineBotProfile?.moveCount || 0;
  const seed = onlineBotProfile?.waveSeed || 0;
  const playerSide = botSide === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS;
  const matDiff = calcSideMaterial(botSide) - calcSideMaterial(playerSide);

  let delta = bias;
  let softInaccuracy = 0;

  if (matDiff >= 6) {
    delta -= 2;
    softInaccuracy = ratio > 0.75 ? 0.14 : 0.32;
  } else if (matDiff >= 3) {
    delta -= 1;
    softInaccuracy = ratio > 0.75 ? 0.08 : 0.18;
  } else if (matDiff <= -5) {
    delta += 3;
    softInaccuracy = 0;
  } else if (matDiff <= -2.5) {
    delta += 2;
    softInaccuracy = 0;
  } else {
    // Dynamic human-like wave: slightly sharper or slightly softer around player's GATO tier
    delta += Math.round(Math.sin((mc + seed) * 0.85) * 1.4);
    const r = Math.random();
    if (r < 0.25) delta -= 1;
    else if (r > 0.72) delta += 1;
    softInaccuracy = ratio > 0.7 ? 0.05 : 0.12;
  }

  const lvlIdx = Math.max(0, Math.min(maxIdx, base + delta));
  const maxTimeMs = Math.round(520 + ratio * 650);
  return { level: AI_LEVELS[lvlIdx], softInaccuracy, maxTimeMs };
}
let mmTimer = null;
let mmSeconds = 20;
let mmProbeTimer = null;
let mmPeer = null;

function setOnlineStatus(msg, state = '') {
  onlineStatusEl.textContent = msg;
  onlineStatusEl.className = `online-status ${state}`.trim();
}

function stopMatchmaking(updateText = true) {
  mmActive = false;
  if (mmTimer) { clearInterval(mmTimer); mmTimer = null; }
  if (mmProbeTimer) { clearTimeout(mmProbeTimer); mmProbeTimer = null; }
  if (mmPeer) {
    try { mmPeer.destroy(); } catch (e) { /* ignore */ }
    mmPeer = null;
  }
  const mmBox = document.getElementById('mm-status-box');
  if (mmBox) mmBox.classList.add('hidden');
  if (updateText && !onlineConnected) {
    setOnlineStatus('Đã hủy ghép trận nhanh.');
  }
}

function disconnectOnline() {
  stopMatchmaking(false);
  clearOnlineBotTimers();
  stopOnlineAfkTimer();
  clearNegotiationPhaseTimer();
  onlineBotActive = false;
  onlineBotProfile = null;
  onlineIsMatchmade = false;
  onlineConnected = false;
  mySide = null;
  myPref = null;
  oppPref = null;
  sidesAgreed = false;
  myOnlineReady = false;
  oppOnlineReady = false;
  onlineBanPickDone = false;
  remoteOppPeerId = null;
  remoteOppUid = '';
  remoteOppName = '';
  remoteOppAvatar = '🌐';
  if (conn) {
    conn.close();
    conn = null;
  }
  if (peer) {
    peer.destroy();
    peer = null;
  }
  roomInfoEl.classList.add('hidden');
  negotiationBarEl.classList.add('hidden');
  deathmatchBarEl.classList.add('hidden');
  clearOnlineChat();
  updateVariantLabels();
  updateMapCardsUI();
  setOnlineStatus('Chưa kết nối phòng nào');
}

function sideLabel(side) {
  if (!side) return 'Chưa chọn';
  return sideShortName(side);
}

function checkOnlineReadyPhase() {
  if (!onlineConnected) return;
  if (myOnlineReady && oppOnlineReady) {
    if (onlineMap === 'hero' && !onlineBanPickDone && window.HeroArena) {
      window.HeroArena.openOnlineBanPickModal(
        isHost,
        (msg) => { if (conn && conn.open) conn.send(msg); },
        () => {
          onlineBanPickDone = true;
          updateNegotiationUI();
        }
      );
    }
  }
  updateNegotiationUI();
}

// ==================== V12.8.0: 15s ONLINE READY (CANCEL ON TIMEOUT) & COLOR PICK (AUTO-PICK) TIMERS ====================
let negPhaseTimer = null;
let negPhaseKind = ''; // 'ready' | 'color'
let negPhaseSeconds = 15;

function clearNegotiationPhaseTimer() {
  if (negPhaseTimer) {
    clearInterval(negPhaseTimer);
    negPhaseTimer = null;
  }
  negPhaseKind = '';
}

function cancelMatchOnReadyTimeout(fromRemote = false) {
  clearNegotiationPhaseTimer();
  if (!fromRemote && conn && conn.open) {
    try { conn.send({ type: 'ready_timeout' }); } catch (e) { /* ignore */ }
  }
  disconnectOnline();
  document.body.classList.remove('in-arena');
  document.body.classList.add('in-lobby');
  window.HeroArena?.showToastBanner('⏱️ HỦY TRẬN ĐẤU!', 'Quá 15 giây chưa bấm Sẵn Sàng — đã quay về Sảnh Chính!');
}

function ensureNegotiationPhaseTimer(kind) {
  if (negPhaseKind === kind && negPhaseTimer) return;
  clearNegotiationPhaseTimer();
  negPhaseKind = kind;
  negPhaseSeconds = 15;
  negPhaseTimer = setInterval(() => {
    if (gameMode !== 'online' || !onlineConnected) {
      clearNegotiationPhaseTimer();
      return;
    }
    if (kind === 'ready' && myOnlineReady && oppOnlineReady) {
      clearNegotiationPhaseTimer();
      return;
    }
    if (kind === 'color' && sidesAgreed) {
      clearNegotiationPhaseTimer();
      return;
    }
    negPhaseSeconds--;
    const negTitle = document.getElementById('neg-title-label');
    if (negTitle) {
      negTitle.textContent = kind === 'ready'
        ? `⚔️ ĐÃ TÌM THẤY TRẬN ĐẤU! • ⏱️ ${Math.max(0, negPhaseSeconds)}s`
        : `🎨 CHỌN MÀU CỜ (TRÙNG MÀU → TỰ RANDOM) • ⏱️ ${Math.max(0, negPhaseSeconds)}s`;
    }
    if (negPhaseSeconds <= 0) {
      clearNegotiationPhaseTimer();
      if (kind === 'ready') {
        cancelMatchOnReadyTimeout(false);
      } else if (kind === 'color') {
        if (!myPref) {
          const autoSide = Math.random() < 0.5 ? SIDE_CHESS : SIDE_XIANGQI;
          myPref = autoSide;
          if (conn && conn.open) conn.send({ type: 'pick_side', side: autoSide });
          checkNegotiationAgreement();
        }
        // If opponent still hasn't picked at 0s and we are Host, resolve sides immediately
        if (!sidesAgreed && isHost) {
          const hostSide = myPref || (Math.random() < 0.5 ? SIDE_CHESS : SIDE_XIANGQI);
          if (conn && conn.open) conn.send({ type: 'random_sides', hostSide });
          applyRandomSides(hostSide);
        }
      }
    }
  }, 1000);
}

function updateNegotiationUI() {
  if (gameMode === 'online') {
    // Once connected, hide the waiting room/matchmaking bar completely so the board gets MAXIMUM space!
    onlineBarEl.classList.toggle('hidden', onlineConnected);
  }
  if (gameMode !== 'online' || !onlineConnected) {
    clearNegotiationPhaseTimer();
    negotiationBarEl.classList.add('hidden');
    return;
  }

  const btnReady = document.getElementById('btn-online-ready');
  const negTitle = document.getElementById('neg-title-label');

  btnPickChess.classList.toggle('btn-pick-active-chess', myPref === SIDE_CHESS);
  btnPickXiangqi.classList.toggle('btn-pick-active-xiangqi', myPref === SIDE_XIANGQI);

  // Phase 1: Giant Centered Floating READY Overlay (15s -> Cancel match if not ready!)
  if (!myOnlineReady || !oppOnlineReady) {
    ensureNegotiationPhaseTimer('ready');
    negotiationBarEl.classList.remove('hidden');
    if (btnReady) {
      btnReady.classList.remove('hidden');
      btnReady.classList.toggle('is-ready', myOnlineReady);
      btnReady.textContent = myOnlineReady ? '✓ ĐÃ SẴN SÀNG (CHỜ ĐỐI THỦ...)' : '✅ SẴN SÀNG';
    }
    btnPickChess.classList.add('hidden');
    btnPickXiangqi.classList.add('hidden');
    btnPickRandom.classList.add('hidden');
    btnRenegotiate.classList.add('hidden');
    if (negTitle) negTitle.textContent = `⚔️ ĐÃ TÌM THẤY TRẬN ĐẤU! • ⏱️ ${negPhaseSeconds}s`;
    const oppTag = remoteOppName || 'Đối thủ';
    negSummaryEl.textContent = `Bạn: ${myOnlineReady ? '✅ Sẵn sàng' : '⏳ Chưa'} • ${oppTag} (GATO ${remoteOppGato}): ${oppOnlineReady ? '✅ Sẵn sàng' : '⏳ Chưa'} (Quá 15s tự hủy trận)`;
    negSummaryEl.className = 'neg-summary';
    return;
  }

  if (btnReady) btnReady.classList.add('hidden');

  // Phase 1.5: Online Ban/Pick modal is open -> hide Ready overlay so Ban/Pick is unobstructed
  if (onlineMap === 'hero' && !onlineBanPickDone) {
    clearNegotiationPhaseTimer();
    negotiationBarEl.classList.add('hidden');
    return;
  }

  // Phase 3: Match Live -> Hide overlay completely!
  if (sidesAgreed) {
    clearNegotiationPhaseTimer();
    negotiationBarEl.classList.add('hidden');
    return;
  }

  // Phase 2: Giant Centered Floating Color Pick Overlay (15s -> Auto-pick color!)
  ensureNegotiationPhaseTimer('color');
  negotiationBarEl.classList.remove('hidden');
  btnPickChess.classList.remove('hidden');
  btnPickXiangqi.classList.remove('hidden');
  btnPickRandom.classList.remove('hidden');
  btnRenegotiate.classList.add('hidden');
  if (negTitle) {
    negTitle.textContent = `🎨 CHỌN MÀU CỜ (TRÙNG MÀU → TỰ RANDOM) • ⏱️ ${negPhaseSeconds}s`;
  }

  if (myPref && oppPref && myPref === oppPref) {
    negSummaryEl.textContent = `🎲 Cả 2 cùng chọn ${sideLabel(myPref)}! Đang tự động chia màu ngẫu nhiên...`;
    negSummaryEl.className = 'neg-summary conflict';
  } else {
    negSummaryEl.textContent = `Bạn: ${sideLabel(myPref)} • Đối thủ: ${sideLabel(oppPref)}`;
    negSummaryEl.className = 'neg-summary';
  }
}

function finalizeOnlineSidesStart() {
  initGame();
  if (onlineMap === 'hero' && window.HeroArena) {
    window.HeroArena.state.enabled = true;
    window.HeroArena.resetMatchState(board, ROWS, COLS, mySide);
  }
  if (isHost && isBluffActive() && conn && conn.open) {
    conn.send({ type: 'bluff_reset', board });
  }
  updateNegotiationUI();
  render();
  startOrResetOnlineAfkTimer();
  if (!onlineBotActive && onlineIsMatchmade && remoteOppUid) {
    recordRealMatchmadePair(remoteOppUid);
  }
  if (onlineBotActive && turn !== mySide && !gameOver) {
    window.__triggerOnlineBotMove?.(1050 + Math.random() * 1150);
  }
}

function checkNegotiationAgreement() {
  if (myPref && oppPref) {
    if (myPref !== oppPref) {
      mySide = myPref;
      sidesAgreed = true;
      finalizeOnlineSidesStart();
      return;
    } else {
      // Auto-random when both players pick the same color!
      updateNegotiationUI();
      if (isHost) {
        const hostSide = Math.random() < 0.5 ? SIDE_CHESS : SIDE_XIANGQI;
        setTimeout(() => {
          if (!onlineConnected || sidesAgreed) return;
          if (conn && conn.open) conn.send({ type: 'random_sides', hostSide });
          applyRandomSides(hostSide);
        }, 550);
      }
      return;
    }
  }
  updateNegotiationUI();
  render();
  if (onlineBotActive && turn !== mySide && !gameOver) {
    window.__triggerOnlineBotMove?.(1050 + Math.random() * 1150);
  }
}

function applyRandomSides(hostSide) {
  mySide = isHost ? hostSide : (hostSide === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS);
  myPref = mySide;
  oppPref = mySide === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS;
  sidesAgreed = true;
  finalizeOnlineSidesStart();
}

function resetNegotiation() {
  myPref = null;
  oppPref = null;
  mySide = null;
  sidesAgreed = false;
  myOnlineReady = false;
  oppOnlineReady = false;
  onlineBanPickDone = false;
  initGame();
  updateNegotiationUI();
}

window.__syncOnlineHeroState = () => {
  if (gameMode === 'online' && conn && conn.open && window.HeroArena && window.HeroArena.state.enabled) {
    startOrResetOnlineAfkTimer();
    conn.send({
      type: 'hero_skill_sync',
      board,
      heroSnap: window.HeroArena.createSnapshot(),
    });
  }
};

function setupConnection(connection) {
  conn = connection;
  let openHandled = false;
  const handleConnOpen = () => {
    if (openHandled) return;
    openHandled = true;
    stopMatchmaking(false);
    unregisterPublicRoom();
    document.getElementById('lobby-created-room-box')?.classList.add('hidden');
    onlineConnected = true;
    const myGato = window.GatoProfile?.data?.gato || 1000;
    let myDisplayName = '';
    let myAvatarKey = '🌐';
    try {
      const savedProf = JSON.parse(localStorage.getItem('dtdq_profile_v1') || '{}');
      myDisplayName = savedProf.name || '';
      myAvatarKey = savedProf.avatar || '🌐';
    } catch (e) { /* ignore */ }
    conn.send({ type: 'gato_hello', gato: myGato, name: myDisplayName, avatar: myAvatarKey, uid: getMyStableClientUid(), peerId: peer?.id || '' });
    if (isHost) {
      conn.send({ type: 'variant_config', variant: gameVariant, map: onlineMap });
      conn.send({ type: 'map_config', map: onlineMap });
    }
    window.__enterArenaFromOnlineMatch?.();
    resetNegotiation();
    updateVariantLabels();
    updateMapCardsUI();
  };
  conn.on('open', handleConnOpen);
  if (conn.open) handleConnOpen();

  conn.on('data', (data) => {
    if (!data || typeof data !== 'object') return;
    if (data.type === 'gato_hello') {
      remoteOppGato = Number(data.gato) || 1000;
      remoteOppPeerId = data.peerId || null;
      remoteOppUid = typeof data.uid === 'string' ? data.uid : '';
      if (data.name && typeof data.name === 'string') remoteOppName = data.name.slice(0, 24);
      if (data.avatar && typeof data.avatar === 'string') remoteOppAvatar = data.avatar;

      // Enforce max 3 consecutive real-player matches -> 1h15m cooldown in Matchmaking!
      if (onlineIsMatchmade && !onlineBotActive && remoteOppUid && isRealOppOnCooldown(remoteOppUid)) {
        mmCooldownSkipping = true;
        if (conn && conn.open) conn.send({ type: 'mm_cooldown_skip' });
        const curVar = gameVariant;
        const curMap = onlineMap;
        setTimeout(() => {
          disconnectOnline();
          mmCooldownSkipping = false;
          document.body.classList.remove('in-arena');
          document.body.classList.add('in-lobby');
          startMatchmaking60s(curVar, curMap);
        }, 120);
        return;
      }

      updateNegotiationUI();
      window.__refreshCombatants?.();
    } else if (data.type === 'mm_cooldown_skip') {
      if (!sidesAgreed && onlineIsMatchmade && !onlineBotActive) {
        mmCooldownSkipping = true;
        const curVar = gameVariant;
        const curMap = onlineMap;
        setTimeout(() => {
          disconnectOnline();
          mmCooldownSkipping = false;
          document.body.classList.remove('in-arena');
          document.body.classList.add('in-lobby');
          startMatchmaking60s(curVar, curMap);
        }, 120);
      }
      return;
    } else if (data.type === 'ready_state') {
      oppOnlineReady = Boolean(data.ready);
      checkOnlineReadyPhase();
    } else if (data.type === 'ready_timeout') {
      cancelMatchOnReadyTimeout(true);
    } else if (data.type === 'bp_sync') {
      window.HeroArena?.handleRemoteBanPick(data);
    } else if (data.type === 'hero_skill_sync' && Array.isArray(data.board)) {
      board = data.board;
      if (data.heroSnap && window.HeroArena) {
        window.HeroArena.restoreSnapshot(data.heroSnap);
      }
      render();
    } else if (data.type === 'move') {
      executeMove(data.fromR, data.fromC, data.toR, data.toC, data.promoChoice || null, true);
    } else if (data.type === 'reset') {
      initGame();
    } else if (data.type === 'bluff_reset' && Array.isArray(data.board)) {
      initGame(data.board);
    } else if (data.type === 'pick_side') {
      oppPref = data.side;
      checkNegotiationAgreement();
    } else if (data.type === 'random_sides') {
      applyRandomSides(data.hostSide);
    } else if (data.type === 'renegotiate') {
      resetNegotiation();
    } else if (data.type === 'variant_config') {
      onlineMap = ['deathmatch', 'bluff', 'hero'].includes(data.map) ? data.map : 'classic';
      if (window.HeroArena) window.HeroArena.state.enabled = (onlineMap === 'hero');
      setVariant(data.variant, true);
    } else if (data.type === 'map_config') {
      onlineMap = ['deathmatch', 'bluff', 'hero'].includes(data.map) ? data.map : 'classic';
      if (window.HeroArena) window.HeroArena.state.enabled = (onlineMap === 'hero');
      onlineBanPickDone = false;
      initGame();
      updateMapCardsUI();
      updateDeathmatchHUD();
      updateNegotiationUI();
      window.__syncPostMatchOnlineUI?.();
      render();
    } else if (data.type === 'rematch_invite') {
      if (data.map && ['classic', 'hero', 'deathmatch', 'bluff'].includes(data.map)) {
        onlineMap = data.map;
        if (window.HeroArena) window.HeroArena.state.enabled = (onlineMap === 'hero');
      }
      window.__onIncomingRematchInvite?.(data.fromName || 'Đối thủ', onlineMap);
    } else if (data.type === 'rematch_accept') {
      window.__onRematchAccepted?.();
    } else if (data.type === 'rematch_decline') {
      window.__onRematchDeclined?.();
    } else if (data.type === 'player_forfeit') {
      stopOnlineAfkTimer();
      window.__onOpponentLeftOnline?.(data.fromName || 'Đối thủ');
    } else if (data.type === 'afk_forfeit') {
      handleOnlineAfkTimeout(data.loserSide || (mySide === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS), true);
    } else if (data.type === 'afk_ping') {
      touchOnlineAfkActivity(true);
    } else if (data.type === 'hover_select') {
      if (data.r !== null && data.c !== null) {
        oppHoverCell = { r: data.r, c: data.c };
        oppIsSelecting = true;
      } else {
        oppIsSelecting = false;
      }
      updateDeathmatchHUD();
    } else if (data.type === 'mind_read_used') {
      playSfx('mind');
      triggerFX('👁️ CẢNH BÁO TÂM MA!', 'Đối thủ vừa dùng Đọc Tâm Thuật soi ý đồ của bạn!', false);
    } else if (data.type === 'chat' && typeof data.text === 'string') {
      appendChatMessage(data.text, false);
      playSfx('move');
    }
  });

  conn.on('close', () => {
    const wasLiveMatch = gameMode === 'online' && sidesAgreed && !gameOver;
    onlineConnected = false;
    sidesAgreed = false;
    myOnlineReady = false;
    oppOnlineReady = false;
    onlineBanPickDone = false;
    updateNegotiationUI();
    updateMapCardsUI();
    updateDeathmatchHUD();
    setOnlineStatus('Đối thủ đã thoát phòng.', 'error');
    if (wasLiveMatch) {
      window.__onOpponentLeftOnline?.('Đối thủ');
    }
    render();
  });

  conn.on('error', () => {
    setOnlineStatus('Lỗi kết nối với đối thủ.', 'error');
  });
}

document.getElementById('btn-online-ready')?.addEventListener('click', () => {
  if (!onlineConnected) return;
  myOnlineReady = !myOnlineReady;
  if (conn && conn.open) {
    conn.send({ type: 'ready_state', ready: myOnlineReady });
  }
  checkOnlineReadyPhase();
});

function selectOnlineMap(mapType) {
  if (onlineConnected && !isHost) return;
  onlineMap = ['deathmatch', 'bluff', 'hero'].includes(mapType) ? mapType : 'classic';
  onlineMapDrawerOpen = false; // Tự đóng lại sau khi chọn để không bấm nhầm!
  if (window.HeroArena) {
    window.HeroArena.state.enabled = (onlineMap === 'hero');
  }
  onlineBanPickDone = false;
  if (onlineConnected && isHost && conn && conn.open) {
    conn.send({ type: 'map_config', map: onlineMap });
    if (onlineMap === 'bluff') {
      initGame();
      conn.send({ type: 'bluff_reset', board });
    }
  } else {
    initGame();
  }
  updateMapCardsUI();
  updateDeathmatchHUD();
  updateNegotiationUI();
  render();
  if (onlineBotActive && turn !== mySide && !gameOver) {
    window.__triggerOnlineBotMove?.(1050 + Math.random() * 1150);
  }
}

btnMapClassic.addEventListener('click', () => selectOnlineMap('classic'));
document.getElementById('btn-map-hero')?.addEventListener('click', () => selectOnlineMap('hero'));
btnMapDeathmatch.addEventListener('click', () => selectOnlineMap('deathmatch'));
if (btnMapBluff) btnMapBluff.addEventListener('click', () => selectOnlineMap('bluff'));

// ==================== V10.0.1: CROSS-BROWSER PUBLIC ROOMS + GHOST-PROOF UNIFIED 60s MATCHMAKING ====================
const PUBLIC_ROOMS_KEY = 'dtdq_public_rooms_v10';
const pubRoomChan = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('dtdq_public_rooms_v10') : null;
let myHostedPublicCode = null;
let myPubBeaconPeer = null;
let remotePublicRooms = [];
let lobbyRoomPrivacy = 'public'; // 'public' | 'private'

function readLocalPublicRooms() {
  try {
    const arr = JSON.parse(localStorage.getItem(PUBLIC_ROOMS_KEY) || '[]');
    if (!Array.isArray(arr)) return [];
    const now = Date.now();
    return arr.filter((r) => r && r.code && (now - (r.ts || 0)) < 180000);
  } catch (e) {
    return [];
  }
}

function writeLocalPublicRooms(list) {
  try {
    localStorage.setItem(PUBLIC_ROOMS_KEY, JSON.stringify(list));
    pubRoomChan?.postMessage({ type: 'rooms_updated' });
  } catch (e) { /* ignore */ }
}

function startPublicRoomBeacon(meta, slotIdx = 0) {
  if (typeof Peer === 'undefined' || slotIdx >= 5) return;
  if (myPubBeaconPeer) {
    try { myPubBeaconPeer.destroy(); } catch (e) { /* ignore */ }
    myPubBeaconPeer = null;
  }
  const bPeer = new Peer(`dtdq-pubslot-v10-${slotIdx}`);
  myPubBeaconPeer = bPeer;
  bPeer.on('open', () => {
    bPeer.on('connection', (c) => {
      c.on('open', () => {
        c.send({ type: 'pub_meta', meta });
        setTimeout(() => { try { c.close(); } catch (e) { /* ignore */ } }, 400);
      });
    });
  });
  bPeer.on('error', (err) => {
    if (err && err.type === 'unavailable-id' && myHostedPublicCode === meta.code) {
      startPublicRoomBeacon(meta, slotIdx + 1);
    }
  });
}

function registerPublicRoom(meta) {
  if (!meta || !meta.code) return;
  myHostedPublicCode = meta.code;
  const list = readLocalPublicRooms().filter((r) => r.code !== meta.code);
  list.unshift({ ...meta, ts: Date.now() });
  writeLocalPublicRooms(list.slice(0, 12));
  startPublicRoomBeacon(meta, 0);
  renderPublicRoomsList();
}

function unregisterPublicRoom(code = myHostedPublicCode) {
  if (myPubBeaconPeer) {
    try { myPubBeaconPeer.destroy(); } catch (e) { /* ignore */ }
    myPubBeaconPeer = null;
  }
  if (!code) return;
  const list = readLocalPublicRooms().filter((r) => r.code !== code);
  writeLocalPublicRooms(list);
  if (code === myHostedPublicCode) myHostedPublicCode = null;
  renderPublicRoomsList();
}

let pubScanBusy = false;
function scanRemotePublicRooms() {
  if (typeof Peer === 'undefined' || pubScanBusy) return;
  pubScanBusy = true;
  const found = [];
  const scanner = new Peer();
  const finish = () => {
    pubScanBusy = false;
    try { scanner.destroy(); } catch (e) { /* ignore */ }
    remotePublicRooms = found;
    renderPublicRoomsList();
  };
  const masterTimeout = setTimeout(finish, 2200);
  scanner.on('open', () => {
    for (let i = 0; i < 4; i++) {
      const c = scanner.connect(`dtdq-pubslot-v10-${i}`, { reliable: true });
      c.on('data', (d) => {
        if (d?.type === 'pub_meta' && d.meta?.code) {
          if (!found.some((x) => x.code === d.meta.code)) found.push(d.meta);
          renderPublicRoomsList();
        }
      });
    }
  });
  scanner.on('error', () => { /* ignore missing slots */ });
  setTimeout(() => { clearTimeout(masterTimeout); finish(); }, 2300);
}

const PUB_VAR_NAMES = { hybrid: '⚔️ Cờ Lai', chess: '♔ Cờ Vua', xiangqi: '帥 Cờ Tướng' };
const PUB_MAP_NAMES = { classic: '🗺️ Cổ Điển', hero: '⚡ Chiến Thần', deathmatch: '🔥 Tử Chiến', bluff: '🎭 Cờ Bịp' };

const AMBIENT_ROOM_COMBOS = [
  { variant: 'hybrid', map: 'classic' },
  { variant: 'hybrid', map: 'hero' },
  { variant: 'hybrid', map: 'deathmatch' },
  { variant: 'hybrid', map: 'bluff' },
  { variant: 'chess', map: 'classic' },
  { variant: 'chess', map: 'hero' },
  { variant: 'xiangqi', map: 'classic' },
  { variant: 'xiangqi', map: 'hero' },
];
let ambientPublicRooms = [];
let ambientRoomRotateTimer = null;

function buildAmbientRoom(usedNames, combo) {
  const myGato = window.GatoProfile?.data?.gato || 1000;
  let prof = generateFakeOnlineOpponent(myGato);
  for (let tries = 0; tries < 10 && usedNames.has(prof.name); tries++) {
    prof = generateFakeOnlineOpponent(myGato);
  }
  usedNames.add(prof.name);
  return {
    code: generateRoomCode(),
    hostName: prof.name,
    hostGato: prof.gato,
    variant: combo.variant,
    map: combo.map,
    _ambient: true,
    _profile: prof,
  };
}

function ensureAmbientPublicRooms(forceRotate = false) {
  const usedNames = new Set(ambientPublicRooms.map((r) => r.hostName));
  if (!ambientPublicRooms.length) {
    // Randomize initial open rooms between 3 and 10 (fluctuating naturally!)
    const targetCount = 3 + Math.floor(Math.random() * 8); // 3..10
    const initial = [AMBIENT_ROOM_COMBOS[1], AMBIENT_ROOM_COMBOS[0]];
    while (initial.length < targetCount) {
      initial.push(AMBIENT_ROOM_COMBOS[Math.floor(Math.random() * AMBIENT_ROOM_COMBOS.length)]);
    }
    ambientPublicRooms = initial.map((c) => buildAmbientRoom(usedNames, c));
  } else if (forceRotate) {
    // Constantly rotate hosts & drift room count naturally between 3 and 10!
    const targetCount = 3 + Math.floor(Math.random() * 8); // 3..10
    const dropCount = Math.min(ambientPublicRooms.length, 1 + Math.floor(Math.random() * 3));
    // Shuffle-drop random rooms so even top rooms change hosts continuously
    for (let i = 0; i < dropCount; i++) {
      const idx = Math.floor(Math.random() * ambientPublicRooms.length);
      ambientPublicRooms.splice(idx, 1);
    }
    while (ambientPublicRooms.length > targetCount) {
      ambientPublicRooms.pop();
    }
    const freshUsed = new Set(ambientPublicRooms.map((r) => r.hostName));
    while (ambientPublicRooms.length < targetCount) {
      const c = AMBIENT_ROOM_COMBOS[Math.floor(Math.random() * AMBIENT_ROOM_COMBOS.length)];
      // Insert at random position so list looks genuinely dynamic
      const pos = Math.floor(Math.random() * (ambientPublicRooms.length + 1));
      ambientPublicRooms.splice(pos, 0, buildAmbientRoom(freshUsed, c));
    }
  }
  if (!ambientRoomRotateTimer) {
    const scheduleNextRotate = () => {
      ambientRoomRotateTimer = setTimeout(() => {
        if (document.body.classList.contains('in-lobby') && !document.hidden) {
          ensureAmbientPublicRooms(true);
          renderPublicRoomsList();
        }
        scheduleNextRotate();
      }, 16000 + Math.random() * 14000); // auto-rotate every 16–30s
    };
    scheduleNextRotate();
  }
}

function joinAmbientPublicRoom(code) {
  const room = ambientPublicRooms.find((r) => r.code === code);
  if (!room) return false;
  unregisterPublicRoom();
  document.getElementById('lobby-created-room-box')?.classList.add('hidden');
  disconnectOnline();
  gameMode = 'online';
  document.body.classList.add('mode-online');
  setVariant(room.variant || 'hybrid', true);
  onlineMap = room.map || 'classic';
  if (window.HeroArena) window.HeroArena.state.enabled = (onlineMap === 'hero');
  isHost = true;
  onlineIsMatchmade = false;
  onlineBotActive = true;
  onlineBotProfile = room._profile || generateFakeOnlineOpponent(window.GatoProfile?.data?.gato || 1000);
  remoteOppName = onlineBotProfile.name;
  remoteOppAvatar = onlineBotProfile.avatar;
  remoteOppGato = onlineBotProfile.gato;
  // Remove joined room and replenish list cleanly
  ambientPublicRooms = ambientPublicRooms.filter((r) => r.code !== code);
  ensureAmbientPublicRooms(true);
  setupConnection(createOnlineBotConnection(onlineBotProfile));
  return true;
}

function renderPublicRoomsList() {
  const listEl = document.getElementById('lobby-public-rooms-list');
  if (!listEl) return;
  ensureAmbientPublicRooms(false);
  const merged = [...readLocalPublicRooms()];
  remotePublicRooms.forEach((r) => {
    if (r?.code && !merged.some((x) => x.code === r.code)) merged.push(r);
  });
  ambientPublicRooms.forEach((r) => {
    if (r?.code && !merged.some((x) => x.code === r.code)) merged.push(r);
  });
  if (!merged.length) {
    listEl.innerHTML = `<div class="lpr-empty">Chưa có phòng công khai nào. Hãy bấm <strong>＋ Tạo phòng</strong> để mở bàn!</div>`;
    return;
  }
  listEl.innerHTML = merged.map((r) => {
    const isMine = r.code === myHostedPublicCode;
    return `
      <div class="lpr-row">
        <div class="lpr-meta">
          <strong>${r.hostName || 'Kỳ Thủ'} (GATO ${r.hostGato || 1000}) • Mã ${r.code}</strong>
          <small>${PUB_VAR_NAMES[r.variant] || 'Cờ Lai'} • ${PUB_MAP_NAMES[r.map] || 'Cổ Điển'}</small>
        </div>
        ${isMine
          ? `<span class="lcr-priv-badge">Phòng bạn</span>`
          : `<button type="button" class="btn btn-primary btn-sm" data-join-pub-code="${r.code}" data-join-pub-var="${r.variant || 'hybrid'}" data-join-pub-map="${r.map || 'classic'}">Vào</button>`}
      </div>
    `;
  }).join('');
}

pubRoomChan?.addEventListener('message', () => renderPublicRoomsList());
window.addEventListener('storage', (e) => {
  if (e.key === PUBLIC_ROOMS_KEY) renderPublicRoomsList();
});
window.addEventListener('beforeunload', () => unregisterPublicRoom());

function formatMmClock(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function stopLobbyMatchmakingOverlay() {
  stopMatchmaking(false);
  document.getElementById('lobby-mm-overlay')?.classList.add('hidden');
}

function createOnlineBotConnection(botProfile) {
  const listeners = { open: [], data: [], close: [], error: [] };
  let isOpen = true;
  let botReadySent = false;
  let botSideSent = false;
  let botBanSent = false;
  let botPickSent = false;
  let botPickedHeroId = '';

  const emit = (ev, payload) => {
    if (!isOpen && ev !== 'close') return;
    (listeners[ev] || []).forEach((fn) => {
      try { fn(payload); } catch (e) { /* ignore */ }
    });
  };

  const resetBotRoundFlags = () => {
    botReadySent = false;
    botSideSent = false;
    botBanSent = false;
    botPickSent = false;
    botPickedHeroId = '';
  };

  const scheduleBotReady = (minMs = 1100, spanMs = 1700) => {
    if (botReadySent || !isOpen) return;
    scheduleBotTimeout(() => {
      if (!isOpen || !onlineConnected || botReadySent) return;
      botReadySent = true;
      emit('data', { type: 'ready_state', ready: true });
      if (myOnlineReady && onlineMap === 'hero' && !onlineBanPickDone) {
        scheduleBotBan();
      } else if (myOnlineReady && !sidesAgreed) {
        scheduleBotSidePick(950, 1450);
      }
    }, minMs + Math.random() * spanMs);
  };

  const scheduleBotSidePick = (minMs = 950, spanMs = 1450) => {
    if (botSideSent || !isOpen) return;
    scheduleBotTimeout(() => {
      if (!isOpen || !onlineConnected || sidesAgreed || botSideSent) return;
      botSideSent = true;
      const pick = Math.random() < 0.5 ? SIDE_CHESS : SIDE_XIANGQI;
      emit('data', { type: 'pick_side', side: pick });
    }, minMs + Math.random() * spanMs);
  };

  const scheduleBotBan = () => {
    if (botBanSent || !isOpen || !window.HeroArena) return;
    scheduleBotTimeout(() => {
      if (!isOpen || !onlineConnected || botBanSent) return;
      const st = window.HeroArena.state;
      const roster = window.HeroArena.ROSTER || [];
      const avail = roster.filter((h) => !st.bannedIds.includes(h.id));
      if (!avail.length) return;
      botBanSent = true;
      const chosen = avail[Math.floor(Math.random() * avail.length)];
      emit('data', { type: 'bp_sync', action: 'ban', heroId: chosen.id });
      if (st.draftPhase === 'pick') scheduleBotPick();
    }, 1350 + Math.random() * 1750);
  };

  const scheduleBotPick = () => {
    if (botPickSent || !isOpen || !window.HeroArena) return;
    scheduleBotTimeout(() => {
      if (!isOpen || !onlineConnected || botPickSent) return;
      const st = window.HeroArena.state;
      const roster = window.HeroArena.ROSTER || [];
      const avail = roster.filter((h) => !st.bannedIds.includes(h.id) && h.id !== st.myHeroId);
      if (!avail.length) return;
      botPickSent = true;
      const chosen = avail[Math.floor(Math.random() * avail.length)];
      botPickedHeroId = chosen.id;
      emit('data', { type: 'bp_sync', action: 'pick', heroId: chosen.id });
    }, 1450 + Math.random() * 1850);
  };

  async function runBotOnlineTurn(reqId) {
    if (!isOpen || !onlineBotActive || !onlineConnected || !sidesAgreed || gameOver) return;
    if (reqId !== onlineBotMoveReqId) return;
    const botSide = mySide === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS;
    if (turn !== botSide) return;

    // Hero Arena skill usage for bot
    if (onlineMap === 'hero' && window.HeroArena && window.HeroArena.state.enabled) {
      try {
        window.HeroArena.maybeAiCastSkill(botSide, board, ROWS, COLS, captured, render);
      } catch (e) { /* ignore */ }
    }

    const { level, softInaccuracy, maxTimeMs } = computeAdaptiveBotConfig(botSide);
    const sideNum = botSide === SIDE_CHESS ? 0 : 1;
    const recentHistory = history.slice(-16).map((h) => ({
      codes: boardToCodes(h.board),
      side: h.turn === SIDE_CHESS ? 0 : 1,
    }));

    const t0 = performance.now();
    const result = await runEngine({
      variant: gameVariant,
      board: boardToCodes(board),
      side: sideNum,
      maxDepth: level.depth,
      timeMs: Math.min(level.time, maxTimeMs || 950),
      margin: softInaccuracy > 0 ? Math.max(level.margin || 0, 140) : (level.noise || level.blunder ? level.margin : 0),
      history: recentHistory,
    });

    if (!isOpen || !onlineBotActive || reqId !== onlineBotMoveReqId || gameOver || turn !== botSide) return;
    if (!result || !result.moves || !result.moves.length) return;

    let chosen = pickMoveForLevel(result.moves, level);
    if (softInaccuracy > 0 && result.moves.length >= 2 && Math.random() < softInaccuracy) {
      const altPool = result.moves.slice(1, Math.min(3, result.moves.length));
      chosen = altPool[Math.floor(Math.random() * altPool.length)] || chosen;
    }

    // Realistic human thinking pause (0.9s - 2.9s depending on move phase)
    const baseThink = (onlineBotProfile?.moveCount || 0) < 4 ? 850 : 1150;
    const targetWait = baseThink + Math.random() * 1750;
    const elapsed = performance.now() - t0;
    if (elapsed < targetWait) await sleep(targetWait - elapsed);
    if (!isOpen || !onlineBotActive || reqId !== onlineBotMoveReqId || gameOver || turn !== botSide) return;

    if (onlineBotProfile) onlineBotProfile.moveCount = (onlineBotProfile.moveCount || 0) + 1;
    const promoChoice = decodePromoCode(chosen.promo);
    emit('data', {
      type: 'move',
      fromR: chosen.fromR,
      fromC: chosen.fromC,
      toR: chosen.toR,
      toC: chosen.toC,
      promoChoice,
    });
  }

  window.__triggerOnlineBotMove = (delayMs = 500) => {
    if (!isOpen || !onlineBotActive || !onlineConnected || !sidesAgreed || gameOver) return;
    const botSide = mySide === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS;
    if (turn !== botSide) return;
    const reqId = ++onlineBotMoveReqId;
    scheduleBotTimeout(() => runBotOnlineTurn(reqId), delayMs);
  };

  const virtualConn = {
    open: true,
    peer: 'peer-' + Math.random().toString(36).slice(2, 10),
    on(ev, fn) {
      if (!listeners[ev]) listeners[ev] = [];
      listeners[ev].push(fn);
    },
    send(msg) {
      if (!isOpen || !msg || typeof msg !== 'object') return;
      if (msg.type === 'gato_hello') {
        scheduleBotTimeout(() => {
          emit('data', {
            type: 'gato_hello',
            gato: botProfile.gato,
            name: botProfile.name,
            avatar: botProfile.avatar,
            peerId: virtualConn.peer,
          });
          scheduleBotReady(1100, 1600);
        }, 120);
      } else if (msg.type === 'ready_state' && msg.ready) {
        if (!botReadySent) scheduleBotReady(650, 1200);
        scheduleBotTimeout(() => {
          if (onlineMap === 'hero' && !onlineBanPickDone) {
            scheduleBotBan();
          } else if (myOnlineReady && oppOnlineReady && !sidesAgreed) {
            scheduleBotSidePick(900, 1400);
          }
        }, 250);
      } else if (msg.type === 'bp_sync') {
        if (msg.action === 'ban') {
          if (!botBanSent) scheduleBotBan();
          else scheduleBotPick();
        } else if (msg.action === 'pick') {
          if (!botPickSent) scheduleBotPick();
        } else if (msg.action === 'launch') {
          scheduleBotSidePick(950, 1300);
        }
      } else if (msg.type === 'pick_side') {
        if (!botSideSent) scheduleBotSidePick(800, 1300);
      } else if (msg.type === 'move') {
        scheduleBotTimeout(() => window.__triggerOnlineBotMove?.(260), 120);
      } else if (msg.type === 'rematch_invite') {
        scheduleBotTimeout(() => {
          if (!isOpen) return;
          resetBotRoundFlags();
          if (onlineBotProfile) onlineBotProfile.moveCount = 0;
          emit('data', { type: 'rematch_accept', map: onlineMap });
          scheduleBotReady(1100, 1600);
        }, 1450 + Math.random() * 1650);
      } else if (msg.type === 'renegotiate') {
        resetBotRoundFlags();
        scheduleBotReady(1000, 1500);
      } else if (msg.type === 'chat' && Math.random() < 0.35) {
        const replies = ['👍', '😄', '🔥', '👏', '⚔️'];
        const reply = replies[Math.floor(Math.random() * replies.length)];
        scheduleBotTimeout(() => emit('data', { type: 'chat', text: reply }), 1100 + Math.random() * 1400);
      }
    },
    close() {
      if (!isOpen) return;
      isOpen = false;
      virtualConn.open = false;
      clearOnlineBotTimers();
      onlineBotActive = false;
      onlineBotProfile = null;
    },
  };

  return virtualConn;
}

function startMatchmaking60s(variantKey = gameVariant, mapKey = onlineMap) {
  if (typeof Peer === 'undefined') {
    setOnlineStatus('Không tải được PeerJS (cần mạng Internet).', 'error');
    return;
  }
  if (!['classic', 'hero'].includes(mapKey)) return;

  unregisterPublicRoom();
  document.getElementById('lobby-created-room-box')?.classList.add('hidden');
  disconnectOnline();

  // Prepare engine state silently in background (stays in Lobby until match found!)
  onlineIsMatchmade = true;
  gameMode = 'online';
  document.body.classList.add('mode-online');
  setVariant(variantKey, true);
  onlineMap = mapKey;
  if (window.HeroArena) window.HeroArena.state.enabled = (onlineMap === 'hero');

  mmActive = true;
  let mmElapsed = 1;

  const myGato = window.GatoProfile?.data?.gato || 1000;
  const overlay = document.getElementById('lobby-mm-overlay');
  const pill = document.getElementById('lmm-mode-pill');
  const titleEl = document.getElementById('lmm-title');
  const timerEl = document.getElementById('lmm-timer');
  const statusEl = document.getElementById('lmm-status');
  const btnRetry = document.getElementById('btn-lmm-retry');

  if (overlay) overlay.classList.remove('hidden');
  if (pill) pill.textContent = `${PUB_VAR_NAMES[variantKey] || '⚔️ Cờ Lai'} • ${PUB_MAP_NAMES[mapKey] || '🗺️ Cổ Điển'}`;
  if (titleEl) titleEl.textContent = '⚡ ĐANG GHÉP TRẬN ONLINE...';
  if (timerEl) timerEl.textContent = '00:01';
  if (statusEl) statusEl.textContent = `Đang tìm đối thủ online gần trình nhất (GATO bạn: ${myGato})...`;
  if (btnRetry) btnRetry.classList.add('hidden');

  // Unified queue slots per (variant, map) — NO GATO distance cap so 2 browsers match immediately!
  const slots = [0, 1, 2, 3, 4, 5].map((i) => `dtdq-q10-${variantKey}-${mapKey}-s${i}`);
  let slotIdx = 0;

  const trySlot = () => {
    if (!mmActive || onlineConnected) return;
    const slotId = slots[slotIdx % slots.length];

    if (mmPeer) {
      try { mmPeer.destroy(); } catch (e) { /* ignore */ }
      mmPeer = null;
    }

    // Try claiming slotId as Host; if already occupied, connect to that live Host (with 2.5s ghost-timeout!)
    const tryHost = new Peer(slotId);
    mmPeer = tryHost;

    tryHost.on('open', () => {
      if (!mmActive) { tryHost.destroy(); return; }
      isHost = true;
      peer = tryHost;
      tryHost.on('connection', (incoming) => {
        if (!mmActive || (conn && conn.open)) { incoming.close(); return; }
        mmPeer = null;
        setupConnection(incoming);
      });
    });

    tryHost.on('error', (err) => {
      if (!mmActive || onlineConnected) return;
      if (err && err.type === 'unavailable-id') {
        try { tryHost.destroy(); } catch (e) { /* ignore */ }
        const guestPeer = new Peer();
        mmPeer = guestPeer;
        let connected = false;
        let ghostTimer = null;

        guestPeer.on('open', () => {
          if (!mmActive || onlineConnected) { guestPeer.destroy(); return; }
          isHost = false;
          peer = guestPeer;
          const outConn = guestPeer.connect(slotId, { reliable: true });
          // Start 5.5s ghost-slot timeout ONLY after guestPeer signaling is ready!
          ghostTimer = setTimeout(() => {
            if (!connected && mmActive && !onlineConnected) {
              try { guestPeer.destroy(); } catch (e) { /* ignore */ }
              slotIdx++;
              trySlot();
            }
          }, 5500);
          outConn.on('open', () => {
            connected = true;
            if (ghostTimer) clearTimeout(ghostTimer);
            mmPeer = null;
          });
          outConn.on('error', () => {
            if (!connected && mmActive && !onlineConnected) {
              if (ghostTimer) clearTimeout(ghostTimer);
              try { guestPeer.destroy(); } catch (e) { /* ignore */ }
              slotIdx++;
              trySlot();
            }
          });
          // Register setupConnection BEFORE 'open' fires so Guest NEVER misses the open event!
          setupConnection(outConn);
        });

        guestPeer.on('error', () => {
          if (!connected && mmActive && !onlineConnected) {
            if (ghostTimer) clearTimeout(ghostTimer);
            try { guestPeer.destroy(); } catch (e) { /* ignore */ }
            slotIdx++;
            trySlot();
          }
        });
      } else {
        // Transient signaling error -> retry next slot
        mmProbeTimer = setTimeout(() => { slotIdx++; trySlot(); }, 1500);
      }
    });
  };

  trySlot();

  // If no real player joins within 13–20s, wait an extra 3–7s and match with a disguised adaptive opponent!
  const botScanBase = 13 + Math.floor(Math.random() * 8); // 13..20s
  const botExtraWait = 3 + Math.floor(Math.random() * 5); // 3..7s
  const botFallbackSec = botScanBase + botExtraWait;      // 16..27s

  mmTimer = setInterval(() => {
    if (!mmActive) return;
    mmElapsed++;
    if (timerEl) timerEl.textContent = formatMmClock(mmElapsed);

    if (mmElapsed === botScanBase && !onlineConnected && statusEl) {
      statusEl.textContent = `Đang mở rộng tìm kỳ thủ gần trình GATO (${myGato})...`;
    }

    if (mmElapsed >= botFallbackSec && !onlineConnected) {
      stopMatchmaking(false);
      if (peer) {
        try { peer.destroy(); } catch (e) { /* ignore */ }
        peer = null;
      }
      isHost = true;
      onlineIsMatchmade = true;
      onlineBotActive = true;
      onlineBotProfile = generateFakeOnlineOpponent(myGato);
      remoteOppName = onlineBotProfile.name;
      remoteOppAvatar = onlineBotProfile.avatar;
      remoteOppGato = onlineBotProfile.gato;
      setupConnection(createOnlineBotConnection(onlineBotProfile));
      return;
    }

    // Every 8s, if we're waiting on a higher slot (>0), re-check s0 in case it became occupied/free
    if (mmElapsed % 8 === 0 && !onlineConnected && slotIdx > 0) {
      slotIdx = 0;
      trySlot();
    }

    if (mmElapsed >= 60) {
      stopMatchmaking(false);
      if (titleEl) titleEl.textContent = '⏱️ QUÁ 1 PHÚT CHƯA RA TRẬN!';
      if (statusEl) statusEl.textContent = 'Chưa có đối thủ khác cùng chế độ. Hãy bấm Ghép Lại hoặc Tạo Phòng!';
      if (btnRetry) btnRetry.classList.remove('hidden');
    }
  }, 1000);
}

function createLobbyRoomInline(variantKey, mapKey, privacy, hostName) {
  if (typeof Peer === 'undefined') {
    alert('Không tải được PeerJS (cần mạng Internet).');
    return;
  }
  unregisterPublicRoom();
  disconnectOnline();
  gameMode = 'online';
  document.body.classList.add('mode-online');
  setVariant(variantKey, true);
  onlineMap = mapKey;
  if (window.HeroArena) window.HeroArena.state.enabled = (onlineMap === 'hero');

  const code = generateRoomCode();
  isHost = true;

  const box = document.getElementById('lobby-created-room-box');
  const codeEl = document.getElementById('lobby-created-code');
  const privBadge = document.getElementById('lobby-created-priv-badge');
  const statusEl = document.getElementById('lobby-created-status');

  if (box) box.classList.remove('hidden');
  if (codeEl) codeEl.textContent = code;
  if (privBadge) privBadge.textContent = privacy === 'public' ? '🌍 Mọi người' : '🔒 Riêng tư';
  if (statusEl) statusEl.textContent = 'Đang mở phòng trên máy chủ...';

  peer = new Peer(PEER_PREFIX + code);
  peer.on('open', () => {
    roomCodeDisplayEl.textContent = code;
    if (statusEl) {
      statusEl.textContent = privacy === 'public'
        ? `Phòng công khai đã mở! Người chơi khác có thể thấy & vào ngay (Mã: ${code}).`
        : `Phòng riêng tư đã mở! Gửi mã ${code} cho bạn bè để vào bàn.`;
    }
    if (privacy === 'public') {
      registerPublicRoom({
        code,
        hostName: hostName || 'Kỳ Thủ',
        hostGato: window.GatoProfile?.data?.gato || 1000,
        variant: variantKey,
        map: mapKey,
      });
    }
  });

  peer.on('connection', (incoming) => {
    if (conn && conn.open) {
      incoming.close();
      return;
    }
    setupConnection(incoming);
  });

  peer.on('error', (err) => {
    if (statusEl) statusEl.textContent = `❌ Lỗi tạo phòng: ${err.type || 'không xác định'}`;
  });
}

document.getElementById('btn-online-matchmake')?.addEventListener('click', () => startMatchmaking60s(gameVariant, onlineMap));
document.getElementById('btn-cancel-matchmake')?.addEventListener('click', stopLobbyMatchmakingOverlay);
document.getElementById('btn-lmm-cancel')?.addEventListener('click', stopLobbyMatchmakingOverlay);
document.getElementById('btn-lmm-retry')?.addEventListener('click', () => startMatchmaking60s(gameVariant, onlineMap));

btnMindRead.addEventListener('click', () => {
  if (!isDeathmatchActive() || !onlineConnected || !sidesAgreed || gameOver) return;
  if (mindReadCooldown > 0 || !oppHoverCell) return;

  mindReadCooldown = 5;
  mindRevealedCell = { ...oppHoverCell };
  playSfx('mind');
  const p = board[mindRevealedCell.r][mindRevealedCell.c];
  const pName = p ? `${PIECE_META[p.type].symbol} ${PIECE_META[p.type].name}` : formatCoord(mindRevealedCell.r, mindRevealedCell.c);
  triggerFX('👁️ THẤU THỊ TÂM MA!', `Đối thủ vừa chạm vào: ${pName} (${formatCoord(mindRevealedCell.r, mindRevealedCell.c)})`, false);

  if (conn && conn.open) {
    conn.send({ type: 'mind_read_used' });
  }
  render();

  if (mindRevealTimer) clearTimeout(mindRevealTimer);
  mindRevealTimer = setTimeout(() => {
    mindRevealedCell = null;
    mindRevealTimer = null;
    render();
  }, 3000);
});

function toggleSound() {
  soundEnabled = !soundEnabled;
  const icon = soundEnabled ? '🔊' : '🔇';
  if (btnSound) {
    btnSound.textContent = soundEnabled ? 'ĐANG BẬT 🔊' : 'ĐÃ TẮT 🔇';
    btnSound.classList.toggle('active', soundEnabled);
  }
  const p5SoundBtn = document.getElementById('p5-btn-sound-toggle');
  if (p5SoundBtn) {
    p5SoundBtn.textContent = soundEnabled ? 'ĐANG BẬT 🔊' : 'ĐÃ TẮT 🔇';
    p5SoundBtn.classList.toggle('active', soundEnabled);
  }
  if (btnFsSound) btnFsSound.textContent = icon;
}

btnSound.addEventListener('click', toggleSound);
if (btnFsSound) btnFsSound.addEventListener('click', toggleSound);
if (btnFullscreen) btnFullscreen.addEventListener('click', () => toggleFullscreen());
if (btnFsExit) btnFsExit.addEventListener('click', () => toggleFullscreen(false));
if (btnExitFullscreen) btnExitFullscreen.addEventListener('click', () => toggleFullscreen(false));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && isFullscreen) toggleFullscreen(false);
});

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

btnCreateRoom.addEventListener('click', () => {
  if (typeof Peer === 'undefined') {
    setOnlineStatus('Không tải được thư viện PeerJS (cần mạng Internet).', 'error');
    return;
  }
  disconnectOnline();
  const code = generateRoomCode();
  isHost = true;
  setOnlineStatus('Đang tạo phòng...');

  peer = new Peer(PEER_PREFIX + code);
  peer.on('open', () => {
    roomCodeDisplayEl.textContent = code;
    roomInfoEl.classList.remove('hidden');
    setOnlineStatus(`Đang chờ đối thủ vào mã ${code}...`);
  });

  peer.on('connection', (incoming) => {
    if (conn && conn.open) {
      incoming.close();
      return;
    }
    setupConnection(incoming);
  });

  peer.on('error', (err) => {
    setOnlineStatus(`Lỗi phòng chờ: ${err.type || 'không xác định'}`, 'error');
  });
});

btnCopyRoom.addEventListener('click', () => {
  const code = roomCodeDisplayEl.textContent;
  const shareText = window.location.protocol.startsWith('http')
    ? `${window.location.origin}${window.location.pathname}?room=${code}`
    : code;
  navigator.clipboard?.writeText(shareText).then(() => {
    const old = btnCopyRoom.textContent;
    btnCopyRoom.textContent = '✓ Đã copy';
    setTimeout(() => { btnCopyRoom.textContent = old; }, 1500);
  });
});

function joinRoomByCode(rawCode) {
  if (typeof Peer === 'undefined') {
    setOnlineStatus('Không tải được thư viện PeerJS (cần mạng Internet).', 'error');
    return;
  }
  const code = rawCode.trim().toUpperCase();
  if (!code) return;

  disconnectOnline();
  isHost = false;
  setOnlineStatus(`Đang vào phòng ${code}...`);

  peer = new Peer();
  peer.on('open', () => {
    const connection = peer.connect(PEER_PREFIX + code, { reliable: true });
    setupConnection(connection);
  });

  peer.on('error', (err) => {
    setOnlineStatus(`Không tìm thấy phòng ${code} (${err.type || 'lỗi'}).`, 'error');
  });
}

btnJoinRoom.addEventListener('click', () => joinRoomByCode(inputRoomCode.value));
inputRoomCode.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') joinRoomByCode(inputRoomCode.value);
});

function pickMySide(side) {
  if (!onlineConnected || sidesAgreed) return;
  myPref = side;
  if (conn && conn.open) {
    conn.send({ type: 'pick_side', side });
  }
  checkNegotiationAgreement();
}

btnPickChess.addEventListener('click', () => pickMySide(SIDE_CHESS));
btnPickXiangqi.addEventListener('click', () => pickMySide(SIDE_XIANGQI));

btnPickRandom.addEventListener('click', () => {
  if (!onlineConnected || sidesAgreed) return;
  const hostSide = Math.random() < 0.5 ? SIDE_CHESS : SIDE_XIANGQI;
  if (conn && conn.open) {
    conn.send({ type: 'random_sides', hostSide });
  }
  applyRandomSides(hostSide);
});

btnRenegotiate.addEventListener('click', () => {
  if (!onlineConnected) return;
  if (conn && conn.open) {
    conn.send({ type: 'renegotiate' });
  }
  resetNegotiation();
});

btnRules.addEventListener('click', () => rulesModal.classList.remove('hidden'));
btnCloseRules.addEventListener('click', () => rulesModal.classList.add('hidden'));
rulesModal.addEventListener('click', (e) => {
  if (e.target === rulesModal) rulesModal.classList.add('hidden');
});

initGame();

// Auto-join if ?room=CODE is present in URL
const urlRoom = new URLSearchParams(window.location.search).get('room');
if (urlRoom) {
  setMode('online');
  inputRoomCode.value = urlRoom.toUpperCase();
  joinRoomByCode(urlRoom);
}

// --- Kiểm tra cập nhật phiên bản ---
function compareVersions(a, b) {
  const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

function showUpdateBanner(message, downloadUrl = '') {
  const bannerEl = document.getElementById('update-banner');
  const textEl = document.getElementById('update-text');
  const linkEl = document.getElementById('update-link');
  const dismissBtn = document.getElementById('btn-dismiss-update');
  if (!bannerEl || !textEl) return;

  textEl.textContent = message;
  if (downloadUrl) {
    linkEl.href = downloadUrl;
    linkEl.classList.remove('hidden');
  } else {
    linkEl.classList.add('hidden');
  }
  dismissBtn.onclick = () => bannerEl.classList.add('hidden');
  bannerEl.classList.remove('hidden');
}

async function checkForUpdates(manual = false) {
  const versionLabelEl = document.getElementById('app-version-label');
  const btnCheckUpdate = document.getElementById('btn-check-update');
  if (btnCheckUpdate && !btnCheckUpdate.dataset.bound) {
    btnCheckUpdate.dataset.bound = '1';
    btnCheckUpdate.addEventListener('click', () => checkForUpdates(true));
  }
  if (versionLabelEl && !versionLabelEl.dataset.bound) {
    versionLabelEl.dataset.bound = '1';
    versionLabelEl.style.cursor = 'pointer';
    versionLabelEl.style.textDecoration = 'underline';
    versionLabelEl.title = 'Bấm để kiểm tra bản cập nhật mới';
    versionLabelEl.addEventListener('click', () => checkForUpdates(true));
  }
  if (versionLabelEl) {
    versionLabelEl.textContent = manual ? `v${APP_VERSION} (đang kiểm tra...)` : `v${APP_VERSION}`;
  }
  if (manual) {
    showUpdateBanner('⏳ Đang kiểm tra phiên bản mới từ GitHub...');
  }

  const manifestUrl = UPDATE_MANIFEST_URL || (window.location.protocol.startsWith('http') ? 'version.json' : '');
  if (!manifestUrl) return;

  try {
    const res = await fetch(`${manifestUrl}${manifestUrl.includes('?') ? '&' : '?'}t=${Date.now()}`);
    if (!res.ok) {
      if (manual) {
        if (versionLabelEl) versionLabelEl.textContent = `v${APP_VERSION}`;
        showUpdateBanner(`❌ Không đọc được version.json (lỗi HTTP ${res.status}). Kiểm tra xem repo GitHub đã để Public và đúng tên nhánh/file chưa.`);
      }
      return;
    }
    const data = await res.json();
    if (!data || !data.version) {
      if (manual) {
        if (versionLabelEl) versionLabelEl.textContent = `v${APP_VERSION}`;
        showUpdateBanner('❌ File version.json trên GitHub bị thiếu trường "version".');
      }
      return;
    }

    if (compareVersions(data.version, APP_VERSION) > 0) {
      showUpdateBanner(
        `🔔 Đã có phiên bản mới v${data.version}${data.notes ? ': ' + data.notes : ''}`,
        data.downloadUrl || ''
      );
      if (versionLabelEl) versionLabelEl.textContent = `v${APP_VERSION} → có v${data.version}!`;
    } else if (manual) {
      if (versionLabelEl) versionLabelEl.textContent = `v${APP_VERSION}`;
      showUpdateBanner(`✅ Bạn đang dùng bản mới nhất (máy: v${APP_VERSION} • GitHub hiện đang trả về: v${data.version}). Nếu bạn vừa sửa GitHub, chờ 1–3 phút để GitHub Raw hết cache nhé!`);
    }
  } catch (e) {
    if (manual) {
      if (versionLabelEl) versionLabelEl.textContent = `v${APP_VERSION}`;
      showUpdateBanner(`❌ Không kiểm tra được (${e.message || 'mất mạng hoặc sai cú pháp JSON'}).`);
    }
  }
}

checkForUpdates(false);

// ===================== Bảng Tổng Hợp Dữ Liệu & Gửi Về Máy Chủ =====================
const btnReport = document.getElementById('btn-report');
const reportModal = document.getElementById('report-modal');
const btnCloseReport = document.getElementById('btn-close-report');
const reportStatsEl = document.getElementById('report-stats');
const reportTbodyEl = document.getElementById('report-tbody');
const inputReportNote = document.getElementById('input-report-note');
const inputWebhookUrl = document.getElementById('input-webhook-url');
const btnSaveWebhook = document.getElementById('btn-save-webhook');
const btnSendReport = document.getElementById('btn-send-report');
const btnCopyReport = document.getElementById('btn-copy-report');
const btnDownloadReport = document.getElementById('btn-download-report');
const btnClearReports = document.getElementById('btn-clear-reports');
const reportStatusEl = document.getElementById('report-status');

let matchReports = [];
try {
  const raw = lsGet('dtdq_match_reports', '[]');
  const parsed = JSON.parse(raw);
  if (Array.isArray(parsed)) matchReports = parsed;
} catch (e) { /* ignore */ }

let webhookUrl = lsGet('dtdq_webhook_url', DEFAULT_WEBHOOK_URL) || DEFAULT_WEBHOOK_URL;
if (inputWebhookUrl) inputWebhookUrl.value = webhookUrl;

function saveMatchReports() {
  if (matchReports.length > 100) matchReports = matchReports.slice(-100);
  lsSet('dtdq_match_reports', JSON.stringify(matchReports));
}

function recordMatchReportEntry() {
  const { cScore, xScore } = calcMaterial();
  const vName = gameVariant === 'chess' ? 'Cờ Vua' : gameVariant === 'xiangqi' ? 'Cờ Tướng' : 'Cờ Lai';
  const entry = {
    time: new Date().toLocaleString('vi-VN'),
    variant: vName,
    mode: gameMode,
    winner: gameResult === 'draw' ? 'Hòa' : sideShortName(gameResult),
    winnerSide: gameResult,
    plies: history.length,
    scoreDiff: `${xScore.toFixed(1)} vs ${cScore.toFixed(1)}`,
    geminiNote: '',
  };
  matchReports.push(entry);
  saveMatchReports();
  return entry;
}

function setReportStatus(msg, state = '') {
  if (!reportStatusEl) return;
  reportStatusEl.textContent = msg;
  reportStatusEl.className = `online-status ${state}`.trim();
}

function computeReportSummary() {
  const total = matchReports.length;
  const xWins = matchReports.filter((r) => r.winnerSide === SIDE_XIANGQI).length;
  const cWins = matchReports.filter((r) => r.winnerSide === SIDE_CHESS).length;
  const draws = matchReports.filter((r) => r.winnerSide === 'draw').length;
  const avgPlies = total ? Math.round(matchReports.reduce((s, r) => s + (r.plies || 0), 0) / total) : 0;
  return { total, xWins, cWins, draws, avgPlies };
}

function renderReportModal() {
  if (!reportStatsEl || !reportTbodyEl) return;
  const st = computeReportSummary();
  const xPct = st.total ? ((st.xWins / st.total) * 100).toFixed(0) : 0;
  const cPct = st.total ? ((st.cWins / st.total) * 100).toFixed(0) : 0;

  reportStatsEl.innerHTML = `
    <div class="report-stat-box"><div class="stat-k">Tổng số ván</div><div class="stat-v">${st.total}</div></div>
    <div class="report-stat-box"><div class="stat-k xiangqi-text">Đỏ / Đen (Trên)</div><div class="stat-v xiangqi-text">${st.xWins} (${xPct}%)</div></div>
    <div class="report-stat-box"><div class="stat-k chess-text">Trắng / Đỏ (Dưới)</div><div class="stat-v chess-text">${st.cWins} (${cPct}%)</div></div>
    <div class="report-stat-box"><div class="stat-k">Hòa • TB nước</div><div class="stat-v">${st.draws} • ${st.avgPlies}</div></div>
  `;

  reportTbodyEl.innerHTML = '';
  if (matchReports.length === 0) {
    reportTbodyEl.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#9aa4b8;padding:16px">Chưa có ván nào hoàn thành. Hãy đánh (hoặc cho AI vs AI tự đánh) để thu thập dữ liệu!</td></tr>';
    return;
  }

  [...matchReports].reverse().forEach((r, idx) => {
    const tr = document.createElement('tr');
    const num = matchReports.length - idx;
    tr.innerHTML = `
      <td>#${num}</td>
      <td>${r.variant} (${r.mode})</td>
      <td><strong>${r.winner}</strong></td>
      <td>${r.plies}</td>
      <td style="white-space:pre-line">${r.geminiNote || '<span style="color:#657086">—</span>'}</td>
    `;
    reportTbodyEl.appendChild(tr);
  });
}

function buildPlainReportText() {
  const st = computeReportSummary();
  const note = (inputReportNote?.value || '').trim();
  const lines = [
    `=== BÁO CÁO CÂN BẰNG ĐÔNG TÂY ĐỐI QUYẾT (v${APP_VERSION}) ===`,
    `Tổng ván: ${st.total} | Trên (Đỏ/Đen) thắng: ${st.xWins} | Dưới (Trắng/Đỏ) thắng: ${st.cWins} | Hòa: ${st.draws} | TB nước: ${st.avgPlies}`,
    `Tỉ số hiện tại: ${scoreboard.xiangqi} - ${scoreboard.draw} - ${scoreboard.chess}`,
  ];
  if (note) lines.push(`Góp ý thêm: ${note}`);
  lines.push('--- Chi tiết gần nhất ---');
  matchReports.slice(-15).forEach((r, i) => {
    lines.push(`${i + 1}. [${r.variant}/${r.mode}] Thắng: ${r.winner} (${r.plies} nước, còn ${r.scoreDiff})${r.geminiNote ? ' | AI: ' + r.geminiNote.replace(/\n+/g, ' ') : ''}`);
  });
  return lines.join('\n');
}

// --- Chat tự do phòng Online ---
const chatMessagesEl = document.getElementById('chat-messages');
const inputChatEl = document.getElementById('input-chat');
const btnSendChat = document.getElementById('btn-send-chat');

function clearOnlineChat() {
  if (!chatMessagesEl) return;
  chatMessagesEl.innerHTML = '<div class="chat-empty">Kết nối phòng để trò chuyện với đối thủ...</div>';
}

function appendChatMessage(rawText, isMe) {
  if (!chatMessagesEl) return;
  const text = String(rawText || '').trim().slice(0, 160);
  if (!text) return;
  const emptyEl = chatMessagesEl.querySelector('.chat-empty');
  if (emptyEl) emptyEl.remove();

  const wrap = document.createElement('div');
  wrap.className = `chat-msg ${isMe ? 'me' : 'opp'}`;

  const sender = document.createElement('div');
  sender.className = 'chat-sender';
  sender.textContent = isMe ? 'Bạn' : 'Đối thủ';

  const body = document.createElement('div');
  body.textContent = text;

  wrap.appendChild(sender);
  wrap.appendChild(body);
  chatMessagesEl.appendChild(wrap);
  chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

function sendOnlineChat(customText = null) {
  const text = (customText !== null ? customText : inputChatEl?.value || '').trim();
  if (!text) return;
  if (!onlineConnected || !conn || !conn.open) {
    appendChatMessage('(Chưa kết nối đối thủ trong phòng)', true);
    return;
  }
  conn.send({ type: 'chat', text });
  appendChatMessage(text, true);
  if (customText === null && inputChatEl) inputChatEl.value = '';
}

if (btnSendChat) btnSendChat.addEventListener('click', () => sendOnlineChat());
if (inputChatEl) {
  inputChatEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendOnlineChat();
  });
}
document.querySelectorAll('.chat-quick-btn').forEach((btn) => {
  btn.addEventListener('click', () => sendOnlineChat(btn.dataset.msg || btn.textContent));
});

if (btnReport) {
  btnReport.addEventListener('click', () => {
    renderReportModal();
    setReportStatus('');
    reportModal.classList.remove('hidden');
  });
}
if (btnCloseReport) btnCloseReport.addEventListener('click', () => reportModal.classList.add('hidden'));
if (reportModal) {
  reportModal.addEventListener('click', (e) => {
    if (e.target === reportModal) reportModal.classList.add('hidden');
  });
}

if (btnSaveWebhook) {
  btnSaveWebhook.addEventListener('click', () => {
    webhookUrl = (inputWebhookUrl.value || '').trim();
    lsSet('dtdq_webhook_url', webhookUrl);
    setReportStatus(webhookUrl ? 'Đã lưu link máy chủ!' : 'Đã xoá link máy chủ.', webhookUrl ? 'connected' : '');
  });
}

if (btnCopyReport) {
  btnCopyReport.addEventListener('click', () => {
    navigator.clipboard?.writeText(buildPlainReportText()).then(() => {
      setReportStatus('Đã copy toàn bộ báo cáo vào clipboard!', 'connected');
    });
  });
}

if (btnDownloadReport) {
  btnDownloadReport.addEventListener('click', () => {
    const blob = new Blob([buildPlainReportText()], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `bao-cao-co-lai-v${APP_VERSION}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
    setReportStatus('Đã tải file báo cáo .txt!', 'connected');
  });
}

if (btnClearReports) {
  btnClearReports.addEventListener('click', () => {
    matchReports = [];
    saveMatchReports();
    renderReportModal();
    setReportStatus('Đã xoá nhật ký tổng hợp.');
  });
}

if (btnSendReport) {
  btnSendReport.addEventListener('click', async () => {
    const url = (inputWebhookUrl?.value || '').trim() || webhookUrl;
    if (!url) {
      setReportStatus('Chưa có link máy chủ! Hãy dán Discord Webhook / Formspree vào ô trên.', 'error');
      return;
    }
    const textReport = buildPlainReportText();
    const isDiscord = url.includes('discord.com/api/webhooks') || url.includes('discordapp.com/api/webhooks');
    const payload = isDiscord
      ? { content: textReport.slice(0, 1950) }
      : {
          version: APP_VERSION,
          summary: computeReportSummary(),
          scoreboard,
          note: (inputReportNote?.value || '').trim(),
          reports: matchReports.slice(-20),
          text: textReport,
        };

    setReportStatus('Đang gửi báo cáo về máy chủ...');
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setReportStatus('✅ Đã gửi báo cáo về máy chủ thành công!', 'connected');
      } else {
        setReportStatus(`❌ Máy chủ trả về lỗi HTTP ${res.status}.`, 'error');
      }
    } catch (e) {
      setReportStatus('❌ Không gửi được (kiểm tra mạng hoặc CORS của máy chủ nhận).', 'error');
    }
  });
}

// ===================== V5.1.0: SẢNH KỲ ĐẠO, CÁ NHÂN HÓA & HIỆU ỨNG CHIẾN TRƯỜNG =====================
// ===================== DEMO LOGIC: SẢNH 3 BƯỚC & CÁ NHÂN HÓA KỲ THỦ =====================
(() => {
  'use strict';

  const PROFILE_KEY = 'dtdq_user_profile_v1';

  const SKIN_NAMES = {
    wood: '🪵 Cổ Điển Đông Tây',
    sakura: '🌸 Anh Đào Huyền Dạ',
    galaxy: '🌌 Tinh Vân Thiên Hà',
    aurora: '❄️ Cực Quang Băng Giá',
    volcano: '🔥 Xích Long Dung Nham',
    jade: '🌿 Tiên Cảnh Ngọc Bích',
  };

  const SKIN_DEFAULT_SPACE_FX = {
    wood: 'spirit',
    sakura: 'sakura',
    galaxy: 'meteor',
    aurora: 'snow',
    volcano: 'ember',
    jade: 'spirit',
  };

  const VARIANT_META = {
    hybrid: { title: '⚔️ Cờ Lai Đông Tây', short: 'Cờ Lai 9×10' },
    chess: { title: '♔ Cờ Vua Cổ Điển', short: 'Cờ Vua 8×8' },
    xiangqi: { title: '帥 Cờ Tướng Truyền Thống', short: 'Cờ Tướng 9×10' },
    chess4p: { title: '👑 Cờ Vua 4 Người', short: 'Cờ Vua 4P (14×14)' },
  };

  const MODE_META = {
    ai: { title: '🤖 Đấu Với Máy', pill: '🤖 Đấu Máy' },
    online: { title: '🌐 Solo Online', pill: '🌐 Phòng Online' },
    pvp: { title: '👥 2 Người Chung Máy', pill: '👥 2 Người' },
    aivai: { title: '⚡ Máy Đấu Máy', pill: '⚡ AI vs AI' },
  };

  const HERO_AVATARS = {
    lubu:        { name: 'Lữ Bố',      src: 'assets/avatars/lubu.jpg' },
    wukong:      { name: 'Ngộ Không',  src: 'assets/avatars/wukong.jpg' },
    shadow:      { name: 'Ảnh Sư',     src: 'assets/avatars/shadow.jpg' },
    valkyrie:    { name: 'Kiếm Vương', src: 'assets/avatars/valkyrie.jpg' },
    ronin:       { name: 'Lãng Khách', src: 'assets/avatars/ronin.jpg' },
    cultivator:  { name: 'Tiên Tôn',   src: 'assets/avatars/cultivator.jpg' },
    empress:     { name: 'Hỏa Đế',     src: 'assets/avatars/empress.jpg' },
    dragonlord:  { name: 'Hắc Long',   src: 'assets/avatars/dragonlord.jpg' },
    frostqueen:  { name: 'Băng Hoàng', src: 'assets/avatars/frostqueen.jpg' },
    thunderlord: { name: 'Lôi Thần',   src: 'assets/avatars/thunderlord.jpg' },
    archmage:    { name: 'Thời Không', src: 'assets/avatars/archmage.jpg' },
    paladin:     { name: 'Thánh Kỵ Sĩ',src: 'assets/avatars/paladin.jpg' },
    vampire:     { name: 'Huyết Ma',   src: 'assets/avatars/vampire.jpg' },
    healer:      { name: 'Dược Sư',    src: 'assets/avatars/healer.jpg' },
    berserker:   { name: 'Cuồng Chiến',src: 'assets/avatars/berserker.jpg' },
    venom:       { name: 'Độc Sư',     src: 'assets/avatars/venom.jpg' },
  };

  const LEGACY_EMOJI_TO_HERO = {
    '🐉': 'lubu',
    '🦅': 'wukong',
    '⚔️': 'ronin',
    '👑': 'valkyrie',
    '🦊': 'shadow',
    '⚡': 'cultivator',
    '🔥': 'empress',
    '🌙': 'dragonlord',
  };

  // Load or initialize Personalized Profile
  function loadProfile() {
    const fallback = {
      name: 'Kỳ Thủ Đông Tây',
      avatar: 'lubu',
      avatarImg: '',     // Custom uploaded DataURL (160x160 compressed JPEG)
      prefSide: 'chess', // 'chess' | 'xiangqi'
      skin: 'wood',      // 'wood' | 'sakura' | 'galaxy' | 'aurora' | 'volcano' | 'jade'
      spaceFx: 'spirit', // 'spirit' | 'sakura' | 'meteor' | 'snow' | 'ember' | 'off'
      cursorFx: 'gold',  // 'gold' | 'thunder' | 'fire' | 'off'
      showTips: false,
      guestName: 'Kỳ Thủ Khách',
    };
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      const merged = { ...fallback, ...parsed };
      if (merged.skin === 'obsidian') merged.skin = 'galaxy';
      if (merged.skin === 'royal') merged.skin = 'volcano';
      if (!SKIN_NAMES[merged.skin]) merged.skin = 'wood';
      if (!['spirit', 'sakura', 'meteor', 'snow', 'ember', 'off'].includes(merged.spaceFx)) {
        merged.spaceFx = SKIN_DEFAULT_SPACE_FX[merged.skin] || 'spirit';
      }
      if (LEGACY_EMOJI_TO_HERO[merged.avatar]) {
        merged.avatar = LEGACY_EMOJI_TO_HERO[merged.avatar];
      }
      if (!HERO_AVATARS[merged.avatar]) merged.avatar = 'lubu';
      return merged;
    } catch (e) {
      return fallback;
    }
  }

  function saveProfile() {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch (e) { /* ignore */ }
  }

  let profile = loadProfile();

  // Wizard State
  let wizVariant = 'hybrid';
  let wizMode = 'ai';
  let wizSide = profile.prefSide || 'chess';
  let wizMap = 'hero';
  let wizAiMap = 'hero';
  let hasActiveSession = false;

  // DOM References
  const body = document.body;
  const profileAvatarDisplay = document.getElementById('profile-avatar-display');
  const profileNameDisplay = document.getElementById('profile-name-display');
  const profileTitleDisplay = document.getElementById('profile-title-display');
  const profileSkinLabel = document.getElementById('profile-skin-label');
  const pStatMatches = document.getElementById('p-stat-matches');
  const pStatWinrate = document.getElementById('p-stat-winrate');
  const pStatScore = document.getElementById('p-stat-score');

  const lobbyVariantList = document.getElementById('lobby-variant-list');
  const lobbyModeList = document.getElementById('lobby-mode-list');
  const lobby4pModeBox = document.getElementById('lobby-4p-mode-box');
  const step2Subtitle = document.getElementById('step2-subtitle');
  const step3Subtitle = document.getElementById('step3-subtitle');

  const setupAi = document.getElementById('setup-ai');
  const setupOnline = document.getElementById('setup-online');
  const setupPvp = document.getElementById('setup-pvp');
  const setupAivai = document.getElementById('setup-aivai');
  const setup4p = document.getElementById('setup-4p');

  const lobbySidePicks = document.getElementById('lobby-side-picks');
  const lobbyAiLevel = document.getElementById('lobby-ai-level');
  const lobbyAiDesc = document.getElementById('lobby-ai-desc');
  const lobbyAiRed = document.getElementById('lobby-ai-red');
  const lobbyAiWhite = document.getElementById('lobby-ai-white');
  const lobbyAiSpeed = document.getElementById('lobby-ai-speed');
  const lobbyMapPicks = document.getElementById('lobby-map-picks');
  const lobbyRoomCode = document.getElementById('lobby-room-code');
  const lobby4pCode = document.getElementById('lobby-4p-code');
  const lobbyP1Name = document.getElementById('lobby-p1-name');
  const lobbyP2Name = document.getElementById('lobby-p2-name');
  const pvpFirstTurnHint = document.getElementById('pvp-first-turn-hint');
  const setup4pPlayerPreview = document.getElementById('setup-4p-player-preview');
  const lobbySkinDots = document.getElementById('lobby-skin-dots');

  const launchSummaryText = document.getElementById('launch-summary-text');
  const btnEnterArena = document.getElementById('btn-enter-arena');
  const btnResumeArena = document.getElementById('btn-resume-arena');
  const btnBackLobby = document.getElementById('btn-back-lobby');

  const arenaMatchTitle = document.getElementById('arena-match-title');
  const arenaMatchSub = document.getElementById('arena-match-sub');
  const tipsDetails = document.getElementById('tips-details');

  // Combatants in Arena
  const combatantTop = document.getElementById('combatant-top');
  const combatantBottom = document.getElementById('combatant-bottom');
  const topPlayerAvatar = document.getElementById('top-player-avatar');
  const topPlayerName = document.getElementById('top-player-name');
  const topPlayerRole = document.getElementById('top-player-role');
  const bottomPlayerAvatar = document.getElementById('bottom-player-avatar');
  const bottomPlayerName = document.getElementById('bottom-player-name');
  const bottomPlayerRole = document.getElementById('bottom-player-role');
  const stripTopTag = document.getElementById('strip-top-tag');
  const stripBottomTag = document.getElementById('strip-bottom-tag');

  // Customize & Settings Modals
  const customizeModal = document.getElementById('customize-modal');
  const settingsModal = document.getElementById('settings-modal');
  const inputPlayerName = document.getElementById('input-player-name');
  const avatarPickerGrid = document.getElementById('avatar-picker-grid');
  const custPrefSide = document.getElementById('cust-pref-side');
  const modalSkinCards = document.getElementById('modal-skin-cards');
  const chkShowTips = document.getElementById('chk-show-tips');

  // Compute Player Rank Title & Stats from existing localStorage records
  function computePlayerStats() {
    let reports = [];
    let sb = { xiangqi: 0, chess: 0, draw: 0 };
    try {
      reports = JSON.parse(localStorage.getItem('dtdq_match_reports') || '[]');
      if (!Array.isArray(reports)) reports = [];
    } catch (e) { /* ignore */ }
    try {
      sb = { ...sb, ...JSON.parse(localStorage.getItem('dtdq_scoreboard') || '{}') };
    } catch (e) { /* ignore */ }

    const totalMatches = Math.max(reports.length, (sb.xiangqi || 0) + (sb.chess || 0) + (sb.draw || 0));
    const totalWins = (sb.xiangqi || 0) + (sb.chess || 0);
    const favSideWins = profile.prefSide === 'xiangqi' ? (sb.xiangqi || 0) : (sb.chess || 0);
    const winRate = totalMatches > 0 ? Math.round((favSideWins / totalMatches) * 100) : null;

    let rank = '🏅 Tân Thủ Nhập Môn';
    if (totalWins >= 30) rank = '👑 Đạp Thiên Kỳ Thánh';
    else if (totalWins >= 15) rank = '⚔️ Đông Tây Kỳ Vương';
    else if (totalWins >= 5) rank = '🔥 Kỳ Tài Xuất Chúng';
    else if (totalMatches >= 1) rank = '⚡ Kỳ Sĩ Nhập Trận';

    return { totalMatches, winRate, sb, rank };
  }

  // Sync AI Select Options from game.js's #sel-ai-level into Lobby Selects
  function syncAISelectsFromEngine() {
    const realSel = document.getElementById('sel-ai-level');
    const realDesc = document.getElementById('ai-level-desc');
    if (!realSel || !lobbyAiLevel) return;

    const html = realSel.innerHTML;
    lobbyAiLevel.innerHTML = html;
    lobbyAiRed.innerHTML = html;
    lobbyAiWhite.innerHTML = html;

    lobbyAiLevel.value = realSel.value;
    const realRed = document.getElementById('sel-ai-red');
    const realWhite = document.getElementById('sel-ai-white');
    if (realRed) lobbyAiRed.value = realRed.value;
    if (realWhite) lobbyAiWhite.value = realWhite.value;
    if (realDesc) lobbyAiDesc.textContent = realDesc.textContent;
  }

  // Helper: render custom uploaded image, Hero Champion Portrait, or fallback emoji cleanly
  function renderAvatarEl(el, avatarKey, imgDataUrl = '') {
    if (!el) return;
    if (imgDataUrl) {
      el.innerHTML = `<img class="avatar-img-fit" src="${imgDataUrl}" alt="Avatar" />`;
    } else if (HERO_AVATARS[avatarKey]) {
      const hero = HERO_AVATARS[avatarKey];
      el.innerHTML = `<img class="avatar-img-fit" src="${hero.src}" alt="${hero.name}" />`;
    } else {
      el.textContent = avatarKey || '⚔️';
    }
  }

  // Helper: auto center-crop & compress uploaded avatar image to 160x160 JPEG (~12KB) for localStorage
  function compressAvatarFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('Vui lòng chọn tệp ảnh hợp lệ (JPG, PNG, WebP).'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Ảnh bị lỗi hoặc không hỗ trợ.'));
        img.onload = () => {
          const size = 160;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // Apply Skin, Space FX & Profile across Lobby and Arena
  function applyProfileUI() {
    body.setAttribute('data-board-skin', profile.skin);
    body.setAttribute('data-space-fx', profile.spaceFx || 'spirit');
    body.setAttribute('data-cursor-fx', profile.cursorFx || 'gold');

    const st = computePlayerStats();
    renderAvatarEl(profileAvatarDisplay, profile.avatar, profile.avatarImg);
    profileNameDisplay.textContent = profile.name;
    profileTitleDisplay.textContent = st.rank;

    const sideText = profile.prefSide === 'xiangqi' ? '帥 Cờ Tướng' : '♔ Cờ Vua';
    profileSkinLabel.textContent = `Bàn cờ: ${SKIN_NAMES[profile.skin] || SKIN_NAMES.wood} • Phe tủ: ${sideText}`;

    pStatMatches.textContent = String(st.totalMatches);
    pStatWinrate.textContent = st.winRate !== null ? `${st.winRate}%` : '—';
    pStatScore.textContent = `${st.sb.xiangqi || 0} - ${st.sb.chess || 0}`;
    if (window.GatoProfile) window.GatoProfile.renderGatoProfileUI();

    if (lobbyP1Name && !lobbyP1Name.value) lobbyP1Name.value = profile.name;
    if (lobbyP2Name) lobbyP2Name.value = profile.guestName || 'Kỳ Thủ Khách';
    if (setup4pPlayerPreview) {
      const heroLabel = HERO_AVATARS[profile.avatar]?.name || 'Kỳ Thủ';
      setup4pPlayerPreview.textContent = `⚔️ ${profile.name} (${heroLabel})`;
    }

    // Highlight skin, space-fx & cursor-fx buttons in Lobby, In-Game Drawer & Modal
    document.querySelectorAll('[data-skin]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.skin === profile.skin);
    });
    document.querySelectorAll('[data-space-fx]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.spaceFx === (profile.spaceFx || 'spirit'));
    });
    document.querySelectorAll('[data-fx]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.fx === (profile.cursorFx || 'gold'));
    });

    // Collapsible tips state
    if (tipsDetails) {
      tipsDetails.open = Boolean(profile.showTips);
    }

    updateArenaCombatants();
  }

  // Update Step 3 Side Pill texts dynamically based on Step 1 Variant!
  function updateSideLabelsForVariant() {
    const cIcon = document.getElementById('sp-chess-icon');
    const cTitle = document.getElementById('sp-chess-title');
    const cSub = document.getElementById('sp-chess-sub');
    const xIcon = document.getElementById('sp-xq-icon');
    const xTitle = document.getElementById('sp-xq-title');
    const xSub = document.getElementById('sp-xq-sub');

    if (wizVariant === 'chess') {
      cIcon.textContent = '♔';
      cTitle.textContent = 'Quân Trắng (Đi trước)';
      cSub.textContent = 'Cầm quân phía dưới • Tiên thủ';
      xIcon.textContent = '♚';
      xTitle.textContent = 'Quân Đen (Đi sau)';
      xSub.textContent = 'Cầm quân phía trên • Hậu thủ';
      pvpFirstTurnHint.textContent = '💡 Trong Cờ Vua Cổ Điển 8×8, Quân Trắng (Quân Dưới) đi trước.';
    } else if (wizVariant === 'xiangqi') {
      cIcon.textContent = '帥';
      cTitle.textContent = 'Quân Đỏ (Đi trước)';
      cSub.textContent = 'Cầm quân phía dưới • Tiên thủ';
      xIcon.textContent = '將';
      xTitle.textContent = 'Quân Đen (Đi sau)';
      xSub.textContent = 'Cầm quân phía trên • Hậu thủ';
      pvpFirstTurnHint.textContent = '💡 Trong Cờ Tướng Truyền Thống 9×10, Quân Đỏ (Quân Dưới) đi trước.';
    } else {
      cIcon.textContent = '♔';
      cTitle.textContent = 'Phe Cờ Vua (Trắng)';
      cSub.textContent = 'Quân dưới • Hậu, Xe, Cận Vệ';
      xIcon.textContent = '帥';
      xTitle.textContent = 'Phe Cờ Tướng (Đỏ)';
      xSub.textContent = 'Đi tiên thủ • Song Pháo, Mã, Xe';
      pvpFirstTurnHint.textContent = '💡 Trong Cờ Lai 9×10, Phe Cờ Tướng (Đỏ - Quân Trên) được quyền đi trước.';
    }
  }

  // Stylized Split-Screen Lobby Panel State ('none' | 'ai' | 'online' | 'pvp' | 'chess4p' | 'aivai' | 'settings' | 'guide')
  let activeLobbyPanel = 'none';
  const p5MenuEl = document.getElementById('p5-menu');
  const p5HeroStage = document.getElementById('p5-hero-stage');
  const p5DrawerEl = document.getElementById('p5-drawer');
  const p5DrawerTitle = document.getElementById('p5-drawer-title');
  const p5VariantStrip = document.getElementById('p5-variant-strip');
  const setupSettings = document.getElementById('setup-settings');
  const setupGuide = document.getElementById('setup-guide');
  const btnEnterArenaLabel = document.getElementById('btn-enter-arena-label');
  const p5SoundToggleBtn = document.getElementById('p5-btn-sound-toggle');

  const PANEL_INFO = {
    ai:       { title: 'ĐẤU VỚI MÁY (AI)', sub: 'Chọn thể loại cờ, phe cầm và cảnh giới AI Tu Tiên', accent: 'cyan',   cta: '⚔️ KHAI TRẬN NGAY' },
    online:   { title: 'PHÒNG SOLO ONLINE', sub: 'Chọn bản đồ đặc biệt hoặc nhập mã phòng từ bạn bè', accent: 'sky',    cta: '🌐 VÀO SẢNH ONLINE' },
    pvp:      { title: '2 NGƯỜI CHUNG MÁY', sub: 'Đặt tên 2 kỳ thủ và giao đấu trực tiếp',             accent: 'gold',   cta: '⚔️ KHAI TRẬN NGAY' },
    chess4p:  { title: 'CỜ VUA 4 NGƯỜI (14×14)', sub: 'Đại chiến chữ thập 4 phe — hỗ trợ điền Bot & Online', accent: 'violet', cta: '👑 VÀO BÀN 4 NGƯỜI' },
    aivai:    { title: 'MÁY ĐẤU MÁY (AI VS AI)', sub: 'Chọn 2 cảnh giới AI tự động giao chiến',           accent: 'orange', cta: '⚡ BẮT ĐẦU QUAN SÁT' },
    settings: { title: 'CÀI ĐẶT & CÁ NHÂN HÓA', sub: 'Tùy chỉnh bàn cờ, hiệu ứng chuột, âm thanh & hồ sơ', accent: 'yellow', cta: '' },
    guide:    { title: 'HƯỚNG DẪN LUẬT CHƠI', sub: 'Nắm nhanh luật Cờ Lai, Tử Chiến & Cờ Vua 4 Người',   accent: 'mint',   cta: '' },
  };

  function playMenuTickSfx() {
    if (typeof soundEnabled !== 'undefined' && !soundEnabled) return;
    try {
      if (!battleAudioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        battleAudioCtx = new AC();
      }
      if (battleAudioCtx.state === 'suspended') battleAudioCtx.resume();
      const ctx = battleAudioCtx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(1120, now + 0.035);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch (e) { /* ignore */ }
  }

  function openLobbyPanel(panelKey) {
    activeLobbyPanel = panelKey;
    if (panelKey === 'chess4p') {
      wizVariant = 'chess4p';
    } else if (['ai', 'online', 'pvp', 'aivai'].includes(panelKey)) {
      if (wizVariant === 'chess4p') wizVariant = 'hybrid';
      wizMode = panelKey;
    }
    renderWizard();
  }

  function closeLobbyPanel() {
    activeLobbyPanel = 'none';
    renderWizard();
  }

  function syncP5SoundButton() {
    if (!p5SoundToggleBtn) return;
    const isOn = typeof soundEnabled === 'undefined' ? true : Boolean(soundEnabled);
    p5SoundToggleBtn.textContent = isOn ? 'ĐANG BẬT 🔊' : 'ĐÃ TẮT 🔇';
    p5SoundToggleBtn.classList.toggle('active', isOn);
  }

  // Render Stylized Split-Screen Lobby & Drawer coherently
  function renderWizard() {
    // Active highlight on left P5 menu
    p5MenuEl?.querySelectorAll('.p5-nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.panel === activeLobbyPanel);
    });

    const drawerOpen = activeLobbyPanel !== 'none';
    p5HeroStage?.classList.toggle('hidden', drawerOpen);
    p5DrawerEl?.classList.toggle('hidden', !drawerOpen);

    // Variant pills inside drawer
    lobbyVariantList?.querySelectorAll('.p5-var-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.variant === wizVariant);
    });

    const is4P = activeLobbyPanel === 'chess4p' || wizVariant === 'chess4p';
    const isPlayPanel = ['ai', 'online', 'pvp', 'chess4p', 'aivai'].includes(activeLobbyPanel);
    const showVariantStrip = ['ai', 'online', 'pvp', 'aivai'].includes(activeLobbyPanel);

    // Disable Tử Chiến & Cờ Bịp when variant is pure Chess/Xiangqi (Chiến Thần works on ALL 3 variants!)
    if (wizVariant !== 'hybrid') {
      if (wizMap === 'deathmatch' || wizMap === 'bluff') wizMap = 'classic';
      if (wizAiMap === 'deathmatch' || wizAiMap === 'bluff') wizAiMap = 'classic';
    }

    if (drawerOpen && PANEL_INFO[activeLobbyPanel]) {
      const info = PANEL_INFO[activeLobbyPanel];
      p5DrawerEl.setAttribute('data-accent', info.accent);
      if (p5DrawerTitle) p5DrawerTitle.textContent = info.title;
      if (step3Subtitle) step3Subtitle.textContent = info.sub;
      const btnP5CloseEl = document.getElementById('btn-p5-close');
      if (activeLobbyPanel === 'online') {
        const typedCode = (lobbyRoomCode?.value || '').trim().toUpperCase();
        const canQuickMatch = wizMap === 'classic' || wizMap === 'hero';
        if (btnEnterArena) btnEnterArena.disabled = !typedCode && !canQuickMatch;
        if (btnEnterArenaLabel) {
          if (typedCode) btnEnterArenaLabel.textContent = `🌐 VÀO PHÒNG ${typedCode}`;
          else if (canQuickMatch) btnEnterArenaLabel.textContent = '⚡ GHÉP TRẬN (1P)';
          else btnEnterArenaLabel.textContent = '🔒 CHỈ TẠO PHÒNG / VÀO MÃ';
        }
        if (btnP5CloseEl) {
          btnP5CloseEl.innerHTML = '＋ TẠO PHÒNG';
          btnP5CloseEl.classList.add('is-create-room');
        }
        renderPublicRoomsList();
        scanRemotePublicRooms();
      } else {
        if (btnEnterArena) btnEnterArena.disabled = false;
        if (btnEnterArenaLabel && info.cta) btnEnterArenaLabel.textContent = info.cta;
        if (btnP5CloseEl) {
          btnP5CloseEl.innerHTML = 'ĐÓNG <span>[ESC]</span>';
          btnP5CloseEl.classList.remove('is-create-room');
        }
      }
    }

    p5VariantStrip?.classList.toggle('hidden', !showVariantStrip);
    setupAi?.classList.toggle('hidden', activeLobbyPanel !== 'ai');
    setupOnline?.classList.toggle('hidden', activeLobbyPanel !== 'online');
    setupPvp?.classList.toggle('hidden', activeLobbyPanel !== 'pvp');
    setupAivai?.classList.toggle('hidden', activeLobbyPanel !== 'aivai');
    setup4p?.classList.toggle('hidden', activeLobbyPanel !== 'chess4p');
    setupSettings?.classList.toggle('hidden', activeLobbyPanel !== 'settings');
    setupGuide?.classList.toggle('hidden', activeLobbyPanel !== 'guide');

    btnEnterArena?.classList.toggle('hidden', !isPlayPanel);
    launchSummaryText?.classList.toggle('hidden', !isPlayPanel);

    updateSideLabelsForVariant();

    // Side pills
    lobbySidePicks?.querySelectorAll('.side-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.side === wizSide);
    });

    // Map pills (Online & AI) — Chiến Thần enabled on all 3 variants; Tử Chiến & Cờ Bịp on Hybrid only
    lobbyMapPicks?.querySelectorAll('.mini-map-btn').forEach((btn) => {
      const isHybridOnly = btn.dataset.map === 'deathmatch' || btn.dataset.map === 'bluff';
      btn.classList.toggle('is-disabled', isHybridOnly && wizVariant !== 'hybrid');
      btn.classList.toggle('active', btn.dataset.map === wizMap);
    });
    document.getElementById('lobby-ai-map-picks')?.querySelectorAll('[data-ai-map]').forEach((btn) => {
      const isHybridOnly = btn.dataset.aiMap === 'deathmatch' || btn.dataset.aiMap === 'bluff';
      btn.classList.toggle('is-disabled', isHybridOnly && wizVariant !== 'hybrid');
      btn.classList.toggle('active', btn.dataset.aiMap === wizAiMap);
    });

    // Launch Summary Text
    const MAP_LABELS = { classic: 'Cổ Điển', hero: '⚡ Chiến Thần', deathmatch: '🔥 Tử Chiến', bluff: '🎭 Cờ Bịp' };
    const vInfo = VARIANT_META[is4P ? 'chess4p' : wizVariant] || VARIANT_META.hybrid;
    if (is4P) {
      const code = (lobby4pCode?.value || '').trim();
      launchSummaryText.innerHTML = code
        ? `Sẵn sàng: <strong>${vInfo.short}</strong> • Vào phòng <strong>${code.toUpperCase()}</strong>`
        : `Sẵn sàng: <strong>${vInfo.short}</strong> • <strong>Đấu Bot / Mở phòng 4P</strong>`;
    } else {
      const mInfo = MODE_META[wizMode] || MODE_META.ai;
      const activeMapKey = wizMode === 'ai' ? wizAiMap : (wizMode === 'online' ? wizMap : 'classic');
      const mapSuffix = (wizVariant === 'hybrid' && (wizMode === 'ai' || wizMode === 'online'))
        ? ` • <strong>${MAP_LABELS[activeMapKey] || 'Cổ Điển'}</strong>` : '';
      launchSummaryText.innerHTML = `Sẵn sàng: <strong>${vInfo.short}</strong> • <strong>${mInfo.title}</strong>${mapSuffix}`;
    }

    syncP5SoundButton();
    btnResumeArena?.classList.toggle('hidden', !hasActiveSession);
  }

  // Update Personalized Combatants Card & Board Strips inside Arena (MOBA-style: You ALWAYS at Bottom unless manually flipped!)
  function updateArenaCombatants() {
    window.__refreshCombatants = updateArenaCombatants;
    if (!topPlayerName || !bottomPlayerName) return;

    const flipped = typeof isBoardFlipped === 'function' ? isBoardFlipped() : false;
    const topSideKey = flipped ? 'chess' : 'xiangqi';
    const botSideKey = flipped ? 'xiangqi' : 'chess';

    const topRoleText = typeof sideDisplayName === 'function' ? sideDisplayName(topSideKey) : 'Phe Trên';
    const bottomRoleText = typeof sideDisplayName === 'function' ? sideDisplayName(botSideKey) : 'Phe Dưới';
    topPlayerRole.textContent = topRoleText;
    bottomPlayerRole.textContent = bottomRoleText;
    topPlayerRole.className = `dock-side-tag ${topSideKey === 'xiangqi' ? 'xiangqi-text' : 'chess-text'}`;
    bottomPlayerRole.className = `dock-side-tag ${botSideKey === 'xiangqi' ? 'xiangqi-text' : 'chess-text'}`;

    const curMode = typeof gameMode !== 'undefined' ? gameMode : wizMode;
    const realAiSel = document.getElementById('sel-ai-level');
    const aiName = realAiSel?.options[realAiSel.selectedIndex]?.text || 'AI Tu Tiên';

    const setYouBottomOppTop = (oppAvatar, oppLabel) => {
      const youAtBottom = !manualBoardFlip;
      if (youAtBottom) {
        renderAvatarEl(bottomPlayerAvatar, profile.avatar, profile.avatarImg);
        bottomPlayerName.textContent = curMode === 'online' ? `${profile.name} (Bạn)` : profile.name;
        bottomPlayerAvatar.classList.add('me');

        renderAvatarEl(topPlayerAvatar, oppAvatar, '');
        topPlayerName.textContent = oppLabel;
        topPlayerAvatar.classList.remove('me');

        stripBottomTag.textContent = `${profile.avatar} ${profile.name}`;
        stripBottomTag.classList.add('me-tag');
        stripTopTag.textContent = `${oppAvatar} ${oppLabel}`;
        stripTopTag.classList.remove('me-tag');
      } else {
        renderAvatarEl(topPlayerAvatar, profile.avatar, profile.avatarImg);
        topPlayerName.textContent = curMode === 'online' ? `${profile.name} (Bạn)` : profile.name;
        topPlayerAvatar.classList.add('me');

        renderAvatarEl(bottomPlayerAvatar, oppAvatar, '');
        bottomPlayerName.textContent = oppLabel;
        bottomPlayerAvatar.classList.remove('me');

        stripTopTag.textContent = `${profile.avatar} ${profile.name}`;
        stripTopTag.classList.add('me-tag');
        stripBottomTag.textContent = `${oppAvatar} ${oppLabel}`;
        stripBottomTag.classList.remove('me-tag');
      }
    };

    if (curMode === 'ai') {
      setYouBottomOppTop('🤖', aiName);
      if (window.HeroArena?.state.enabled) {
        window.HeroArena.updateSkillHUD();
      }
    } else if (curMode === 'pvp') {
      const p1 = (lobbyP1Name?.value || '').trim() || profile.name;
      const p2 = (lobbyP2Name?.value || '').trim() || profile.guestName || 'Kỳ Thủ Khách';
      const p1Bottom = !flipped;
      renderAvatarEl(p1Bottom ? bottomPlayerAvatar : topPlayerAvatar, profile.avatar, profile.avatarImg);
      (p1Bottom ? bottomPlayerName : topPlayerName).textContent = p1;
      (p1Bottom ? bottomPlayerAvatar : topPlayerAvatar).classList.add('me');
      renderAvatarEl(p1Bottom ? topPlayerAvatar : bottomPlayerAvatar, '👤', '');
      (p1Bottom ? topPlayerName : bottomPlayerName).textContent = p2;
      (p1Bottom ? topPlayerAvatar : bottomPlayerAvatar).classList.remove('me');
    } else if (curMode === 'aivai') {
      const redSel = document.getElementById('sel-ai-red');
      const whiteSel = document.getElementById('sel-ai-white');
      const rName = redSel?.options[redSel.selectedIndex]?.text || 'AI Trên';
      const wName = whiteSel?.options[whiteSel.selectedIndex]?.text || 'AI Dưới';
      renderAvatarEl(topPlayerAvatar, '🤖', '');
      topPlayerName.textContent = flipped ? wName : rName;
      renderAvatarEl(bottomPlayerAvatar, '🤖', '');
      bottomPlayerName.textContent = flipped ? rName : wName;
    } else if (curMode === 'online') {
      const oppAv = (typeof remoteOppAvatar !== 'undefined' && remoteOppAvatar) ? remoteOppAvatar : '🌐';
      const oppNm = (typeof remoteOppName !== 'undefined' && remoteOppName) ? remoteOppName : 'Đối Thủ Online';
      setYouBottomOppTop(oppAv, oppNm);
      if (window.HeroArena?.state.enabled) {
        window.HeroArena.updateSkillHUD();
      }
    }

    // Active turn highlight aligned to visual Top & Bottom side!
    const curTurn = typeof turn !== 'undefined' ? turn : 'chess';
    combatantTop.classList.toggle('active-turn', curTurn === topSideKey);
    combatantBottom.classList.toggle('active-turn', curTurn === botSideKey);
  }

  document.getElementById('btn-flip-board')?.addEventListener('click', () => {
    manualBoardFlip = !manualBoardFlip;
    render();
    updateArenaCombatants();
  });

  // Launch Game into Arena using real engine/game.js controls!
  function launchIntoArena() {
    if (lobbyP1Name && lobbyP1Name.value.trim()) {
      profile.name = lobbyP1Name.value.trim();
    }
    if (lobbyP2Name && lobbyP2Name.value.trim()) {
      profile.guestName = lobbyP2Name.value.trim();
    }
    saveProfile();

    if (wizVariant === 'chess4p') {
      document.getElementById('btn-var-chess4p')?.click();
      arenaMatchTitle.textContent = VARIANT_META.chess4p.title;
      arenaMatchSub.textContent = '👑 4 Phe (14×14)';

      const code4p = (lobby4pCode.value || '').trim().toUpperCase();
      if (code4p) {
        const input4p = document.getElementById('input-4p-code');
        if (input4p) {
          input4p.value = code4p;
          document.getElementById('btn-4p-join')?.click();
        }
      }
    } else {
      // 1. Trigger Variant
      const varBtnMap = {
        hybrid: 'btn-var-hybrid',
        chess: 'btn-var-chess',
        xiangqi: 'btn-var-xiangqi',
      };
      document.getElementById(varBtnMap[wizVariant])?.click();

      // 2. Trigger Mode
      const modeBtnMap = {
        ai: 'btn-mode-ai',
        online: 'btn-mode-online',
        pvp: 'btn-mode-pvp',
        aivai: 'btn-mode-aivai',
      };
      document.getElementById(modeBtnMap[wizMode])?.click();

      // 3. Apply Step 3 Specific Configs
      if (wizMode === 'ai') {
        onlineMap = (wizVariant === 'hybrid' || wizAiMap === 'hero') ? wizAiMap : 'classic';
        const realSideSel = document.getElementById('sel-ai-side');
        const realLvSel = document.getElementById('sel-ai-level');
        if (realLvSel && lobbyAiLevel.value) {
          realLvSel.value = lobbyAiLevel.value;
          realLvSel.dispatchEvent(new Event('change'));
        }
        if (realSideSel) {
          realSideSel.value = wizSide;
          realSideSel.dispatchEvent(new Event('change'));
        }
        updateMapCardsUI();
        updateDeathmatchHUD();
        if (onlineMap === 'bluff' || onlineMap === 'deathmatch') {
          initGame();
        }
      } else if (wizMode === 'online') {
        const mapBtnMap = {
          classic: 'btn-map-classic',
          hero: 'btn-map-hero',
          deathmatch: 'btn-map-deathmatch',
          bluff: 'btn-map-bluff',
        };
        document.getElementById(mapBtnMap[wizMap])?.click();

        const joinCode = (lobbyRoomCode.value || '').trim().toUpperCase();
        if (joinCode) {
          const realRoomInput = document.getElementById('input-room-code');
          if (realRoomInput) {
            realRoomInput.value = joinCode;
            document.getElementById('btn-join-room')?.click();
          }
        }
      } else if (wizMode === 'aivai') {
        const realRed = document.getElementById('sel-ai-red');
        const realWhite = document.getElementById('sel-ai-white');
        const realSpeed = document.getElementById('sel-ai-speed');
        if (realRed) {
          realRed.value = lobbyAiRed.value;
          realRed.dispatchEvent(new Event('change'));
        }
        if (realWhite) {
          realWhite.value = lobbyAiWhite.value;
          realWhite.dispatchEvent(new Event('change'));
        }
        if (realSpeed) {
          realSpeed.value = lobbyAiSpeed.value;
          realSpeed.dispatchEvent(new Event('change'));
        }
      }

      arenaMatchTitle.textContent = VARIANT_META[wizVariant].title;
      arenaMatchSub.textContent = MODE_META[wizMode].pill;
    }

    hasActiveSession = true;
    body.classList.remove('in-lobby');
    body.classList.add('in-arena');
    applyProfileUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    triggerKhaiTranSequence(wizVariant === 'chess4p');
  }

  // ==================== EVENT BINDINGS ====================
  // Left P5 Slanted Menu: hover tick + click opens/toggles right diagonal drawer (Gates SOLO ONLINE for Guest!)
  p5MenuEl?.querySelectorAll('.p5-nav-item').forEach((item) => {
    item.addEventListener('pointerenter', () => playMenuTickSfx());
    item.addEventListener('click', () => {
      const key = item.dataset.panel;
      if (key === 'online' && window.AccountSystem && !window.AccountSystem.isLoggedIn()) {
        window.AccountSystem.openAuthModal('🔒 Tài khoản Khách chỉ được Đấu với Máy! Hãy Đăng Nhập hoặc Đăng Ký tài khoản để đấu Online với người chơi khác.', true);
        return;
      }
      if (activeLobbyPanel === key) closeLobbyPanel();
      else openLobbyPanel(key);
    });
  });

  window.__enterArenaFromOnlineMatch = () => {
    hasActiveSession = true;
    document.getElementById('lobby-mm-overlay')?.classList.add('hidden');
    document.getElementById('lobby-created-room-box')?.classList.add('hidden');
    const vInfo = VARIANT_META[gameVariant] || VARIANT_META.hybrid;
    if (arenaMatchTitle) arenaMatchTitle.textContent = vInfo.title;
    if (arenaMatchSub) arenaMatchSub.textContent = onlineMap === 'hero' ? '⚡ Chiến Thần Online' : '🌐 Solo Online';
    body.classList.remove('in-lobby');
    body.classList.add('in-arena');
    applyProfileUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  document.getElementById('btn-p5-close')?.addEventListener('click', () => {
    if (activeLobbyPanel === 'online') {
      if (lobbyRoomCode) lobbyRoomCode.value = '';
      createLobbyRoomInline(wizVariant, wizMap, lobbyRoomPrivacy, profile.name);
      return;
    }
    closeLobbyPanel();
  });
  document.getElementById('btn-p5-close-top')?.addEventListener('click', closeLobbyPanel);
  lobbyRoomCode?.addEventListener('input', renderWizard);

  document.getElementById('lobby-room-privacy')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-privacy]');
    if (!btn) return;
    lobbyRoomPrivacy = btn.dataset.privacy === 'private' ? 'private' : 'public';
    document.querySelectorAll('#lobby-room-privacy .priv-pill').forEach((b) => {
      b.classList.toggle('active', b.dataset.privacy === lobbyRoomPrivacy);
    });
  });

  document.getElementById('btn-lobby-copy-code')?.addEventListener('click', () => {
    const code = document.getElementById('lobby-created-code')?.textContent || '';
    if (!code || code === '------') return;
    navigator.clipboard?.writeText(code).then(() => {
      const btn = document.getElementById('btn-lobby-copy-code');
      if (btn) {
        const old = btn.textContent;
        btn.textContent = '✓ Đã Copy';
        setTimeout(() => { btn.textContent = old; }, 1400);
      }
    });
  });

  document.getElementById('btn-lobby-cancel-room')?.addEventListener('click', () => {
    unregisterPublicRoom();
    disconnectOnline();
    document.getElementById('lobby-created-room-box')?.classList.add('hidden');
  });

  document.getElementById('btn-refresh-public-rooms')?.addEventListener('click', () => {
    ensureAmbientPublicRooms(true);
    renderPublicRoomsList();
    scanRemotePublicRooms();
  });

  document.getElementById('lobby-public-rooms-list')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-join-pub-code]');
    if (!btn) return;
    const code = btn.dataset.joinPubCode;
    const rVar = btn.dataset.joinPubVar || 'hybrid';
    const rMap = btn.dataset.joinPubMap || 'classic';
    wizVariant = rVar;
    wizMap = rMap;
    if (joinAmbientPublicRoom(code)) return;
    gameMode = 'online';
    document.body.classList.add('mode-online');
    setVariant(rVar, true);
    onlineMap = rMap;
    if (window.HeroArena) window.HeroArena.state.enabled = (onlineMap === 'hero');
    joinRoomByCode(code);
  });

  document.getElementById('btn-quick-play')?.addEventListener('click', () => {
    wizVariant = 'hybrid';
    wizMode = 'ai';
    launchIntoArena();
  });

  p5SoundToggleBtn?.addEventListener('click', () => {
    document.getElementById('btn-sound')?.click();
    syncP5SoundButton();
  });

  document.getElementById('p5-btn-open-profile')?.addEventListener('click', () => {
    openCustomizeModal();
  });

  document.getElementById('p5-btn-open-gemini')?.addEventListener('click', () => {
    settingsModal?.classList.remove('hidden');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && body.classList.contains('in-lobby') && activeLobbyPanel !== 'none') {
      closeLobbyPanel();
    }
  });

  lobbyVariantList?.addEventListener('click', (e) => {
    const pill = e.target.closest('.p5-var-pill');
    if (!pill) return;
    wizVariant = pill.dataset.variant;
    renderWizard();
  });

  lobbySidePicks.addEventListener('click', (e) => {
    const pill = e.target.closest('.side-pill');
    if (!pill) return;
    wizSide = pill.dataset.side;
    renderWizard();
  });

  lobbyMapPicks.addEventListener('click', (e) => {
    const btn = e.target.closest('.mini-map-btn');
    if (!btn) return;
    wizMap = btn.dataset.map;
    renderWizard();
  });

  document.getElementById('lobby-ai-map-picks')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ai-map]');
    if (!btn) return;
    wizAiMap = btn.dataset.aiMap;
    renderWizard();
  });

  // GATO Profile Modal bindings
  const gatoModalEl = document.getElementById('gato-profile-modal');
  document.getElementById('lobby-btn-gato-profile')?.addEventListener('click', () => {
    window.GatoProfile?.renderGatoProfileUI();
    gatoModalEl?.classList.remove('hidden');
  });
  document.getElementById('btn-close-gato')?.addEventListener('click', () => {
    gatoModalEl?.classList.add('hidden');
  });
  gatoModalEl?.addEventListener('click', (e) => {
    if (e.target === gatoModalEl) gatoModalEl.classList.add('hidden');
  });

  lobbyAiLevel.addEventListener('change', () => {
    const idx = parseInt(lobbyAiLevel.value, 10) || 0;
    if (typeof AI_LEVELS !== 'undefined' && AI_LEVELS[idx]) {
      lobbyAiDesc.textContent = AI_LEVELS[idx].desc || '';
    }
  });

  lobby4pCode.addEventListener('input', renderWizard);

  // Quick Skin, Space FX & Cursor FX Switchers (Synced across Lobby & In-Game Settings Drawer!)
  function handleSkinSelect(skinKey) {
    if (!skinKey) return;
    profile.skin = skinKey;
    if (SKIN_DEFAULT_SPACE_FX[skinKey]) {
      profile.spaceFx = SKIN_DEFAULT_SPACE_FX[skinKey];
    }
    saveProfile();
    applyProfileUI();
  }

  function handleSpaceFxSelect(fxKey) {
    if (!fxKey) return;
    profile.spaceFx = fxKey;
    saveProfile();
    applyProfileUI();
  }

  function handleCursorFxSelect(fxKey) {
    if (!fxKey) return;
    profile.cursorFx = fxKey;
    saveProfile();
    applyProfileUI();
  }

  [lobbySkinDots, document.getElementById('ingame-skin-dots')].forEach((wrap) => {
    wrap?.addEventListener('click', (e) => {
      const chip = e.target.closest('.skin-chip');
      if (chip) handleSkinSelect(chip.dataset.skin);
    });
  });

  [document.getElementById('lobby-space-fx-dots'), document.getElementById('ingame-space-fx-dots')].forEach((wrap) => {
    wrap?.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-space-fx]');
      if (chip) handleSpaceFxSelect(chip.dataset.spaceFx);
    });
  });

  [document.getElementById('lobby-fx-dots'), document.getElementById('ingame-fx-dots')].forEach((wrap) => {
    wrap?.addEventListener('click', (e) => {
      const chip = e.target.closest('.fx-chip');
      if (chip) handleCursorFxSelect(chip.dataset.fx);
    });
  });

  btnEnterArena.addEventListener('click', () => {
    // AI Mode with Chiến Thần map (works on ALL 3 variants!) -> Ban/Pick before entering arena!
    if (wizMode === 'ai' && wizAiMap === 'hero' && window.HeroArena) {
      window.HeroArena.openBanPickModal(() => {
        launchIntoArena();
        if (arenaMatchSub) arenaMatchSub.textContent = '⚡ Chiến Thần';
        window.HeroArena.resetMatchState(board, ROWS, COLS, wizSide);
        render();
      });
      return;
    }
    // Solo Online stays in Lobby for Matchmaking (1 min overlay) or joins room code directly!
    if (wizMode === 'online') {
      const typedCode = (lobbyRoomCode?.value || '').trim().toUpperCase();
      if (typedCode) {
        gameMode = 'online';
        document.body.classList.add('mode-online');
        setVariant(wizVariant, true);
        onlineMap = wizMap;
        if (window.HeroArena) window.HeroArena.state.enabled = (onlineMap === 'hero');
        joinRoomByCode(typedCode);
        return;
      }
      if (wizMap === 'classic' || wizMap === 'hero') {
        startMatchmaking60s(wizVariant, wizMap);
      }
      return;
    }
    if (window.HeroArena) {
      window.HeroArena.state.enabled = false;
      window.HeroArena.updateSkillHUD();
    }
    launchIntoArena();
  });

  // Wire ⚡ CHIẾN THẦN (Hero Arena 16 Heroes Ban/Pick + Dynamic Terrain + Skill 2 Copy!)
  window.__getMyActiveSide = () => {
    if (typeof gameMode !== 'undefined' && gameMode === 'online') return mySide;
    if (typeof gameMode !== 'undefined' && gameMode === 'ai') return aiSide === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS;
    return typeof turn !== 'undefined' ? turn : SIDE_CHESS;
  };

  function canCastHeroSkillNow(myActive, label) {
    if (gameMode === 'ai' && (turn === aiSide || aiThinking)) {
      showTurnWarningOnRoyal(myActive, `⏳ Đợi đến lượt bạn để ${label}!`);
      return false;
    }
    if (gameMode === 'online' && (!sidesAgreed || turn !== mySide)) {
      showTurnWarningOnRoyal(myActive || mySide, `⏳ Đợi đến lượt bạn để ${label}!`);
      return false;
    }
    return true;
  }

  document.getElementById('btn-hero-skill1')?.addEventListener('click', () => {
    if (!window.HeroArena || !window.HeroArena.state.enabled || gameOver) return;
    const myActive = window.__getMyActiveSide();
    if (!canCastHeroSkillNow(myActive, 'tung Chiêu 1')) return;
    window.HeroArena.triggerSkill(myActive, 'skill1', board, ROWS, COLS, captured, render);
  });

  document.getElementById('btn-hero-skill2')?.addEventListener('click', () => {
    if (!window.HeroArena || !window.HeroArena.state.enabled || gameOver) return;
    const myActive = window.__getMyActiveSide();
    if (!canCastHeroSkillNow(myActive, 'dùng Chiêu 2 Sao Chép')) return;
    window.HeroArena.triggerCopySkill(myActive, board, ROWS, COLS, captured, render);
  });

  document.getElementById('hero-copy-popover')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-copy-slot]');
    if (!btn || !window.HeroArena || !window.HeroArena.state.enabled || gameOver) return;
    const myActive = window.__getMyActiveSide();
    if (!canCastHeroSkillNow(myActive, 'sao chép chiêu')) return;
    window.HeroArena.copyEnemySkill(myActive, btn.dataset.copySlot, render);
  });

  document.getElementById('btn-hero-ult')?.addEventListener('click', () => {
    if (!window.HeroArena || !window.HeroArena.state.enabled || gameOver) return;
    const myActive = window.__getMyActiveSide();
    if (!canCastHeroSkillNow(myActive, 'tung Sát Chiêu')) return;
    window.HeroArena.triggerSkill(myActive, 'ult', board, ROWS, COLS, captured, render);
  });

  btnResumeArena.addEventListener('click', () => {
    body.classList.remove('in-lobby');
    body.classList.add('in-arena');
    applyProfileUI();
  });

  function isLiveOnlineMatchNow() {
    return typeof gameMode !== 'undefined' && gameMode === 'online' && onlineConnected && sidesAgreed && !gameOver;
  }

  function updateBackLobbyButtonLabel() {
    if (!btnBackLobby) return;
    const strongEl = btnBackLobby.querySelector('strong');
    const smallEl = btnBackLobby.querySelector('small');
    const iconEl = btnBackLobby.querySelector('.psfl-icon');
    if (isLiveOnlineMatchNow()) {
      if (iconEl) iconEl.textContent = '🏳️';
      if (strongEl) strongEl.textContent = 'RỜI PHÒNG / ĐẦU HÀNG';
      if (smallEl) smallEl.textContent = 'Rời trận giữa chừng sẽ tự động nhận thua';
    } else {
      if (iconEl) iconEl.textContent = '🏠';
      if (strongEl) strongEl.textContent = 'QUAY VỀ SẢNH CHÍNH';
      if (smallEl) smallEl.textContent = 'Đổi thể loại, bản đồ hoặc chế độ';
    }
  }

  function returnToMainLobbyClean() {
    settingsModal?.classList.add('hidden');
    document.getElementById('online-leave-modal')?.classList.add('hidden');
    document.getElementById('online-opp-left-modal')?.classList.add('hidden');
    if (typeof aivaiRunning !== 'undefined' && aivaiRunning) {
      document.getElementById('btn-aivai-toggle')?.click();
    }
    body.classList.remove('in-arena');
    body.classList.add('in-lobby');
    applyProfileUI();
    renderWizard();
  }

  btnBackLobby.addEventListener('click', () => {
    if (isLiveOnlineMatchNow()) {
      settingsModal?.classList.add('hidden');
      document.getElementById('online-leave-modal')?.classList.remove('hidden');
      return;
    }
    returnToMainLobbyClean();
  });

  document.getElementById('btn-arena-more')?.addEventListener('click', updateBackLobbyButtonLabel);

  document.getElementById('btn-cancel-leave-online')?.addEventListener('click', () => {
    document.getElementById('online-leave-modal')?.classList.add('hidden');
  });

  document.getElementById('btn-confirm-leave-online')?.addEventListener('click', () => {
    if (isLiveOnlineMatchNow()) {
      gameOver = true;
      const winnerSide = mySide === SIDE_CHESS ? SIDE_XIANGQI : SIDE_CHESS;
      if (conn && conn.open) {
        conn.send({ type: 'player_forfeit', fromName: profile?.name || 'Đối thủ' });
      }
      recordScore(winnerSide);
      window.AccountSystem?.syncCurrentAccountSnapshot();
      setTimeout(() => disconnectOnline(), 180);
    }
    returnToMainLobbyClean();
  });

  window.__onOpponentLeftOnline = (oppName) => {
    if (gameOver && !document.getElementById('online-opp-left-modal')?.classList.contains('hidden')) return;
    gameOver = true;
    if (mySide) {
      recordScore(mySide);
      window.AccountSystem?.syncCurrentAccountSnapshot();
    }
    settingsModal?.classList.add('hidden');
    document.getElementById('online-leave-modal')?.classList.add('hidden');
    document.getElementById('match-result-overlay')?.classList.add('hidden');
    const descEl = document.getElementById('opp-left-desc');
    if (descEl) {
      descEl.innerHTML = `<strong>${oppName}</strong> đã thoát phòng / đầu hàng giữa trận. Bạn được xử <strong>CHIẾN THẮNG</strong> và cộng điểm GATO! Hãy quay về Sảnh Chính để tìm trận mới.`;
    }
    document.getElementById('online-opp-left-modal')?.classList.remove('hidden');
    playSfx('win');
  };

  document.getElementById('btn-opp-left-lobby')?.addEventListener('click', () => {
    disconnectOnline();
    returnToMainLobbyClean();
  });

  // ==================== V12.0.0: SUPABASE CLOUD ACCOUNT SYSTEM (RLS + ANTI-CHEAT RPC + GUEST) ====================
  const SUPABASE_URL = 'https://shpntegnbwejnjkwmfjg.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNocG50ZWduYndlam5qa3dtZmpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg3MTE4MzksImV4cCI6MjExNDI4NzgzOX0.JQlZibOpHn9MircThWqPazvr59DPGS9ErFnF5moAm4o';
  const SESSION_KEY = 'dtdq_cloud_session_v12';
  const GUEST_BACKUP_KEY = 'dtdq_guest_backup_v1';

  function loadSession() {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      if (s && s.mode === 'account' && s.username && s.access_token) return s;
    } catch (e) { /* ignore */ }
    return { mode: 'guest', username: '', access_token: '', refresh_token: '', expires_at: 0 };
  }
  function saveSession(s) {
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
  }

  let authSession = loadSession();

  function toSyntheticEmail(username) {
    return `${username.trim().toLowerCase()}@chessminion.local`;
  }

  function sbHeaders(token = '') {
    const h = {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
    };
    if (token) h.Authorization = `Bearer ${token}`;
    return h;
  }

  async function ensureFreshToken() {
    if (authSession.mode !== 'account' || !authSession.refresh_token) return authSession.access_token || '';
    const nowSec = Math.floor(Date.now() / 1000);
    if (authSession.access_token && authSession.expires_at && nowSec < authSession.expires_at - 60) {
      return authSession.access_token;
    }
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: sbHeaders(),
        body: JSON.stringify({ refresh_token: authSession.refresh_token }),
      });
      if (!res.ok) return authSession.access_token || '';
      const data = await res.json();
      if (data?.access_token) {
        authSession.access_token = data.access_token;
        authSession.refresh_token = data.refresh_token || authSession.refresh_token;
        authSession.expires_at = data.expires_at || (nowSec + (data.expires_in || 3600));
        saveSession(authSession);
        return authSession.access_token;
      }
    } catch (e) { /* ignore network hiccup */ }
    return authSession.access_token || '';
  }

  async function fetchCloudProfileRow(token, fallbackUser = authSession.username || '') {
    if (!token || !fallbackUser) return null;
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/init_my_profile`, {
      method: 'POST',
      headers: sbHeaders(token),
      body: JSON.stringify({ p_username: fallbackUser }),
    });
    if (!res.ok) return null;
    const row = await res.json();
    return row && typeof row === 'object' ? row : null;
  }

  function applyCloudRowToUI(row) {
    if (!row) return;
    if (row.display_name) profile.name = row.display_name;
    if (row.avatar) profile.avatar = row.avatar;
    if (row.pref_side === 'chess' || row.pref_side === 'xiangqi') profile.prefSide = row.pref_side;
    if (row.skin) profile.skin = row.skin;
    saveProfile();
    window.GatoProfile?.applyCloudProfile(row);
    applyProfileUI();
  }

  function backupGuestSnapshot() {
    if (authSession.mode !== 'guest') return;
    try {
      localStorage.setItem(GUEST_BACKUP_KEY, JSON.stringify({
        profile: { ...profile },
        gatoRaw: localStorage.getItem('dtdq_gato_profile_v1') || '',
        scoreboardRaw: localStorage.getItem('dtdq_scoreboard') || '',
      }));
    } catch (e) { /* ignore */ }
  }

  function restoreGuestSnapshot() {
    try {
      const gb = JSON.parse(localStorage.getItem(GUEST_BACKUP_KEY) || 'null');
      if (gb?.profile) {
        profile = { ...profile, ...gb.profile };
        saveProfile();
      }
      if (gb?.gatoRaw) localStorage.setItem('dtdq_gato_profile_v1', gb.gatoRaw);
      else localStorage.removeItem('dtdq_gato_profile_v1');
      if (gb?.scoreboardRaw) localStorage.setItem('dtdq_scoreboard', gb.scoreboardRaw);
      window.GatoProfile?.reloadFromStorage();
      applyProfileUI();
    } catch (e) { /* ignore */ }
  }

  async function syncCurrentAccountSnapshot() {
    if (authSession.mode !== 'account' || !authSession.access_token) {
      backupGuestSnapshot();
      return;
    }
    try {
      const token = await ensureFreshToken();
      await fetch(`${SUPABASE_URL}/rest/v1/rpc/update_my_cosmetics`, {
        method: 'POST',
        headers: sbHeaders(token),
        body: JSON.stringify({
          p_display_name: profile.name,
          p_avatar: profile.avatar,
          p_pref_side: profile.prefSide,
          p_skin: profile.skin,
        }),
      });
    } catch (e) { /* ignore offline */ }
  }

  async function recordCloudMatch(result, oppGato, heroId) {
    if (authSession.mode !== 'account' || !authSession.access_token) return;
    try {
      const token = await ensureFreshToken();
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/record_my_match`, {
        method: 'POST',
        headers: sbHeaders(token),
        body: JSON.stringify({
          p_result: result,
          p_opp_gato: Math.round(Number(oppGato) || 1000),
          p_hero_id: heroId || null,
        }),
      });
      if (res.ok) {
        const freshRow = await fetchCloudProfileRow(token);
        if (freshRow) window.GatoProfile?.applyCloudProfile(freshRow);
      }
    } catch (e) { /* ignore offline */ }
  }

  function updateAuthUI() {
    const chip = document.getElementById('btn-open-auth');
    const quickLogout = document.getElementById('btn-lobby-quick-logout');
    const curLbl = document.getElementById('auth-current-label');
    const btnLogout = document.getElementById('btn-auth-logout');
    const loggedIn = authSession.mode === 'account' && Boolean(authSession.username && authSession.access_token);
    if (chip) {
      chip.classList.toggle('is-logged-in', loggedIn);
      chip.classList.toggle('is-guest', !loggedIn);
      chip.textContent = loggedIn
        ? `☁️ @${authSession.username} • Online Mở`
        : '👤 Khách (Chỉ Đấu Máy) • 🔐 Đăng nhập';
    }
    if (quickLogout) quickLogout.classList.toggle('hidden', !loggedIn);
    if (curLbl) {
      curLbl.textContent = loggedIn
        ? `☁️ Tài khoản @${authSession.username} (Đồng bộ đám mây bảo mật RLS)`
        : '👤 Tài Khoản Khách (Lưu theo trình duyệt • Chỉ Đấu Máy)';
    }
    if (btnLogout) btnLogout.classList.toggle('hidden', !loggedIn);
  }

  function setAuthFeedback(msg, isError = false) {
    const el = document.getElementById('auth-feedback');
    if (!el) return;
    if (!msg) {
      el.classList.add('hidden');
      return;
    }
    el.textContent = msg;
    el.className = `auth-feedback ${isError ? 'is-error' : 'is-ok'}`;
  }

  function switchAuthTab(tab) {
    document.querySelectorAll('#auth-tabs .auth-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.atab === tab);
    });
    ['login', 'register'].forEach((k) => {
      document.getElementById(`apane-${k}`)?.classList.toggle('active', k === tab);
    });
    setAuthFeedback('');
  }

  const authModalEl = document.getElementById('auth-modal');

  function openAuthModal(noticeMsg = '', isError = false) {
    updateAuthUI();
    authModalEl?.classList.remove('hidden');
    if (noticeMsg) setAuthFeedback(noticeMsg, isError);
    else setAuthFeedback('');
  }

  document.getElementById('btn-open-auth')?.addEventListener('click', (e) => {
    e.stopPropagation();
    openAuthModal();
  });
  document.getElementById('btn-close-auth')?.addEventListener('click', () => authModalEl?.classList.add('hidden'));
  authModalEl?.addEventListener('click', (e) => {
    if (e.target === authModalEl) authModalEl.classList.add('hidden');
  });
  document.getElementById('auth-tabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-atab]');
    if (btn) switchAuthTab(btn.dataset.atab);
  });

  document.getElementById('btn-auth-register')?.addEventListener('click', async () => {
    const u = (document.getElementById('auth-reg-user')?.value || '').trim();
    const p = document.getElementById('auth-reg-pass')?.value || '';
    const p2 = document.getElementById('auth-reg-pass2')?.value || '';
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(u)) {
      setAuthFeedback('❌ Tên tài khoản phải dài 3–20 ký tự (chỉ chữ cái, số, dấu gạch dưới).', true);
      return;
    }
    if (p.length < 6) {
      setAuthFeedback('❌ Mật khẩu phải có ít nhất 6 ký tự.', true);
      return;
    }
    if (p !== p2) {
      setAuthFeedback('❌ Mật khẩu nhập lại không khớp!', true);
      return;
    }
    const btn = document.getElementById('btn-auth-register');
    if (btn) btn.disabled = true;
    setAuthFeedback('⏳ Đang tạo tài khoản bảo mật trên máy chủ...', false);
    try {
      backupGuestSnapshot();
      const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
        method: 'POST',
        headers: sbHeaders(),
        body: JSON.stringify({
          email: toSyntheticEmail(u),
          password: p,
          data: { username: u },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.access_token) {
        const errMsg = data?.msg || data?.error_description || data?.message || '';
        if (/already registered|exists/i.test(errMsg)) {
          setAuthFeedback('❌ Tên tài khoản này đã được đăng ký! Hãy chọn tên khác hoặc chuyển sang Đăng Nhập.', true);
        } else {
          setAuthFeedback(`❌ Không thể đăng ký: ${errMsg || 'Lỗi kết nối máy chủ.'}`, true);
        }
        return;
      }

      const initRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/init_my_profile`, {
        method: 'POST',
        headers: sbHeaders(data.access_token),
        body: JSON.stringify({ p_username: u }),
      });
      const row = initRes.ok ? await initRes.json() : null;

      authSession = {
        mode: 'account',
        username: u,
        access_token: data.access_token,
        refresh_token: data.refresh_token || '',
        expires_at: data.expires_at || (Math.floor(Date.now() / 1000) + 3500),
      };
      saveSession(authSession);
      if (row) applyCloudRowToUI(row);
      else {
        profile.name = u;
        saveProfile();
        applyProfileUI();
      }
      updateAuthUI();
      setAuthFeedback(`✅ Tạo tài khoản ☁️ @${u} thành công! Đăng nhập được trên mọi thiết bị.`, false);
      setTimeout(() => authModalEl?.classList.add('hidden'), 900);
    } catch (e) {
      setAuthFeedback('❌ Không kết nối được máy chủ tài khoản (kiểm tra mạng Internet).', true);
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  document.getElementById('btn-auth-login')?.addEventListener('click', async () => {
    const u = (document.getElementById('auth-login-user')?.value || '').trim();
    const p = document.getElementById('auth-login-pass')?.value || '';
    if (!u || !p) {
      setAuthFeedback('❌ Vui lòng nhập đầy đủ tài khoản và mật khẩu.', true);
      return;
    }
    const btn = document.getElementById('btn-auth-login');
    if (btn) btn.disabled = true;
    setAuthFeedback('⏳ Đang xác thực tài khoản...', false);
    try {
      backupGuestSnapshot();
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: sbHeaders(),
        body: JSON.stringify({
          email: toSyntheticEmail(u),
          password: p,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.access_token) {
        setAuthFeedback('❌ Sai tài khoản hoặc mật khẩu! Không thể đăng nhập đấu với người.', true);
        return;
      }

      const row = await fetchCloudProfileRow(data.access_token, u);

      authSession = {
        mode: 'account',
        username: row?.username || u,
        access_token: data.access_token,
        refresh_token: data.refresh_token || '',
        expires_at: data.expires_at || (Math.floor(Date.now() / 1000) + 3500),
      };
      saveSession(authSession);
      if (row) applyCloudRowToUI(row);
      updateAuthUI();
      setAuthFeedback(`✅ Chào mừng ☁️ @${authSession.username}! Đã đồng bộ hồ sơ & mở khóa Solo Online.`, false);
      setTimeout(() => authModalEl?.classList.add('hidden'), 800);
    } catch (e) {
      setAuthFeedback('❌ Không kết nối được máy chủ tài khoản (kiểm tra mạng Internet).', true);
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  function switchToGuestAccount() {
    authSession = { mode: 'guest', username: '', access_token: '', refresh_token: '', expires_at: 0 };
    saveSession(authSession);
    restoreGuestSnapshot();
    if (activeLobbyPanel === 'online') closeLobbyPanel();
    updateAuthUI();
    setAuthFeedback('👤 Đã chuyển sang Tài Khoản Khách (lưu theo trình duyệt • chỉ Đấu Máy).', false);
  }

  document.getElementById('btn-auth-guest')?.addEventListener('click', () => {
    switchToGuestAccount();
    setTimeout(() => authModalEl?.classList.add('hidden'), 650);
  });
  document.getElementById('btn-auth-logout')?.addEventListener('click', switchToGuestAccount);
  document.getElementById('btn-lobby-quick-logout')?.addEventListener('click', (e) => {
    e.stopPropagation();
    switchToGuestAccount();
  });

  // Auto-sync cloud profile on page load if a cloud session is already saved!
  if (authSession.mode === 'account' && authSession.access_token) {
    ensureFreshToken().then(async (tok) => {
      if (!tok) return;
      const row = await fetchCloudProfileRow(tok);
      if (row) applyCloudRowToUI(row);
    });
  }

  window.AccountSystem = {
    isLoggedIn: () => authSession.mode === 'account' && Boolean(authSession.username && authSession.access_token),
    getUsername: () => authSession.username || '',
    openAuthModal,
    syncCurrentAccountSnapshot,
    recordCloudMatch,
    updateAuthUI,
  };
  updateAuthUI();

  // In-Game Pawn & Draw Settings Drawer Tabs
  const p5StTabs = document.getElementById('p5-st-tabs');
  function switchSettingsTab(tabKey) {
    if (!p5StTabs) return;
    p5StTabs.querySelectorAll('.p5-st-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.stab === tabKey);
    });
    ['visual', 'audio', 'system'].forEach((k) => {
      document.getElementById(`stab-${k}`)?.classList.toggle('active', k === tabKey);
    });
  }
  p5StTabs?.addEventListener('click', (e) => {
    const tab = e.target.closest('.p5-st-tab');
    if (tab) switchSettingsTab(tab.dataset.stab);
  });

  // Lobby Utility Shortcuts
  document.getElementById('lobby-btn-rules')?.addEventListener('click', () => {
    document.getElementById('btn-rules')?.click();
  });

  // Tabbed Rules Modal Switcher
  const rulesTabsEl = document.getElementById('rules-tabs');
  rulesTabsEl?.addEventListener('click', (e) => {
    const tab = e.target.closest('.rules-tab');
    if (!tab) return;
    const key = tab.dataset.rtab;
    rulesTabsEl.querySelectorAll('.rules-tab').forEach((b) => {
      b.classList.toggle('active', b === tab);
    });
    ['hybrid', 'variants', 'modes'].forEach((k) => {
      document.getElementById(`rtab-${k}`)?.classList.toggle('active', k === key);
    });
  });
  document.getElementById('lobby-btn-report')?.addEventListener('click', () => {
    document.getElementById('btn-report')?.click();
  });
  document.getElementById('lobby-btn-settings')?.addEventListener('click', () => {
    switchSettingsTab('system');
    settingsModal.classList.remove('hidden');
  });
  document.getElementById('btn-arena-more')?.addEventListener('click', () => {
    settingsModal.classList.remove('hidden');
  });
  document.getElementById('btn-close-settings')?.addEventListener('click', () => {
    settingsModal.classList.add('hidden');
  });
  document.getElementById('btn-close-settings-top')?.addEventListener('click', () => {
    settingsModal.classList.add('hidden');
  });
  settingsModal?.addEventListener('click', (e) => {
    if (e.target === settingsModal) settingsModal.classList.add('hidden');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && settingsModal && !settingsModal.classList.contains('hidden')) {
      settingsModal.classList.add('hidden');
    }
  });

  // Customize Profile Modal Logic
  let draftAvatar = profile.avatar;
  let draftAvatarImg = profile.avatarImg || '';
  let draftPrefSide = profile.prefSide;
  let draftSkin = profile.skin;
  let draftFx = profile.cursorFx || 'gold';
  const modalFxDots = document.getElementById('modal-fx-dots');
  const avatarUploadPreview = document.getElementById('avatar-upload-preview');
  const inputAvatarFile = document.getElementById('input-avatar-file');
  const btnClearAvatarImg = document.getElementById('btn-clear-avatar-img');
  const avatarUploadHint = document.getElementById('avatar-upload-hint');

  function syncAvatarPreviewUI() {
    renderAvatarEl(avatarUploadPreview, draftAvatar, draftAvatarImg);
    btnClearAvatarImg?.classList.toggle('hidden', !draftAvatarImg);
    avatarPickerGrid?.querySelectorAll('.avatar-choice').forEach((b) => {
      b.classList.toggle('active', !draftAvatarImg && b.dataset.avatar === draftAvatar);
    });
  }

  function openCustomizeModal() {
    draftAvatar = profile.avatar;
    draftAvatarImg = profile.avatarImg || '';
    draftPrefSide = profile.prefSide;
    draftSkin = profile.skin;
    draftFx = profile.cursorFx || 'gold';

    inputPlayerName.value = profile.name;
    chkShowTips.checked = Boolean(profile.showTips);
    if (avatarUploadHint) {
      avatarUploadHint.textContent = 'Hỗ trợ JPG, PNG, WebP — tự cắt vuông & lưu sẵn trên máy.';
    }
    syncAvatarPreviewUI();

    custPrefSide.querySelectorAll('[data-pref-side]').forEach((b) => {
      b.classList.toggle('active', b.dataset.prefSide === draftPrefSide);
    });
    modalSkinCards.querySelectorAll('.skin-card').forEach((b) => {
      b.classList.toggle('active', b.dataset.skin === draftSkin);
    });
    modalFxDots?.querySelectorAll('.fx-chip').forEach((b) => {
      b.classList.toggle('active', b.dataset.fx === draftFx);
    });

    customizeModal.classList.remove('hidden');
  }

  inputAvatarFile?.addEventListener('change', async () => {
    const file = inputAvatarFile.files?.[0];
    if (!file) return;
    try {
      draftAvatarImg = await compressAvatarFile(file);
      syncAvatarPreviewUI();
      if (avatarUploadHint) avatarUploadHint.textContent = '✅ Đã tải ảnh thành công! Bấm "Lưu Hồ Sơ" để áp dụng.';
    } catch (err) {
      if (avatarUploadHint) avatarUploadHint.textContent = `❌ ${err.message || 'Không tải được ảnh.'}`;
    } finally {
      inputAvatarFile.value = '';
    }
  });

  btnClearAvatarImg?.addEventListener('click', () => {
    draftAvatarImg = '';
    syncAvatarPreviewUI();
    if (avatarUploadHint) avatarUploadHint.textContent = 'Đã xoá ảnh — đang dùng icon Linh Thú.';
  });

  document.getElementById('btn-open-customize')?.addEventListener('click', openCustomizeModal);
  document.getElementById('btn-edit-profile')?.addEventListener('click', openCustomizeModal);
  document.getElementById('btn-arena-customize')?.addEventListener('click', () => {
    settingsModal?.classList.add('hidden');
    openCustomizeModal();
  });

  document.getElementById('btn-close-customize')?.addEventListener('click', () => {
    body.setAttribute('data-board-skin', profile.skin);
    body.setAttribute('data-cursor-fx', profile.cursorFx || 'gold');
    customizeModal.classList.add('hidden');
  });
  customizeModal?.addEventListener('click', (e) => {
    if (e.target === customizeModal) {
      body.setAttribute('data-board-skin', profile.skin);
      body.setAttribute('data-cursor-fx', profile.cursorFx || 'gold');
      customizeModal.classList.add('hidden');
    }
  });

  avatarPickerGrid?.addEventListener('click', (e) => {
    const btn = e.target.closest('.avatar-choice');
    if (!btn) return;
    draftAvatar = btn.dataset.avatar;
    draftAvatarImg = '';
    syncAvatarPreviewUI();
  });

  custPrefSide?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pref-side]');
    if (!btn) return;
    draftPrefSide = btn.dataset.prefSide;
    custPrefSide.querySelectorAll('[data-pref-side]').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
  });

  modalSkinCards?.addEventListener('click', (e) => {
    const card = e.target.closest('.skin-card');
    if (!card) return;
    draftSkin = card.dataset.skin;
    body.setAttribute('data-board-skin', draftSkin); // instant live preview!
    modalSkinCards.querySelectorAll('.skin-card').forEach((b) => {
      b.classList.toggle('active', b === card);
    });
  });

  modalFxDots?.addEventListener('click', (e) => {
    const chip = e.target.closest('.fx-chip');
    if (!chip) return;
    draftFx = chip.dataset.fx;
    body.setAttribute('data-cursor-fx', draftFx);
    modalFxDots.querySelectorAll('.fx-chip').forEach((b) => {
      b.classList.toggle('active', b === chip);
    });
  });

  document.getElementById('btn-save-customize')?.addEventListener('click', () => {
    const cleanName = (inputPlayerName.value || '').trim().slice(0, 24) || 'Kỳ Thủ Đông Tây';
    profile.name = cleanName;
    profile.avatar = draftAvatar;
    profile.avatarImg = draftAvatarImg;
    profile.prefSide = draftPrefSide;
    profile.skin = draftSkin;
    profile.cursorFx = draftFx;
    profile.showTips = chkShowTips.checked;
    wizSide = profile.prefSide;
    if (lobbyP1Name) lobbyP1Name.value = profile.name;

    saveProfile();
    applyProfileUI();
    renderWizard();
    customizeModal.classList.add('hidden');
  });

  // Persist manual toggle of Quick Tips in Arena
  tipsDetails?.addEventListener('toggle', () => {
    profile.showTips = tipsDetails.open;
    saveProfile();
  });

  // Unified Floating History & Chat Toggle (On-Demand Popover from Top Bar!)
  const floatingHistoryPanel = document.getElementById('floating-history-panel');
  const btnToggleHistory = document.getElementById('btn-toggle-history');
  const btnCloseHistory = document.getElementById('btn-close-history');

  function setHistoryPanelOpen(open) {
    if (!floatingHistoryPanel) return;
    floatingHistoryPanel.classList.toggle('hidden', !open);
    btnToggleHistory?.classList.toggle('active', open);
  }

  btnToggleHistory?.addEventListener('click', () => {
    const isHidden = floatingHistoryPanel?.classList.contains('hidden');
    setHistoryPanelOpen(Boolean(isHidden));
  });
  btnCloseHistory?.addEventListener('click', () => setHistoryPanelOpen(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && floatingHistoryPanel && !floatingHistoryPanel.classList.contains('hidden')) {
      setHistoryPanelOpen(false);
    }
  });
  btnBackLobby?.addEventListener('click', () => setHistoryPanelOpen(false));

  const dockTabsEl = document.getElementById('dock-tabs');
  function switchDockTab(tabKey) {
    if (!dockTabsEl) return;
    dockTabsEl.querySelectorAll('.dock-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabKey);
    });
    ['log', 'chat'].forEach((k) => {
      document.getElementById(`pane-${k}`)?.classList.toggle('active', k === tabKey);
    });
  }

  dockTabsEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('.dock-tab');
    if (!btn) return;
    switchDockTab(btn.dataset.tab);
  });

  function syncDockChatTabVisibility() {
    const chatTabBtn = dockTabsEl?.querySelector('[data-tab="chat"]');
    if (!chatTabBtn) return;
    const isOnline = typeof gameMode !== 'undefined' && gameMode === 'online';
    chatTabBtn.classList.toggle('hidden', !isOnline);
    if (!isOnline && chatTabBtn.classList.contains('active')) {
      switchDockTab('log');
    }
  }

  // Observe turn & AI changes in Arena so Combatant docks & tabs stay live-synced!
  const turnTextNode = document.getElementById('turn-text');
  if (turnTextNode && typeof MutationObserver !== 'undefined') {
    const obs = new MutationObserver(() => {
      updateArenaCombatants();
      syncDockChatTabVisibility();
    });
    obs.observe(turnTextNode, { childList: true, characterData: true, subtree: true });
  }
  document.getElementById('sel-ai-level')?.addEventListener('change', updateArenaCombatants);
  document.getElementById('sel-ai-side')?.addEventListener('change', updateArenaCombatants);

  // Initialize Demo
  syncAISelectsFromEngine();
  applyProfileUI();
  renderWizard();
  syncDockChatTabVisibility();

  // If opened via invite link (?room=CODE or ?room4p=CODE), bypass lobby directly into Arena!
  const params = new URLSearchParams(window.location.search);
  if (params.get('room') || params.get('room4p')) {
    hasActiveSession = true;
    body.classList.remove('in-lobby');
    body.classList.add('in-arena');
    if (params.get('room4p')) {
      arenaMatchTitle.textContent = VARIANT_META.chess4p.title;
      arenaMatchSub.textContent = '🌐 Phòng 4P';
    } else {
      arenaMatchTitle.textContent = VARIANT_META.hybrid.title;
      arenaMatchSub.textContent = '🌐 Phòng Online';
    }
  }

  // ===================== INTERACTIVE CURSOR VFX & AMBIENT SPIRIT EMBERS =====================
  function detectMobilePerf() {
    const ua = navigator.userAgent || '';
    return (
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      (navigator.maxTouchPoints > 0 && window.innerWidth <= 1280) ||
      Math.min(window.innerWidth, window.innerHeight) <= 620 ||
      window.innerWidth <= 920 ||
      /Android|iPhone|iPad|iPod|Mobile|BlueStacks|Tablet/i.test(ua)
    );
  }
  let isMobilePerf = detectMobilePerf();
  body.classList.toggle('is-mobile-perf', isMobilePerf);

  (() => {
    const bgCanvas = document.getElementById('bg-ambient-canvas');
    const fxCanvas = document.getElementById('cursor-fx-canvas');
    if (!bgCanvas || !fxCanvas) return;

    const bgCtx = bgCanvas.getContext('2d');
    const fxCtx = fxCanvas.getContext('2d');

    let W = window.innerWidth;
    let H = window.innerHeight;
    let lastBgTick = 0;
    let bgClearedInArena = false;

    function resizeCanvases() {
      isMobilePerf = detectMobilePerf();
      body.classList.toggle('is-mobile-perf', isMobilePerf);
      const dpr = isMobilePerf ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      bgCanvas.width = Math.floor(W * dpr);
      bgCanvas.height = Math.floor(H * dpr);
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (isMobilePerf) {
        fxCanvas.width = 0;
        fxCanvas.height = 0;
      } else {
        fxCanvas.width = Math.floor(W * dpr);
        fxCanvas.height = Math.floor(H * dpr);
        fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      bgClearedInArena = false;
    }
    resizeCanvases();
    window.addEventListener('resize', resizeCanvases, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(resizeCanvases, 120), { passive: true });

    const FX_PALETTES = {
      gold: {
        ribbon: 'rgba(245, 194, 88, 0.52)',
        glow: '#f5b942',
        sparks: ['#fde68a', '#f59e0b', '#93c5fd', '#ffffff'],
      },
      thunder: {
        ribbon: 'rgba(167, 139, 250, 0.58)',
        glow: '#8b5cf6',
        sparks: ['#c4b5fd', '#38bdf8', '#e879f9', '#ffffff'],
      },
      fire: {
        ribbon: 'rgba(251, 113, 133, 0.55)',
        glow: '#f97316',
        sparks: ['#fda4af', '#fb923c', '#fde047', '#ffedd5'],
      },
    };

    const SKIN_AMBIENT = {
      wood: ['#f5b942', '#e07a5f', '#93c5fd'],
      sakura: ['#fbcfe8', '#f472b6', '#f9a8d4'],
      galaxy: ['#c4b5fd', '#38bdf8', '#e879f9'],
      aurora: ['#5eead4', '#38bdf8', '#a5f3fc'],
      volcano: ['#fb923c', '#facc15', '#ef4444'],
      jade: ['#6ee7b7', '#34d399', '#a7f3d0'],
    };

    const GLYPHS = ['✦', '⚔', '♔', '帥', '炮', '♕', '✧'];

    // Background Floating Spirit Orbs / Embers / Snowflakes
    const embers = Array.from({ length: 56 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 1.2 + Math.random() * 2.8,
      vy: -(0.22 + Math.random() * 0.52),
      vx: (Math.random() - 0.5) * 0.34,
      phase: Math.random() * Math.PI * 2,
      colorIdx: Math.floor(Math.random() * 3),
    }));

    // Falling 3D-Tumbling Sakura Petals
    const petals = Array.from({ length: 44 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      size: 5 + Math.random() * 6,
      vx: -(0.45 + Math.random() * 0.7),
      vy: 0.65 + Math.random() * 0.95,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.045,
      sway: Math.random() * Math.PI * 2,
      tone: ['#fbcfe8', '#f9a8d4', '#f472b6', '#ffe4e6'][Math.floor(Math.random() * 4)],
    }));

    // Twinkling Deep-Space Stars + Shooting Meteors + Interactive Space Ripples & Burst Particles
    const stars = Array.from({ length: 82 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 0.7 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
      color: ['#ffffff', '#bae6fd', '#e9d5ff', '#fef08a'][Math.floor(Math.random() * 4)],
    }));
    const meteors = [];
    const spaceRipples = [];
    const spaceBursts = [];
    let lastMeteorSpawn = 0;
    let prevPointerX = -999;
    let prevPointerY = -999;
    let pointerVX = 0;
    let pointerVY = 0;

    // Cursor Trail & Burst State
    const trail = [];
    const sparks = [];
    const rings = [];
    const glyphs = [];
    let lastX = -100;
    let lastY = -100;

    function currentFxMode() {
      return body.getAttribute('data-cursor-fx') || profile.cursorFx || 'gold';
    }

    // Dynamic Spotlight CSS Variables + 3D Card Tilt + Magnetic Astral Reticle
    const reticleEl = document.getElementById('cursor-reticle');
    let rafSpotPending = false;
    let mouseX = -999;
    let mouseY = -999;
    let retX = -999;
    let retY = -999;
    let reticleShown = false;

    const INTERACTIVE_SEL = 'button, a, select, input, summary, .choice-card, .side-pill, .cell, .fp-cell';

    function updateCardSpotlights() {
      rafSpotPending = false;
      const targets = document.querySelectorAll(
        '.lobby-brand-block:hover, .profile-card:hover, .wizard-step-card:hover, .choice-card:hover, .side-pill:hover, .card:hover'
      );
      targets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const lx = mouseX - rect.left;
        const ly = mouseY - rect.top;
        el.style.setProperty('--mx', `${lx.toFixed(1)}px`);
        el.style.setProperty('--my', `${ly.toFixed(1)}px`);

        if (el.classList.contains('choice-card')) {
          const nx = (lx / (rect.width || 1)) - 0.5;
          const ny = (ly / (rect.height || 1)) - 0.5;
          el.style.setProperty('--rx', `${(-ny * 7).toFixed(2)}deg`);
          el.style.setProperty('--ry', `${(nx * 9).toFixed(2)}deg`);
        }
      });
    }

    document.querySelectorAll('.choice-card').forEach((card) => {
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });

    window.addEventListener('pointermove', (e) => {
      if (isMobilePerf || e.pointerType === 'touch') return;
      if (prevPointerX > -500) {
        pointerVX = Math.max(-24, Math.min(24, e.clientX - prevPointerX));
        pointerVY = Math.max(-24, Math.min(24, e.clientY - prevPointerY));
      }
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!reticleShown && reticleEl) {
        retX = mouseX;
        retY = mouseY;
        reticleShown = true;
        reticleEl.classList.add('visible');
      }
      if (reticleEl) {
        const isInteractive = Boolean(e.target && e.target.closest && e.target.closest(INTERACTIVE_SEL));
        reticleEl.classList.toggle('is-hovering', isInteractive);
      }

      if (!rafSpotPending) {
        rafSpotPending = true;
        requestAnimationFrame(updateCardSpotlights);
      }

      const mode = currentFxMode();
      if (mode === 'off') return;

      const pal = FX_PALETTES[mode] || FX_PALETTES.gold;
      const dx = mouseX - lastX;
      const dy = mouseY - lastY;
      const dist = Math.hypot(dx, dy);

      trail.push({ x: mouseX, y: mouseY, life: 1 });
      if (trail.length > 22) trail.shift();

      if (dist > 5) {
        lastX = mouseX;
        lastY = mouseY;
        const count = mode === 'thunder' ? 2 : 1;
        for (let i = 0; i < count; i++) {
          sparks.push({
            x: mouseX + (Math.random() - 0.5) * 8,
            y: mouseY + (Math.random() - 0.5) * 8,
            vx: (Math.random() - 0.5) * 1.6 - dx * 0.025,
            vy: (Math.random() - 0.5) * 1.6 - (mode === 'fire' ? 1.1 : 0.25),
            r: 1.3 + Math.random() * 2.2,
            life: 1,
            decay: 0.026 + Math.random() * 0.022,
            color: pal.sparks[Math.floor(Math.random() * pal.sparks.length)],
          });
        }
        if (sparks.length > 130) sparks.splice(0, sparks.length - 130);
      }
    }, { passive: true });

    window.addEventListener('pointerdown', (e) => {
      if (isMobilePerf || e.pointerType === 'touch') return;
      if (reticleEl) reticleEl.classList.add('is-clicking');
      const px = e.clientX;
      const py = e.clientY;

      // Interactive Space FX click reaction (works even if cursor trail is off!)
      const activeSpaceFx = body.getAttribute('data-space-fx') || profile.spaceFx || 'spirit';
      if (activeSpaceFx !== 'off') {
        const ripColor =
          activeSpaceFx === 'sakura' ? '#f472b6' :
          activeSpaceFx === 'meteor' ? '#7dd3fc' :
          activeSpaceFx === 'snow'   ? '#67e8f9' :
          activeSpaceFx === 'ember'  ? '#fb923c' : '#fde68a';
        spaceRipples.push({ x: px, y: py, r: 8, maxR: 165, life: 1, color: ripColor });
        if (spaceRipples.length > 6) spaceRipples.shift();

        if (activeSpaceFx === 'sakura') {
          for (let k = 0; k < 8; k++) {
            const a = (Math.PI * 2 * k) / 8 + Math.random() * 0.4;
            const sp = 1.6 + Math.random() * 2.6;
            spaceBursts.push({
              kind: 'petal', x: px, y: py,
              vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6,
              size: 5 + Math.random() * 5, rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 0.14, life: 1,
              color: ['#fbcfe8', '#f9a8d4', '#f472b6', '#ffe4e6'][k % 4],
            });
          }
        } else if (activeSpaceFx === 'meteor') {
          meteors.push({
            x: px + 260,
            y: Math.max(-40, py - 150),
            vx: -11.5,
            vy: 6.8,
            len: 140,
            life: 1,
            color: Math.random() < 0.5 ? '#7dd3fc' : '#e879f9',
          });
        } else if (activeSpaceFx === 'ember') {
          for (let k = 0; k < 12; k++) {
            const a = (Math.PI * 2 * k) / 12 + Math.random() * 0.3;
            const sp = 1.8 + Math.random() * 3.4;
            spaceBursts.push({
              kind: 'ember', x: px, y: py,
              vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.8,
              size: 2 + Math.random() * 2.6, life: 1,
              color: ['#fde047', '#fb923c', '#ef4444'][k % 3],
            });
          }
        } else if (activeSpaceFx === 'snow' || activeSpaceFx === 'spirit') {
          // Repel nearby snowflakes / spirit fireflies outward with a wave!
          for (let i = 0; i < embers.length; i++) {
            const em = embers[i];
            const dx = em.x - px;
            const dy = em.y - py;
            const d = Math.hypot(dx, dy);
            if (d > 1 && d < 210) {
              const force = (1 - d / 210) * 5.2;
              em.ix = (em.ix || 0) + (dx / d) * force;
              em.iy = (em.iy || 0) + (dy / d) * force;
            }
          }
        }
        if (spaceBursts.length > 60) spaceBursts.splice(0, spaceBursts.length - 60);
      }

      const mode = currentFxMode();
      if (mode === 'off') return;
      const pal = FX_PALETTES[mode] || FX_PALETTES.gold;
      const x = px;
      const y = py;

      rings.push({
        x,
        y,
        r: 4,
        maxR: 38,
        life: 1,
        color: pal.glow,
      });

      glyphs.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y - 6,
        vy: -1.15,
        life: 1,
        char: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        color: pal.sparks[0],
      });

      for (let i = 0; i < 11; i++) {
        const ang = (Math.PI * 2 * i) / 11 + (Math.random() - 0.5) * 0.3;
        const spd = 1.4 + Math.random() * 2.6;
        sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 1.8 + Math.random() * 2.2,
          life: 1,
          decay: 0.03 + Math.random() * 0.02,
          color: pal.sparks[i % pal.sparks.length],
        });
      }
    }, { passive: true });

    window.addEventListener('pointerup', () => {
      if (reticleEl) reticleEl.classList.remove('is-clicking');
    }, { passive: true });

    function tick(now) {
      if (document.hidden) {
        requestAnimationFrame(tick);
        return;
      }

      // Ultra-lightweight Mobile Performance Mode: 20fps, 16 particles, ZERO shadowBlur, paused in-arena!
      if (isMobilePerf) {
        if (body.classList.contains('in-arena')) {
          if (!bgClearedInArena) {
            bgCtx.clearRect(0, 0, W, H);
            bgClearedInArena = true;
          }
          requestAnimationFrame(tick);
          return;
        }
        bgClearedInArena = false;
        if (now - lastBgTick < 50) {
          requestAnimationFrame(tick);
          return;
        }
        lastBgTick = now;
        bgCtx.clearRect(0, 0, W, H);
        const spaceFxM = body.getAttribute('data-space-fx') || profile.spaceFx || 'spirit';
        if (spaceFxM !== 'off') {
          const skinKeyM = body.getAttribute('data-board-skin') || 'wood';
          const ambColorsM = SKIN_AMBIENT[skinKeyM] || SKIN_AMBIENT.wood;
          const countM = Math.min(16, embers.length);
          for (let i = 0; i < countM; i++) {
            const em = embers[i];
            em.y += em.vy * 1.4;
            em.x += em.vx * 1.2 + Math.sin(now * 0.001 + em.phase) * 0.2;
            if (em.y < -10) { em.y = H + 10; em.x = Math.random() * W; }
            if (em.x < -10) em.x = W + 10;
            if (em.x > W + 10) em.x = -10;
            bgCtx.globalAlpha = 0.28 + 0.32 * (0.5 + 0.5 * Math.sin(now * 0.002 + em.phase));
            bgCtx.fillStyle = ambColorsM[em.colorIdx % ambColorsM.length];
            bgCtx.beginPath();
            bgCtx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
            bgCtx.fill();
          }
          bgCtx.globalAlpha = 1;
        }
        requestAnimationFrame(tick);
        return;
      }

      const mode = currentFxMode();
      bgCtx.clearRect(0, 0, W, H);
      fxCtx.clearRect(0, 0, W, H);

      if (reticleShown && reticleEl && mode !== 'off') {
        retX += (mouseX - retX) * 0.24;
        retY += (mouseY - retY) * 0.24;
        reticleEl.style.transform = `translate3d(${retX.toFixed(1)}px, ${retY.toFixed(1)}px, 0)`;
      }

      // 1. Render Interactive 60fps Dynamic Space FX (Spirit / Sakura / Meteor / Snow+Aurora / Ember)
      pointerVX *= 0.88;
      pointerVY *= 0.88;
      const hasPtr = mouseX > -200 && mouseY > -200;
      const spaceFx = body.getAttribute('data-space-fx') || profile.spaceFx || 'spirit';
      if (spaceFx !== 'off') {
        const skinKey = body.getAttribute('data-board-skin') || 'wood';
        const ambColors = SKIN_AMBIENT[skinKey] || SKIN_AMBIENT.wood;

        if (spaceFx === 'sakura') {
          for (let i = 0; i < petals.length; i++) {
            const p = petals[i];
            if (hasPtr) {
              const dx = p.x - mouseX;
              const dy = p.y - mouseY;
              const d = Math.hypot(dx, dy);
              if (d > 1 && d < 155) {
                const inf = (1 - d / 155);
                p.ix = (p.ix || 0) + (dx / d) * inf * 0.65 + pointerVX * inf * 0.14;
                p.iy = (p.iy || 0) + (dy / d) * inf * 0.55 + pointerVY * inf * 0.14;
                p.rot += inf * 0.12;
              }
            }
            p.ix = (p.ix || 0) * 0.94;
            p.iy = (p.iy || 0) * 0.94;
            p.x += p.vx + p.ix + Math.sin(now * 0.0014 + p.sway) * 0.55;
            p.y += p.vy + p.iy;
            p.rot += p.vrot;
            if (p.y > H + 24 || p.x < -28 || p.x > W + 160) {
              p.y = -14 - Math.random() * 30;
              p.x = Math.random() * (W + 140);
              p.ix = 0; p.iy = 0;
            }
            const flip = 0.45 + 0.55 * Math.abs(Math.cos(now * 0.002 + p.sway));
            bgCtx.save();
            bgCtx.translate(p.x, p.y);
            bgCtx.rotate(p.rot);
            bgCtx.scale(1, flip);
            bgCtx.globalAlpha = 0.72;
            bgCtx.fillStyle = p.tone;
            bgCtx.shadowBlur = 10;
            bgCtx.shadowColor = '#f472b6';
            bgCtx.beginPath();
            bgCtx.moveTo(0, -p.size);
            bgCtx.bezierCurveTo(p.size * 0.9, -p.size * 0.5, p.size * 0.8, p.size * 0.7, 0, p.size);
            bgCtx.bezierCurveTo(-p.size * 0.8, p.size * 0.7, -p.size * 0.9, -p.size * 0.5, 0, -p.size);
            bgCtx.fill();
            bgCtx.restore();
          }
        } else if (spaceFx === 'meteor') {
          const nearStars = [];
          for (let i = 0; i < stars.length; i++) {
            const st = stars[i];
            let boost = 0;
            if (hasPtr) {
              const d = Math.hypot(st.x - mouseX, st.y - mouseY);
              if (d < 155) {
                boost = 1 - d / 155;
                nearStars.push({ st, boost });
              }
            }
            const tw = Math.min(1, 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(now * 0.0028 + st.phase)) + boost * 0.55);
            bgCtx.save();
            bgCtx.globalAlpha = tw;
            bgCtx.fillStyle = st.color;
            if (boost > 0.1) {
              bgCtx.shadowBlur = 12;
              bgCtx.shadowColor = '#7dd3fc';
            }
            bgCtx.beginPath();
            bgCtx.arc(st.x, st.y, st.r * (1 + boost * 0.95), 0, Math.PI * 2);
            bgCtx.fill();
            bgCtx.restore();
          }
          // Interactive Constellation Web around player's cursor!
          if (hasPtr && nearStars.length > 0) {
            bgCtx.save();
            bgCtx.lineWidth = 1;
            for (let i = 0; i < nearStars.length; i++) {
              const a = nearStars[i];
              bgCtx.strokeStyle = `rgba(125, 211, 252, ${(a.boost * 0.42).toFixed(3)})`;
              bgCtx.beginPath();
              bgCtx.moveTo(mouseX, mouseY);
              bgCtx.lineTo(a.st.x, a.st.y);
              bgCtx.stroke();
              for (let j = i + 1; j < nearStars.length; j++) {
                const b = nearStars[j];
                const d2 = Math.hypot(a.st.x - b.st.x, a.st.y - b.st.y);
                if (d2 < 110) {
                  bgCtx.strokeStyle = `rgba(192, 132, 252, ${((1 - d2 / 110) * 0.32).toFixed(3)})`;
                  bgCtx.beginPath();
                  bgCtx.moveTo(a.st.x, a.st.y);
                  bgCtx.lineTo(b.st.x, b.st.y);
                  bgCtx.stroke();
                }
              }
            }
            bgCtx.restore();
          }
          if (now - lastMeteorSpawn > 950 && meteors.length < 6) {
            lastMeteorSpawn = now;
            meteors.push({
              x: W * (0.25 + Math.random() * 0.85),
              y: -20 + Math.random() * (H * 0.25),
              vx: -(7 + Math.random() * 5),
              vy: 4.5 + Math.random() * 3.5,
              len: 85 + Math.random() * 90,
              life: 1,
              color: Math.random() < 0.5 ? '#7dd3fc' : '#e879f9',
            });
          }
          for (let i = meteors.length - 1; i >= 0; i--) {
            const m = meteors[i];
            m.x += m.vx;
            m.y += m.vy;
            m.life -= 0.016;
            if (m.life <= 0 || m.x < -150 || m.y > H + 150) {
              meteors.splice(i, 1);
              continue;
            }
            const grad = bgCtx.createLinearGradient(m.x, m.y, m.x - m.vx * 11, m.y - m.vy * 11);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.35, m.color);
            grad.addColorStop(1, 'transparent');
            bgCtx.save();
            bgCtx.globalAlpha = Math.min(1, m.life * 1.3);
            bgCtx.strokeStyle = grad;
            bgCtx.lineWidth = 2.4;
            bgCtx.lineCap = 'round';
            bgCtx.shadowBlur = 14;
            bgCtx.shadowColor = m.color;
            bgCtx.beginPath();
            bgCtx.moveTo(m.x, m.y);
            bgCtx.lineTo(m.x - m.vx * 11, m.y - m.vy * 11);
            bgCtx.stroke();
            bgCtx.restore();
          }
        } else if (spaceFx === 'snow') {
          // Interactive Northern Aurora Wave bending gently toward pointer
          const ptrNormX = hasPtr ? (mouseX / (W || 1)) : 0.5;
          bgCtx.save();
          const aGrad = bgCtx.createLinearGradient(0, 0, W, H * 0.4);
          aGrad.addColorStop(0, 'rgba(45, 212, 191, 0.11)');
          aGrad.addColorStop(Math.max(0.15, Math.min(0.85, ptrNormX)), 'rgba(56, 189, 248, 0.18)');
          aGrad.addColorStop(1, 'rgba(129, 140, 248, 0.09)');
          bgCtx.fillStyle = aGrad;
          bgCtx.beginPath();
          bgCtx.moveTo(0, 0);
          for (let sx = 0; sx <= W; sx += 70) {
            const ptrPull = hasPtr ? Math.exp(-Math.pow((sx - mouseX) / 220, 2)) * 28 : 0;
            const sy = H * 0.16 + ptrPull + Math.sin(sx * 0.004 + now * 0.0009) * 34 + Math.cos(sx * 0.008 - now * 0.0006) * 18;
            bgCtx.lineTo(sx, sy);
          }
          bgCtx.lineTo(W, 0);
          bgCtx.closePath();
          bgCtx.fill();
          bgCtx.restore();

          for (let i = 0; i < embers.length; i++) {
            const fl = embers[i];
            let glowBoost = 0;
            if (hasPtr) {
              const dx = fl.x - mouseX;
              const dy = fl.y - mouseY;
              const d = Math.hypot(dx, dy);
              if (d > 1 && d < 145) {
                glowBoost = 1 - d / 145;
                // Gentle frost swirl around pointer
                fl.ix = (fl.ix || 0) + (-dy / d) * glowBoost * 0.45 + pointerVX * glowBoost * 0.1;
                fl.iy = (fl.iy || 0) + (dx / d) * glowBoost * 0.35 + pointerVY * glowBoost * 0.1;
              }
            }
            fl.ix = (fl.ix || 0) * 0.93;
            fl.iy = (fl.iy || 0) * 0.93;
            fl.y += Math.abs(fl.vy) * 1.45 + 0.35 + fl.iy;
            fl.x += Math.sin(now * 0.0012 + fl.phase) * 0.55 + fl.ix;
            if (fl.y > H + 12) { fl.y = -10; fl.x = Math.random() * W; fl.ix = 0; fl.iy = 0; }
            if (fl.x < -12) fl.x = W + 12;
            if (fl.x > W + 12) fl.x = -12;
            bgCtx.save();
            bgCtx.globalAlpha = Math.min(1, 0.45 + 0.35 * Math.sin(now * 0.002 + fl.phase) + glowBoost * 0.4);
            bgCtx.fillStyle = glowBoost > 0.2 ? '#ffffff' : '#e0f2fe';
            bgCtx.shadowBlur = 10 + glowBoost * 12;
            bgCtx.shadowColor = '#38bdf8';
            bgCtx.beginPath();
            bgCtx.arc(fl.x, fl.y, fl.r * (1.15 + glowBoost * 0.55), 0, Math.PI * 2);
            bgCtx.fill();
            bgCtx.restore();
          }
        } else if (spaceFx === 'ember') {
          const emberPal = ['#fde047', '#fb923c', '#ef4444'];
          for (let i = 0; i < embers.length; i++) {
            const em = embers[i];
            let heat = 0;
            if (hasPtr) {
              const dx = em.x - mouseX;
              const dy = em.y - mouseY;
              const d = Math.hypot(dx, dy);
              if (d > 1 && d < 155) {
                heat = 1 - d / 155;
                em.ix = (em.ix || 0) + pointerVX * heat * 0.16 + (dx / d) * heat * 0.45;
                em.iy = (em.iy || 0) - heat * 0.85 + pointerVY * heat * 0.12;
              }
            }
            em.ix = (em.ix || 0) * 0.93;
            em.iy = (em.iy || 0) * 0.93;
            em.y += em.vy * 2.2 - 0.35 + em.iy;
            em.x += em.vx * 1.6 + Math.sin(now * 0.0025 + em.phase) * 0.65 + em.ix;
            if (em.y < -12) { em.y = H + 12; em.x = Math.random() * W; em.ix = 0; em.iy = 0; }
            if (em.x < -12) em.x = W + 12;
            if (em.x > W + 12) em.x = -12;
            const alpha = Math.min(1, 0.38 + 0.52 * (0.5 + 0.5 * Math.sin(now * 0.005 + em.phase)) + heat * 0.35);
            bgCtx.save();
            bgCtx.globalAlpha = alpha;
            bgCtx.fillStyle = heat > 0.35 ? '#fef08a' : emberPal[em.colorIdx % 3];
            bgCtx.shadowBlur = 14 + heat * 10;
            bgCtx.shadowColor = '#f97316';
            bgCtx.beginPath();
            bgCtx.arc(em.x, em.y, em.r * (1.05 + heat * 0.6), 0, Math.PI * 2);
            bgCtx.fill();
            bgCtx.restore();
          }
        } else {
          // Interactive Spirit Fireflies (Linh Khí): gently gravitate & orbit around player's cursor!
          for (let i = 0; i < embers.length; i++) {
            const em = embers[i];
            let aura = 0;
            if (hasPtr) {
              const dx = mouseX - em.x;
              const dy = mouseY - em.y;
              const d = Math.hypot(dx, dy);
              if (d > 28 && d < 190) {
                aura = 1 - d / 190;
                // Gentle attraction + tangential orbit
                em.ix = (em.ix || 0) + (dx / d) * aura * 0.22 + (-dy / d) * aura * 0.18;
                em.iy = (em.iy || 0) + (dy / d) * aura * 0.22 + (dx / d) * aura * 0.18;
              }
            }
            em.ix = (em.ix || 0) * 0.94;
            em.iy = (em.iy || 0) * 0.94;
            em.y += em.vy + em.iy;
            em.x += em.vx + Math.sin(now * 0.001 + em.phase) * 0.22 + em.ix;
            if (em.y < -10) { em.y = H + 10; em.x = Math.random() * W; em.ix = 0; em.iy = 0; }
            if (em.y > H + 14) { em.y = -10; em.x = Math.random() * W; }
            if (em.x < -10) em.x = W + 10;
            if (em.x > W + 10) em.x = -10;

            const alpha = Math.min(1, 0.26 + 0.38 * (0.5 + 0.5 * Math.sin(now * 0.0022 + em.phase)) + aura * 0.45);
            bgCtx.save();
            bgCtx.globalAlpha = alpha;
            bgCtx.fillStyle = ambColors[em.colorIdx % ambColors.length];
            bgCtx.shadowBlur = 12 + aura * 12;
            bgCtx.shadowColor = bgCtx.fillStyle;
            bgCtx.beginPath();
            bgCtx.arc(em.x, em.y, em.r * (1 + aura * 0.65), 0, Math.PI * 2);
            bgCtx.fill();
            bgCtx.restore();
          }
        }

        // Render Interactive Space Ripples & Click Burst Particles
        for (let i = spaceRipples.length - 1; i >= 0; i--) {
          const rp = spaceRipples[i];
          rp.r += (rp.maxR - rp.r) * 0.11;
          rp.life -= 0.032;
          if (rp.life <= 0) { spaceRipples.splice(i, 1); continue; }
          bgCtx.save();
          bgCtx.globalAlpha = rp.life * 0.48;
          bgCtx.strokeStyle = rp.color;
          bgCtx.lineWidth = 2 * rp.life;
          bgCtx.shadowBlur = 12;
          bgCtx.shadowColor = rp.color;
          bgCtx.beginPath();
          bgCtx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          bgCtx.stroke();
          bgCtx.restore();
        }
        for (let i = spaceBursts.length - 1; i >= 0; i--) {
          const b = spaceBursts[i];
          b.x += b.vx;
          b.y += b.vy;
          b.vx *= 0.96;
          b.vy = b.kind === 'petal' ? b.vy * 0.96 + 0.04 : b.vy * 0.95 - 0.05;
          b.life -= 0.02;
          if (b.life <= 0) { spaceBursts.splice(i, 1); continue; }
          bgCtx.save();
          bgCtx.globalAlpha = b.life * 0.85;
          bgCtx.fillStyle = b.color;
          bgCtx.shadowBlur = 10;
          bgCtx.shadowColor = b.color;
          if (b.kind === 'petal') {
            b.rot += b.vrot;
            bgCtx.translate(b.x, b.y);
            bgCtx.rotate(b.rot);
            bgCtx.beginPath();
            bgCtx.moveTo(0, -b.size);
            bgCtx.bezierCurveTo(b.size * 0.85, -b.size * 0.4, b.size * 0.75, b.size * 0.6, 0, b.size);
            bgCtx.bezierCurveTo(-b.size * 0.75, b.size * 0.6, -b.size * 0.85, -b.size * 0.4, 0, -b.size);
            bgCtx.fill();
          } else {
            bgCtx.beginPath();
            bgCtx.arc(b.x, b.y, b.size * b.life, 0, Math.PI * 2);
            bgCtx.fill();
          }
          bgCtx.restore();
        }
      }

      // 2. Render Cursor Ribbon Trail
      if (mode !== 'off' && trail.length > 1) {
        const pal = FX_PALETTES[mode] || FX_PALETTES.gold;
        for (let i = 0; i < trail.length - 1; i++) {
          const p1 = trail[i];
          const p2 = trail[i + 1];
          const ratio = (i + 1) / trail.length;
          fxCtx.save();
          fxCtx.strokeStyle = pal.ribbon;
          fxCtx.globalAlpha = ratio * p2.life * 0.75;
          fxCtx.lineWidth = ratio * (mode === 'thunder' ? 3.2 : 4.2);
          fxCtx.lineCap = 'round';
          fxCtx.shadowBlur = 10;
          fxCtx.shadowColor = pal.glow;
          fxCtx.beginPath();
          if (mode === 'thunder' && ratio > 0.4) {
            // Slight electric jitter for Thunder mode!
            const jx = (Math.random() - 0.5) * 4.5;
            const jy = (Math.random() - 0.5) * 4.5;
            fxCtx.moveTo(p1.x, p1.y);
            fxCtx.lineTo((p1.x + p2.x) * 0.5 + jx, (p1.y + p2.y) * 0.5 + jy);
            fxCtx.lineTo(p2.x, p2.y);
          } else {
            fxCtx.moveTo(p1.x, p1.y);
            fxCtx.lineTo(p2.x, p2.y);
          }
          fxCtx.stroke();
          fxCtx.restore();
        }
      }

      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= 0.065;
        if (trail[i].life <= 0) trail.splice(i, 1);
      }

      // 3. Render Sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.96;
        s.vy *= 0.96;
        s.life -= s.decay;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        fxCtx.save();
        fxCtx.globalAlpha = s.life;
        fxCtx.fillStyle = s.color;
        fxCtx.shadowBlur = 8;
        fxCtx.shadowColor = s.color;
        fxCtx.beginPath();
        fxCtx.arc(s.x, s.y, s.r * s.life, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
      }

      // 4. Render Click Shockwave Rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const rg = rings[i];
        rg.r += (rg.maxR - rg.r) * 0.17;
        rg.life -= 0.05;
        if (rg.life <= 0) {
          rings.splice(i, 1);
          continue;
        }
        fxCtx.save();
        fxCtx.globalAlpha = rg.life * 0.8;
        fxCtx.strokeStyle = rg.color;
        fxCtx.lineWidth = 2 * rg.life;
        fxCtx.shadowBlur = 10;
        fxCtx.shadowColor = rg.color;
        fxCtx.beginPath();
        fxCtx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
        fxCtx.stroke();
        fxCtx.restore();
      }

      // 5. Render Floating Micro-Glyphs on Click
      for (let i = glyphs.length - 1; i >= 0; i--) {
        const g = glyphs[i];
        g.y += g.vy;
        g.life -= 0.028;
        if (g.life <= 0) {
          glyphs.splice(i, 1);
          continue;
        }
        fxCtx.save();
        fxCtx.globalAlpha = g.life;
        fxCtx.fillStyle = g.color;
        fxCtx.shadowBlur = 8;
        fxCtx.shadowColor = g.color;
        fxCtx.font = '700 14px "Segoe UI", sans-serif';
        fxCtx.textAlign = 'center';
        fxCtx.fillText(g.char, g.x, g.y);
        fxCtx.restore();
      }

      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  })();

  // ===================== AAA IN-GAME BATTLE VFX & 60FPS PIECE FLIGHT ENGINE =====================
  const battleCanvas = document.getElementById('battle-vfx-canvas');
  const battleIntroEl = document.getElementById('battle-intro-overlay');
  const dangerVignetteEl = document.getElementById('danger-vignette');
  let battleIntroTimer = null;

  // Procedural WebAudio Combat SFX (respects global soundEnabled from game.js)
  let battleAudioCtx = null;
  function playBattleSfx(kind) {
    if (typeof soundEnabled !== 'undefined' && !soundEnabled) return;
    if ((body.getAttribute('data-cursor-fx') || profile.cursorFx) === 'off') return;
    try {
      if (!battleAudioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        battleAudioCtx = new AC();
      }
      if (battleAudioCtx.state === 'suspended') battleAudioCtx.resume();
      const ctx = battleAudioCtx;
      const now = ctx.currentTime;

      if (kind === 'intro') {
        // Deep War Drum + Metallic Sword Unsheathe Ring
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(125, now);
        osc.frequency.exponentialRampToValueAtTime(36, now + 0.55);
        gain.gain.setValueAtTime(0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.62);

        const ring = ctx.createOscillator();
        const rGain = ctx.createGain();
        ring.type = 'sine';
        ring.frequency.setValueAtTime(920, now + 0.16);
        ring.frequency.exponentialRampToValueAtTime(1840, now + 0.42);
        rGain.gain.setValueAtTime(0.001, now);
        rGain.gain.setValueAtTime(0.14, now + 0.16);
        rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
        ring.connect(rGain).connect(ctx.destination);
        ring.start(now + 0.16);
        ring.stop(now + 0.78);
      } else if (kind === 'heavy_slash') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(68, now + 0.28);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.31);
      } else if (kind === 'cannon_boom') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(32, now + 0.38);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.42);
      }
    } catch (e) { /* ignore audio policy errors */ }
  }

  function cascadeBoardPieces(is4P = false) {
    const fxMode = body.getAttribute('data-cursor-fx') || profile.cursorFx || 'gold';
    if (fxMode === 'off') return;
    const selector = is4P ? '#fourp-board .fp-piece' : '#board .piece';
    const pieces = document.querySelectorAll(selector);
    pieces.forEach((el, idx) => {
      el.classList.remove('piece-drop-in');
      el.style.setProperty('--drop-delay', `${260 + idx * 18}ms`);
      void el.offsetWidth;
      el.classList.add('piece-drop-in');
    });
  }

  function triggerKhaiTranSequence(is4P = false) {
    const fxMode = body.getAttribute('data-cursor-fx') || profile.cursorFx || 'gold';
    if (fxMode === 'off') return;

    // Delay AI's opening move slightly so the 1.25s KHAI TRẬN intro finishes before AI moves!
    if (!is4P && typeof gameMode !== 'undefined' && gameMode === 'ai' && typeof turn !== 'undefined' && typeof aiSide !== 'undefined' && turn === aiSide) {
      if (typeof aiRequestId !== 'undefined') aiRequestId++;
      if (typeof aiThinking !== 'undefined') aiThinking = false;
      if (typeof scheduleAI === 'function') scheduleAI(1280);
    }

    if (battleIntroEl) {
      const eastIcon = document.getElementById('vs-east-icon');
      const eastRole = document.getElementById('vs-east-role');
      const eastName = document.getElementById('vs-east-name');
      const westIcon = document.getElementById('vs-west-icon');
      const westRole = document.getElementById('vs-west-role');
      const westName = document.getElementById('vs-west-name');

      if (is4P) {
        eastIcon.textContent = '👑';
        eastRole.textContent = 'ĐẠI CHIẾN 4 PHE';
        eastName.textContent = '3 ĐỐI THỦ';
        renderAvatarEl(westIcon, profile.avatar, profile.avatarImg);
        westRole.textContent = 'GHẾ ĐỎ (CHỦ PHÒNG)';
        westName.textContent = profile.name;
      } else {
        eastIcon.innerHTML = topPlayerAvatar?.innerHTML || '帥';
        eastRole.textContent = (topPlayerRole?.textContent || 'PHE TRÊN').toUpperCase();
        eastName.textContent = topPlayerName?.textContent || 'Đối Thủ';
        westIcon.innerHTML = bottomPlayerAvatar?.innerHTML || profile.avatar;
        westRole.textContent = (bottomPlayerRole?.textContent || 'PHE DƯỚI').toUpperCase();
        westName.textContent = bottomPlayerName?.textContent || profile.name;
      }

      battleIntroEl.classList.remove('hidden');
      battleIntroEl.style.animation = 'none';
      void battleIntroEl.offsetWidth;
      battleIntroEl.style.animation = '';

      if (battleIntroTimer) clearTimeout(battleIntroTimer);
      battleIntroTimer = setTimeout(() => {
        battleIntroEl.classList.add('hidden');
      }, 1360);
    }

    playBattleSfx('intro');
    cascadeBoardPieces(is4P);
  }

  document.getElementById('btn-reset')?.addEventListener('click', () => {
    setTimeout(() => cascadeBoardPieces(false), 30);
  });
  document.getElementById('btn-4p-start')?.addEventListener('click', () => {
    setTimeout(() => triggerKhaiTranSequence(true), 30);
  });

  // Flash non-blocking Skill Banner on Board even in normal PvE / PvP / Classic modes!
  let demoFxBannerTimer = null;
  function showBattleBanner(title, sub) {
    const overlay = document.getElementById('fx-overlay');
    const titleEl = document.getElementById('fx-title');
    const subEl = document.getElementById('fx-sub');
    if (!overlay || !titleEl || !subEl) return;
    titleEl.textContent = title;
    subEl.textContent = sub;
    overlay.classList.remove('hidden');
    overlay.style.animation = 'none';
    void overlay.offsetWidth;
    overlay.style.animation = '';
    if (demoFxBannerTimer) clearTimeout(demoFxBannerTimer);
    demoFxBannerTimer = setTimeout(() => {
      overlay.classList.add('hidden');
    }, 1350);
  }

  function pulseVignette(cls = 'active-check') {
    if (!dangerVignetteEl) return;
    dangerVignetteEl.className = 'danger-vignette';
    void dangerVignetteEl.offsetWidth;
    dangerVignetteEl.classList.add(cls);
  }

  function shakeBoardFrame(heavy = false) {
    const frame = document.getElementById('board-frame');
    if (!frame) return;
    frame.classList.remove('hit-shake-light', 'hit-shake-heavy');
    void frame.offsetWidth;
    frame.classList.add(heavy ? 'hit-shake-heavy' : 'hit-shake-light');
  }

  // Helper to get DOM cell & pixel center inside #battle-vfx-canvas (which has -16px inset padding)
  const PAD = 16;
  function getBoardCellEl(r, c) {
    const bEl = document.getElementById('board');
    if (!bEl || typeof ROWS === 'undefined' || typeof COLS === 'undefined') return null;
    const flipped = typeof isBoardFlipped === 'function' && isBoardFlipped();
    const vr = flipped ? ROWS - 1 - r : r;
    const vc = flipped ? COLS - 1 - c : c;
    return bEl.children[vr * COLS + vc] || null;
  }

  // Inject Swirling Galaxy (Thiên Hà) Layers into Last-Move Origin & Destination Squares for the Current Turn!
  function decorateGalaxyLastMove() {
    if (typeof lastMove === 'undefined' || !lastMove) return;
    const fxMode = body.getAttribute('data-cursor-fx') || profile.cursorFx || 'gold';
    if (fxMode === 'off') return;

    const fromCell = getBoardCellEl(lastMove.fromR, lastMove.fromC);
    if (fromCell && !fromCell.querySelector('.galaxy-tile-fx')) {
      fromCell.classList.add('galaxy-from');
      const gx = document.createElement('div');
      gx.className = 'galaxy-tile-fx is-origin';
      gx.innerHTML = '<span class="galaxy-core"></span>';
      fromCell.insertBefore(gx, fromCell.firstChild);
    }

    const toCell = getBoardCellEl(lastMove.toR, lastMove.toC);
    if (toCell && !toCell.querySelector('.galaxy-tile-fx')) {
      toCell.classList.add('galaxy-to');
      const gx = document.createElement('div');
      gx.className = 'galaxy-tile-fx is-dest';
      gx.innerHTML = '<span class="galaxy-core"></span>';
      toCell.insertBefore(gx, toCell.firstChild);
    }
  }

  if (typeof window.render === 'function') {
    const origRender = window.render;
    window.render = function wrappedRender(...args) {
      const res = origRender.apply(this, args);
      decorateGalaxyLastMove();
      return res;
    };
    decorateGalaxyLastMove();
  }

  // Also decorate 4-Player Board (.fp-cell.last-move) automatically!
  const fpBoardEl = document.getElementById('fourp-board');
  if (fpBoardEl && typeof MutationObserver !== 'undefined') {
    const fpObs = new MutationObserver(() => {
      const fxMode = body.getAttribute('data-cursor-fx') || profile.cursorFx || 'gold';
      if (fxMode === 'off') return;
      fpBoardEl.querySelectorAll('.fp-cell.last-move').forEach((cell) => {
        if (!cell.querySelector('.galaxy-tile-fx')) {
          const hasPiece = Boolean(cell.querySelector('.fp-piece'));
          const gx = document.createElement('div');
          gx.className = `galaxy-tile-fx ${hasPiece ? 'is-dest' : 'is-origin'}`;
          gx.innerHTML = '<span class="galaxy-core"></span>';
          cell.insertBefore(gx, cell.firstChild);
        }
      });
    });
    fpObs.observe(fpBoardEl, { childList: true });
  }

  function boardCoordToCanvasPx(r, c, bWidth, bHeight) {
    const flipped = typeof isBoardFlipped === 'function' && isBoardFlipped();
    const vr = flipped ? ROWS - 1 - r : r;
    const vc = flipped ? COLS - 1 - c : c;
    return {
      x: PAD + ((vc + 0.5) / COLS) * bWidth,
      y: PAD + ((vr + 0.5) / ROWS) * bHeight,
    };
  }

  // Battle VFX State Queues
  const flights = [];
  const battleEffects = [];
  let hoveredBoardCell = null; // { r, c, isCapture }

  // Track hovered valid-move / valid-capture square for Live Tactical Aiming Trajectory!
  document.getElementById('board')?.addEventListener('pointermove', (e) => {
    if (isMobilePerf || e.pointerType === 'touch') return;
    const cell = e.target.closest('.cell');
    if (!cell || (!cell.classList.contains('valid-move') && !cell.classList.contains('valid-capture'))) {
      hoveredBoardCell = null;
      return;
    }
    const bEl = document.getElementById('board');
    const idx = Array.prototype.indexOf.call(bEl.children, cell);
    if (idx < 0) {
      hoveredBoardCell = null;
      return;
    }
    const vr = Math.floor(idx / COLS);
    const vc = idx % COLS;
    const flipped = typeof isBoardFlipped === 'function' && isBoardFlipped();
    const r = flipped ? ROWS - 1 - vr : vr;
    const c = flipped ? COLS - 1 - vc : vc;
    hoveredBoardCell = {
      r,
      c,
      isCapture: cell.classList.contains('valid-capture'),
    };
  });

  document.getElementById('board')?.addEventListener('pointerleave', () => {
    hoveredBoardCell = null;
  });

  // Spawn Landing / Capture / Check / Victory VFX
  function spawnLandingImpact(r, c, sideColor, heavy = false) {
    const now = performance.now();
    battleEffects.push({
      kind: 'ring',
      r,
      c,
      color: sideColor,
      maxScale: heavy ? 1.55 : 0.92,
      start: now,
      dur: heavy ? 520 : 360,
    });
    const dust = Array.from({ length: heavy ? 16 : 9 }, (_, i) => ({
      ang: (Math.PI * 2 * i) / (heavy ? 16 : 9) + Math.random() * 0.3,
      spd: 0.35 + Math.random() * (heavy ? 0.95 : 0.55),
      sz: 1.8 + Math.random() * 2,
      color: i % 2 === 0 ? sideColor : '#fef08a',
    }));
    battleEffects.push({
      kind: 'burst',
      r,
      c,
      sparks: dust,
      start: now,
      dur: 420,
    });
  }

  function spawnEpicCapture(fromR, fromC, toR, toC, mover, victim) {
    const now = performance.now();
    const isEast = mover.side === 'xiangqi';
    const mainCol = isEast ? '#ff4d4f' : '#38bdf8';
    const accentCol = '#facc15';
    const val = (typeof PIECE_META !== 'undefined' && PIECE_META[victim.type]?.value) || 1;
    const isHeavy = val >= 2.5;

    // 1. Crossed Dual-Sword X-Slash
    battleEffects.push({
      kind: 'xslash',
      r: toR,
      c: toC,
      color: mainCol,
      heavy: isHeavy,
      start: now,
      dur: isHeavy ? 540 : 380,
    });

    // 2. Rotating Mystical Bagua / Hexagram Seal
    battleEffects.push({
      kind: 'seal',
      r: toR,
      c: toC,
      color: isHeavy ? accentCol : mainCol,
      heavy: isHeavy,
      start: now,
      dur: isHeavy ? 820 : 520,
    });

    // 3. Shattered 3D Ceramic/Jade Shards with Gravity!
    const victimIsDark = victim.side === 'xiangqi' && typeof gameVariant !== 'undefined' && gameVariant !== 'hybrid';
    const shardFill = victimIsDark ? '#334155' : (victim.side === 'xiangqi' ? '#fde6c4' : '#e2f1ff');
    const shardRim = victim.side === 'xiangqi' ? '#dc2626' : '#2563eb';
    const shardCount = isHeavy ? 15 : 9;
    const shards = Array.from({ length: shardCount }, () => {
      const ang = Math.random() * Math.PI * 2;
      const spd = (isHeavy ? 1.8 : 1.2) + Math.random() * 2.8;
      return {
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (1.2 + Math.random() * 1.6),
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.35,
        sz: (isHeavy ? 5 : 3.8) + Math.random() * 4.5,
        fill: shardFill,
        rim: shardRim,
      };
    });
    battleEffects.push({
      kind: 'shards',
      r: toR,
      c: toC,
      shards,
      start: now,
      dur: isHeavy ? 820 : 600,
    });

    // 4. Radial Fire/Energy Sparks
    const sparkCount = isHeavy ? 34 : 18;
    const sparks = Array.from({ length: sparkCount }, (_, i) => ({
      ang: Math.random() * Math.PI * 2,
      spd: 0.5 + Math.random() * (isHeavy ? 1.8 : 1.1),
      sz: 2 + Math.random() * 2.8,
      color: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? accentCol : mainCol),
    }));
    battleEffects.push({
      kind: 'burst',
      r: toR,
      c: toC,
      sparks,
      start: now,
      dur: isHeavy ? 720 : 480,
    });

    // 5. Floating Action Callout Text!
    const vName = (typeof PIECE_META !== 'undefined' && PIECE_META[victim.type]?.name.split(' ')[0]) || 'QUÂN';
    let callout = `⚔️ TRẢM ${vName.toUpperCase()}!`;
    if (mover.type === 'c') callout = `🔥 PHÁO OANH TẠC!`;
    else if (victim.type === 'Q') callout = `👑 ĐOẠT HẬU!`;
    else if (victim.type === 'R' || victim.type === 'r') callout = `⚡ PHÁ CHIẾN XA!`;

    battleEffects.push({
      kind: 'callout',
      r: toR,
      c: toC,
      text: callout,
      color: isHeavy ? '#fde047' : '#f8fafc',
      glow: mainCol,
      start: now,
      dur: 1050,
    });

    shakeBoardFrame(isHeavy);
    if (isHeavy) {
      pulseVignette('active-gold');
      playBattleSfx(mover.type === 'c' ? 'cannon_boom' : 'heavy_slash');
      // Show dramatic skill banner if game.js didn't already show it (e.g. in normal PvE / PvP!)
      if (typeof isDeathmatchActive === 'function' && !isDeathmatchActive()) {
        const mSym = typeof getPieceSymbol === 'function' ? getPieceSymbol(mover) : '';
        const vSym = typeof getPieceSymbol === 'function' ? getPieceSymbol(victim) : '';
        const skillPool = isEast
          ? ['🔥 XÍCH LONG TRẢM PHÁ!', '⚡ LÔI ĐÌNH PHÁ QUÂN!', '☄️ THIÊN HỎA LIÊU NGUYÊN!']
          : ['👑 THÁNH QUANG PHÁN QUYẾT!', '⚔️ KIẾM KHÍ ĐOẠT HỒN!', '⚡ BĂNG LÔI NHẤT KÍCH!'];
        const pick = skillPool[(toR + toC + (typeof history !== 'undefined' ? history.length : 0)) % skillPool.length];
        showBattleBanner(pick, `${mSym} tiêu diệt gọn ${vSym} đối phương!`);
      }
    }
  }

  function spawnCheckVFX(royalPos, attackers) {
    const now = performance.now();
    battleEffects.push({
      kind: 'heaven_bolt',
      r: royalPos.r,
      c: royalPos.c,
      color: '#ef4444',
      start: now,
      dur: 760,
    });
    battleEffects.push({
      kind: 'seal',
      r: royalPos.r,
      c: royalPos.c,
      color: '#ef4444',
      heavy: true,
      start: now,
      dur: 900,
    });
    battleEffects.push({
      kind: 'callout',
      r: royalPos.r,
      c: royalPos.c,
      text: '⚡ CHIẾU TƯỚNG!',
      color: '#fecaca',
      glow: '#dc2626',
      start: now,
      dur: 1200,
    });
    if (Array.isArray(attackers)) {
      attackers.forEach((att) => {
        battleEffects.push({
          kind: 'threat_beam',
          fromR: att.r,
          fromC: att.c,
          toR: royalPos.r,
          toC: royalPos.c,
          start: now,
          dur: 1050,
        });
      });
    }
    pulseVignette('active-check');
    shakeBoardFrame(true);
    if (typeof isDeathmatchActive === 'function' && !isDeathmatchActive()) {
      const checkedTitle = typeof turn !== 'undefined' && turn === 'chess' ? 'Vua Phe Dưới' : 'Tướng Phe Trên';
      showBattleBanner('⚡ SÁT KHÍ CHIẾU TƯỚNG!', `${checkedTitle} đang lâm nguy!`);
    }
  }

  function spawnVictoryCelebration(winnerSide) {
    const now = performance.now();
    const royal = typeof findRoyal === 'function' && typeof board !== 'undefined'
      ? findRoyal(board, winnerSide === 'chess' ? 'xiangqi' : 'chess')
      : null;
    if (royal) {
      battleEffects.push({
        kind: 'heaven_bolt',
        r: royal.r,
        c: royal.c,
        color: '#facc15',
        start: now,
        dur: 1100,
      });
    }
    // 6 Staggered Golden & Sapphire Firework Bursts over the Board!
    for (let k = 0; k < 6; k++) {
      const fr = 1 + Math.floor(Math.random() * Math.max(2, (typeof ROWS !== 'undefined' ? ROWS : 10) - 2));
      const fc = 1 + Math.floor(Math.random() * Math.max(2, (typeof COLS !== 'undefined' ? COLS : 9) - 2));
      const fwSparks = Array.from({ length: 28 }, (_, i) => ({
        ang: (Math.PI * 2 * i) / 28,
        spd: 0.6 + Math.random() * 1.6,
        sz: 2.2 + Math.random() * 2.5,
        color: i % 3 === 0 ? '#fde047' : (i % 2 === 0 ? '#38bdf8' : '#f43f5e'),
      }));
      battleEffects.push({
        kind: 'burst',
        r: fr,
        c: fc,
        sparks: fwSparks,
        start: now + k * 210,
        dur: 900,
      });
    }
    pulseVignette('active-gold');
    if (typeof isDeathmatchActive === 'function' && !isDeathmatchActive()) {
      const winLabel = typeof sideDisplayName === 'function' ? sideDisplayName(winnerSide) : 'Kỳ Thủ';
      showBattleBanner('🏆 ĐẠI THẮNG — CHIẾU BÍ!', `${winLabel} thống lĩnh kỳ đài!`);
    }
    setTimeout(() => showMatchResultScreen(winnerSide), 950);
  }

  // Persona 3 Reload Style End-of-Match Result Cut-In Screen
  const p3Overlay = document.getElementById('match-result-overlay');
  function showMatchResultScreen(resSide) {
    if (!p3Overlay) return;
    const isDraw = resSide === 'draw';
    const curMode = typeof gameMode !== 'undefined' ? gameMode : 'ai';

    let userWon = !isDraw;
    if (!isDraw && curMode === 'ai' && typeof aiSide !== 'undefined') {
      userWon = resSide !== aiSide;
    } else if (!isDraw && curMode === 'online' && typeof mySide !== 'undefined' && mySide) {
      userWon = resSide === mySide;
    }

    p3Overlay.classList.remove('hidden', 'is-victory', 'is-defeat', 'is-draw');
    p3Overlay.classList.add(isDraw ? 'is-draw' : (userWon ? 'is-victory' : 'is-defeat'));

    const eyebrow = document.getElementById('p3-eyebrow');
    const portrait = document.getElementById('p3-portrait');
    const headline = document.getElementById('p3-headline');
    const tag1 = document.getElementById('p3-tag-1');
    const tag2 = document.getElementById('p3-tag-2');
    const badge = document.getElementById('p3-match-badge');
    const cardEmblem = document.getElementById('p3-card-emblem');
    const watermark = document.getElementById('p3-watermark');
    const winnerLine = document.getElementById('p3-winner-line');
    const descEl = document.getElementById('p3-result-desc');
    const movesNum = document.getElementById('p3-moves-num');

    const vLabel = (VARIANT_META[typeof gameVariant !== 'undefined' ? gameVariant : 'hybrid']?.short || 'Cờ Lai 9×10').toUpperCase();
    const mLabel = (MODE_META[curMode]?.pill || 'ĐẤU MÁY').toUpperCase();
    const plies = typeof history !== 'undefined' ? history.length : 0;
    const mat = typeof calcMaterial === 'function' ? calcMaterial() : { xScore: 0, cScore: 0 };
    const winSideName = isDraw ? 'BẤT PHÂN THẮNG BẠI' : (typeof sideDisplayName === 'function' ? sideDisplayName(resSide).toUpperCase() : 'CHIẾN THẮNG');

    if (badge) badge.textContent = `${vLabel} • ${mLabel}`;
    if (cardEmblem) cardEmblem.textContent = isDraw ? '⚔' : (resSide === 'xiangqi' ? '帥' : '♔');
    if (movesNum) movesNum.textContent = String(plies || 24);

    if (isDraw) {
      if (eyebrow) eyebrow.textContent = profile.name.toUpperCase();
      renderAvatarEl(portrait, profile.avatar, profile.avatarImg);
      if (headline) headline.textContent = 'HÒA CỜ!';
      if (watermark) watermark.textContent = 'DRAW';
      if (winnerLine) winnerLine.textContent = 'KỲ PHÙNG ĐỊCH THỦ — HÒA CỜ';
      if (descEl) descEl.textContent = `Hai bên bất phân thắng bại sau ${plies} nửa nước (Lực còn lại: Trên ${mat.xScore.toFixed(1)} vs Dưới ${mat.cScore.toFixed(1)}).`;
      if (tag1) tag1.textContent = 'Lặp thế 3 lần / 60 nước hòa';
      if (tag2) tag2.textContent = `Tỉ số: ${scoreboard?.xiangqi || 0} - ${scoreboard?.chess || 0}`;
    } else if (userWon) {
      if (eyebrow) eyebrow.textContent = profile.name.toUpperCase();
      renderAvatarEl(portrait, profile.avatar, profile.avatarImg);
      if (headline) headline.textContent = 'CHIẾN THẮNG!';
      if (watermark) watermark.textContent = 'VICTORY';
      if (winnerLine) winnerLine.textContent = `${winSideName} TOÀN THẮNG`;
      if (descEl) descEl.textContent = `Chiếu bí thuyết phục sau ${plies} nửa nước! Tương quan lực kết trận: Trên ${mat.xScore.toFixed(1)} vs Dưới ${mat.cScore.toFixed(1)}.`;
      if (tag1) tag1.textContent = 'Đạp Thiên Nhất Kích — Chiếu Bí';
      if (tag2) tag2.textContent = `Tỉ số phiên: ${scoreboard?.xiangqi || 0} - ${scoreboard?.chess || 0}`;
    } else {
      if (eyebrow) eyebrow.textContent = 'ĐỐI THỦ ÁP ĐẢO';
      renderAvatarEl(portrait, curMode === 'ai' ? '🤖' : '🌐', '');
      if (headline) headline.textContent = 'THẤT BẠI!';
      if (watermark) watermark.textContent = 'DEFEAT';
      if (winnerLine) winnerLine.textContent = `${winSideName} GIÀNH CHIẾN THẮNG`;
      if (descEl) descEl.textContent = `Thế trận ngã ngũ sau ${plies} nửa nước (Lực còn lại: Trên ${mat.xScore.toFixed(1)} vs Dưới ${mat.cScore.toFixed(1)}). Hãy phục thù ở ván sau!`;
      if (tag1) tag1.textContent = 'Bại binh bất nản — Phục thù ngay';
      if (tag2) tag2.textContent = `Tỉ số phiên: ${scoreboard?.xiangqi || 0} - ${scoreboard?.chess || 0}`;
    }

    syncPostMatchOnlineUI();
  }
  window.previewMatchResult = showMatchResultScreen;

  const P3_MAP_NAMES = {
    classic: '🗺️ Cổ Điển',
    hero: '⚡ Chiến Thần',
    deathmatch: '🔥 Tử Chiến',
    bluff: '🎭 Cờ Bịp',
  };

  function syncPostMatchOnlineUI() {
    const isOnline = typeof gameMode !== 'undefined' && gameMode === 'online';
    const postBox = document.getElementById('p3-online-postmatch');
    const hostMapBar = document.getElementById('p3-host-map-bar');
    const guestMapNote = document.getElementById('p3-guest-map-note');
    const rematchBanner = document.getElementById('p3-rematch-banner');
    const rematchLabel = document.getElementById('p3-rematch-label');

    if (rematchLabel) rematchLabel.textContent = isOnline ? 'MỜI TÁI ĐẤU' : 'CHƠI LẠI';
    if (!postBox) return;
    postBox.classList.toggle('hidden', !isOnline);
    if (!isOnline) return;

    const isCustomRoom = typeof onlineIsMatchmade !== 'undefined' ? !onlineIsMatchmade : true;
    const canChangeMap = Boolean(isCustomRoom && typeof isHost !== 'undefined' && isHost);
    if (hostMapBar) {
      hostMapBar.classList.toggle('hidden', !canChangeMap);
      hostMapBar.querySelectorAll('[data-p3-map]').forEach((btn) => {
        const isHybridOnly = btn.dataset.p3Map === 'deathmatch' || btn.dataset.p3Map === 'bluff';
        btn.classList.toggle('hidden', isHybridOnly && gameVariant !== 'hybrid');
        btn.classList.toggle('active', btn.dataset.p3Map === onlineMap);
      });
    }
    if (guestMapNote) {
      guestMapNote.classList.toggle('hidden', !isCustomRoom || canChangeMap);
      guestMapNote.innerHTML = `🗺️ Bản đồ ván sau (Chủ phòng chọn): <strong>${P3_MAP_NAMES[onlineMap] || 'Cổ Điển'}</strong>`;
    }
    if (rematchBanner && !rematchBanner.dataset.keepOpen) {
      rematchBanner.classList.add('hidden');
    }
  }
  window.__syncPostMatchOnlineUI = syncPostMatchOnlineUI;

  document.getElementById('p3-host-map-bar')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-p3-map]');
    if (!btn || !isHost || onlineIsMatchmade) return;
    selectOnlineMap(btn.dataset.p3Map);
    syncPostMatchOnlineUI();
  });

  document.getElementById('btn-p3-next-match')?.addEventListener('click', () => {
    const nextVar = typeof gameVariant !== 'undefined' ? gameVariant : 'hybrid';
    const nextMap = ['classic', 'hero'].includes(onlineMap) ? onlineMap : 'hero';
    p3Overlay?.classList.add('hidden');
    document.getElementById('lobby-rematch-toast')?.classList.add('hidden');
    disconnectOnline();
    body.classList.remove('in-arena');
    body.classList.add('in-lobby');
    applyProfileUI();
    startMatchmaking60s(nextVar, nextMap);
  });

  function acceptOnlineRematchFlow() {
    document.getElementById('lobby-rematch-toast')?.classList.add('hidden');
    p3Overlay?.classList.add('hidden');
    const rematchBanner = document.getElementById('p3-rematch-banner');
    if (rematchBanner) {
      delete rematchBanner.dataset.keepOpen;
      rematchBanner.classList.add('hidden');
    }
    // If opponent was in Lobby, switch them straight back into Arena!
    if (body.classList.contains('in-lobby')) {
      body.classList.remove('in-lobby');
      body.classList.add('in-arena');
      applyProfileUI();
    }
    if (conn && conn.open) {
      conn.send({ type: 'rematch_accept', map: onlineMap });
    }
    resetNegotiation();
  }

  function declineOnlineRematchFlow() {
    document.getElementById('lobby-rematch-toast')?.classList.add('hidden');
    const rematchBanner = document.getElementById('p3-rematch-banner');
    if (rematchBanner) {
      delete rematchBanner.dataset.keepOpen;
      rematchBanner.classList.add('hidden');
    }
    if (conn && conn.open) {
      conn.send({ type: 'rematch_decline' });
    }
  }

  window.__onIncomingRematchInvite = (fromName, mapKey) => {
    const mapTxt = P3_MAP_NAMES[mapKey] || '🗺️ Cổ Điển';
    // If this player already exited to Lobby -> pop up the glowing Rematch Toast on the Lobby!
    if (body.classList.contains('in-lobby')) {
      const toast = document.getElementById('lobby-rematch-toast');
      const tTitle = document.getElementById('lrt-title');
      const tSub = document.getElementById('lrt-sub');
      if (tTitle) tTitle.textContent = `⚔️ ${fromName} mời bạn tái đấu!`;
      if (tSub) tSub.textContent = `Bản đồ: ${mapTxt} • Bấm Vào Tái Đấu để chiến ngay`;
      toast?.classList.remove('hidden');
      playSfx('mind');
      return;
    }
    // Otherwise show inside Post-Match Overlay
    const banner = document.getElementById('p3-rematch-banner');
    const txt = document.getElementById('p3-rematch-text');
    const btns = document.getElementById('p3-rematch-incoming-btns');
    if (banner && txt && btns) {
      banner.dataset.keepOpen = '1';
      txt.textContent = `⚔️ ${fromName} mời bạn tái đấu (${mapTxt})!`;
      btns.classList.remove('hidden');
      banner.classList.remove('hidden');
    }
    playSfx('mind');
  };

  window.__onRematchAccepted = () => {
    document.getElementById('lobby-rematch-toast')?.classList.add('hidden');
    p3Overlay?.classList.add('hidden');
    const banner = document.getElementById('p3-rematch-banner');
    if (banner) {
      delete banner.dataset.keepOpen;
      banner.classList.add('hidden');
    }
    if (body.classList.contains('in-lobby')) {
      body.classList.remove('in-lobby');
      body.classList.add('in-arena');
      applyProfileUI();
    }
    resetNegotiation();
  };

  window.__onRematchDeclined = () => {
    const banner = document.getElementById('p3-rematch-banner');
    const txt = document.getElementById('p3-rematch-text');
    const btns = document.getElementById('p3-rematch-incoming-btns');
    if (banner && txt) {
      delete banner.dataset.keepOpen;
      txt.textContent = '❌ Đối thủ đã từ chối lời mời tái đấu.';
      btns?.classList.add('hidden');
      banner.classList.remove('hidden');
    }
  };

  document.getElementById('btn-p3-accept-rematch')?.addEventListener('click', acceptOnlineRematchFlow);
  document.getElementById('btn-p3-decline-rematch')?.addEventListener('click', declineOnlineRematchFlow);
  document.getElementById('btn-lrt-accept')?.addEventListener('click', acceptOnlineRematchFlow);
  document.getElementById('btn-lrt-decline')?.addEventListener('click', declineOnlineRematchFlow);

  document.getElementById('btn-p3-review')?.addEventListener('click', () => {
    p3Overlay?.classList.add('hidden');
  });
  document.getElementById('btn-p3-lobby')?.addEventListener('click', () => {
    p3Overlay?.classList.add('hidden');
    btnBackLobby?.click();
  });
  document.getElementById('btn-p3-rematch')?.addEventListener('click', () => {
    if (typeof gameMode !== 'undefined' && gameMode === 'online') {
      if (!conn || !conn.open) {
        const banner = document.getElementById('p3-rematch-banner');
        const txt = document.getElementById('p3-rematch-text');
        const btns = document.getElementById('p3-rematch-incoming-btns');
        if (banner && txt) {
          txt.textContent = '⚠️ Đối thủ đã rời phòng, không thể gửi lời mời tái đấu.';
          btns?.classList.add('hidden');
          banner.classList.remove('hidden');
        }
        return;
      }
      conn.send({ type: 'rematch_invite', map: onlineMap, fromName: profile?.name || 'Đối thủ' });
      const banner = document.getElementById('p3-rematch-banner');
      const txt = document.getElementById('p3-rematch-text');
      const btns = document.getElementById('p3-rematch-incoming-btns');
      if (banner && txt) {
        banner.dataset.keepOpen = '1';
        txt.textContent = '⏳ Đã gửi lời mời tái đấu! Đang chờ đối thủ chấp nhận...';
        btns?.classList.add('hidden');
        banner.classList.remove('hidden');
      }
      return;
    }
    p3Overlay?.classList.add('hidden');
    document.getElementById('btn-reset')?.click();
  });
  document.getElementById('p5-btn-demo-win')?.addEventListener('click', () => {
    showMatchResultScreen(typeof aiSide !== 'undefined' && aiSide === 'chess' ? 'xiangqi' : 'chess');
  });
  document.getElementById('p5-btn-demo-lose')?.addEventListener('click', () => {
    showMatchResultScreen(typeof aiSide !== 'undefined' ? aiSide : 'xiangqi');
  });

  // Intercept global executeMove from game.js cleanly!
  if (typeof window.executeMove === 'function') {
    const origExecuteMove = window.executeMove;
    window.executeMove = function wrappedExecuteMove(fromR, fromC, toR, toC, promoChoice = null, fromRemote = false) {
      const fxMode = body.getAttribute('data-cursor-fx') || profile.cursorFx || 'gold';
      if (fxMode === 'off' || typeof board === 'undefined') {
        return origExecuteMove(fromR, fromC, toR, toC, promoChoice, fromRemote);
      }

      const moverSnap = board[fromR]?.[fromC] ? { ...board[fromR][fromC] } : null;
      const victimSnap = board[toR]?.[toC] ? { ...board[toR][toC] } : null;
      const moverSym = moverSnap && typeof getPieceSymbol === 'function' ? getPieceSymbol(moverSnap) : '';
      const moverCss = moverSnap && typeof getPieceCssClass === 'function' ? getPieceCssClass(moverSnap) : 'chess';

      hoveredBoardCell = null;
      const res = origExecuteMove(fromR, fromC, toR, toC, promoChoice, fromRemote);

      if (!moverSnap) return res;

      // Hide the destination DOM piece for 230ms while our 60fps 3D Flight Token glides across!
      const destCell = getBoardCellEl(toR, toC);
      const destPieceEl = destCell?.querySelector('.piece');
      const flightDur = moverSnap.type === 'c' && victimSnap ? 270 : 225;
      if (destPieceEl) {
        destPieceEl.classList.add('in-flight-hidden');
      }

      const isKnight = moverSnap.type === 'N' || moverSnap.type === 'h';
      const isCannonShot = moverSnap.type === 'c' && Boolean(victimSnap);
      const isChariot = moverSnap.type === 'R' || moverSnap.type === 'r';
      const sideCol = moverSnap.side === 'xiangqi' ? '#ff5c5c' : '#38bdf8';

      // Snapshot post-move Check / GameOver state right now
      const postGameOver = typeof gameOver !== 'undefined' && gameOver;
      const postGameResult = typeof gameResult !== 'undefined' ? gameResult : null;
      const postInCheck = !postGameOver && typeof isInCheck === 'function' && isInCheck(board, turn);
      const postRoyalPos = postInCheck && typeof findRoyal === 'function' ? findRoyal(board, turn) : null;
      const postAttackers = postInCheck && typeof findCheckingPieces === 'function' ? findCheckingPieces(board, turn) : [];

      flights.push({
        fromR,
        fromC,
        toR,
        toC,
        sym: moverSym || '✦',
        cssClass: moverCss,
        isKnight,
        isCannonShot,
        isChariot,
        sideCol,
        start: performance.now(),
        dur: flightDur,
        onArrive: () => {
          // Re-query destination piece in case DOM re-rendered
          const liveCell = getBoardCellEl(toR, toC);
          const livePiece = liveCell?.querySelector('.piece');
          if (livePiece) {
            livePiece.classList.remove('in-flight-hidden');
            livePiece.classList.add('piece-landed-pop');
          }
          if (victimSnap) {
            spawnEpicCapture(fromR, fromC, toR, toC, moverSnap, victimSnap);
          } else {
            spawnLandingImpact(toR, toC, sideCol, isKnight || isChariot);
          }
          if (postGameOver && postGameResult) {
            if (postGameResult === 'draw') {
              setTimeout(() => showMatchResultScreen('draw'), 650);
            } else {
              spawnVictoryCelebration(postGameResult);
            }
          } else if (postInCheck && postRoyalPos) {
            spawnCheckVFX(postRoyalPos, postAttackers);
          }
        },
      });

      return res;
    };
  }

  // Render Loop for #battle-vfx-canvas (60fps HiDPI on Desktop, Event-Driven Lite on Mobile)
  if (battleCanvas) {
    const bCtx = battleCanvas.getContext('2d');
    let cachedBRect = null;
    let lastRectMeasure = 0;
    let battleCanvasDirty = false;
    window.addEventListener('resize', () => { cachedBRect = null; }, { passive: true });
    window.addEventListener('orientationchange', () => { cachedBRect = null; }, { passive: true });

    function renderBattleCanvas(now) {
      if (document.hidden) {
        requestAnimationFrame(renderBattleCanvas);
        return;
      }
      const fxMode = body.getAttribute('data-cursor-fx') || profile.cursorFx || 'gold';
      const boardElRef = document.getElementById('board');
      if (!boardElRef || fxMode === 'off' || body.classList.contains('in-lobby')) {
        requestAnimationFrame(renderBattleCanvas);
        return;
      }

      // On mobile, skip idle rendering completely when no piece flights or battle effects are active!
      if (isMobilePerf && flights.length === 0 && battleEffects.length === 0) {
        if (battleCanvasDirty) {
          bCtx.clearRect(0, 0, battleCanvas.width, battleCanvas.height);
          battleCanvasDirty = false;
        }
        requestAnimationFrame(renderBattleCanvas);
        return;
      }

      if (!cachedBRect || now - lastRectMeasure > 450) {
        cachedBRect = boardElRef.getBoundingClientRect();
        lastRectMeasure = now;
      }
      const bRect = cachedBRect;
      if (bRect.width < 10 || bRect.height < 10) {
        cachedBRect = null;
        requestAnimationFrame(renderBattleCanvas);
        return;
      }

      const dpr = isMobilePerf ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(bRect.width + PAD * 2);
      const ch = Math.round(bRect.height + PAD * 2);
      if (battleCanvas.width !== Math.round(cw * dpr) || battleCanvas.height !== Math.round(ch * dpr)) {
        battleCanvas.width = Math.round(cw * dpr);
        battleCanvas.height = Math.round(ch * dpr);
      }
      bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bCtx.clearRect(0, 0, cw, ch);
      battleCanvasDirty = true;

      const cellW = bRect.width / (typeof COLS !== 'undefined' ? COLS : 9);

      // A0. 60fps Orbiting Galaxy Stardust (Thiên Hà) on Current Turn's Last-Move Squares (Desktop only!)
      if (!isMobilePerf && typeof lastMove !== 'undefined' && lastMove && flights.length === 0) {
        const starColors = ['#ffffff', '#7dd3fc', '#f0abfc', '#fde047'];
        // 1. Tilted Spiral Galaxy Orbiting Stars inside the Origin Footprint Square
        const pFrom = boardCoordToCanvasPx(lastMove.fromR, lastMove.fromC, bRect.width, bRect.height);
        bCtx.save();
        bCtx.translate(pFrom.x, pFrom.y);
        bCtx.rotate(-0.48); // -28 deg galactic plane tilt
        for (let s = 0; s < 10; s++) {
          const orbitR = cellW * (0.14 + (s % 4) * 0.085);
          const spd = 0.0022 + (3 - (s % 4)) * 0.0007;
          const ang = now * spd + (s * Math.PI * 2) / 10;
          const sx = Math.cos(ang) * orbitR;
          const sy = Math.sin(ang) * orbitR * 0.54;
          const twinkle = 0.45 + 0.55 * Math.sin(now * 0.006 + s * 1.7);
          bCtx.globalAlpha = twinkle;
          bCtx.fillStyle = starColors[s % starColors.length];
          bCtx.shadowColor = bCtx.fillStyle;
          bCtx.shadowBlur = 7;
          bCtx.beginPath();
          bCtx.arc(sx, sy, 1.1 + (s % 2) * 0.65, 0, Math.PI * 2);
          bCtx.fill();
        }
        bCtx.restore();

        // 2. Orbiting Nebula Stardust Ring around the Base/Feet of the Piece that Just Moved!
        const pTo = boardCoordToCanvasPx(lastMove.toR, lastMove.toC, bRect.width, bRect.height);
        bCtx.save();
        bCtx.translate(pTo.x, pTo.y);
        for (let s = 0; s < 8; s++) {
          const ringR = cellW * 0.45;
          const ang = -now * 0.0024 + (s * Math.PI * 2) / 8;
          const sx = Math.cos(ang) * ringR;
          const sy = Math.sin(ang) * ringR;
          const twinkle = 0.5 + 0.5 * Math.cos(now * 0.005 + s * 1.3);
          bCtx.globalAlpha = twinkle * 0.92;
          bCtx.fillStyle = starColors[(s + 1) % starColors.length];
          bCtx.shadowColor = '#e879f9';
          bCtx.shadowBlur = 8;
          bCtx.beginPath();
          bCtx.arc(sx, sy, 1.35, 0, Math.PI * 2);
          bCtx.fill();
        }
        bCtx.restore();
      }

      // A. Live Tactical Aiming Trajectory Arc when hovering valid move / capture!
      if (typeof selected !== 'undefined' && selected && hoveredBoardCell) {
        const p1 = boardCoordToCanvasPx(selected.r, selected.c, bRect.width, bRect.height);
        const p2 = boardCoordToCanvasPx(hoveredBoardCell.r, hoveredBoardCell.c, bRect.width, bRect.height);
        const midX = (p1.x + p2.x) * 0.5;
        const midY = (p1.y + p2.y) * 0.5 - Math.min(48, Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.22);
        const aimCol = hoveredBoardCell.isCapture ? '#ef4444' : '#fde047';

        bCtx.save();
        bCtx.strokeStyle = aimCol;
        bCtx.shadowColor = aimCol;
        bCtx.shadowBlur = 12;
        bCtx.lineWidth = 2.4;
        bCtx.setLineDash([7, 6]);
        bCtx.lineDashOffset = -(now * 0.04);
        bCtx.beginPath();
        bCtx.moveTo(p1.x, p1.y);
        bCtx.quadraticCurveTo(midX, midY, p2.x, p2.y);
        bCtx.stroke();

        // Target pulse dot at hovered square
        bCtx.setLineDash([]);
        bCtx.fillStyle = aimCol;
        bCtx.beginPath();
        bCtx.arc(p2.x, p2.y, 4.5 + Math.sin(now * 0.01) * 1.5, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.restore();
      }

      // B. Active 60fps Piece Flights & Cannon Projectiles
      for (let i = flights.length - 1; i >= 0; i--) {
        const fl = flights[i];
        const rawT = (now - fl.start) / fl.dur;
        if (rawT >= 1) {
          flights.splice(i, 1);
          fl.onArrive();
          continue;
        }
        // Smooth cubic ease-out
        const t = 1 - Math.pow(1 - Math.max(0, rawT), 2.6);
        const p1 = boardCoordToCanvasPx(fl.fromR, fl.fromC, bRect.width, bRect.height);
        const p2 = boardCoordToCanvasPx(fl.toR, fl.toC, bRect.width, bRect.height);
        const curX = p1.x + (p2.x - p1.x) * t;
        const curY = p1.y + (p2.y - p1.y) * t;

        // Parabolic lift height (Knights & Cannons vault high over pieces!)
        const arcPeak = fl.isCannonShot ? 52 : (fl.isKnight ? 38 : 14);
        const lift = Math.sin(Math.PI * rawT) * arcPeak;

        // 1. Comet Qi Wake / Supersonic Chariot Lines
        bCtx.save();
        const grad = bCtx.createLinearGradient(p1.x, p1.y, curX, curY - lift);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(1, fl.isCannonShot ? '#f97316' : fl.sideCol);
        bCtx.strokeStyle = grad;
        bCtx.shadowColor = fl.isCannonShot ? '#f97316' : fl.sideCol;
        bCtx.shadowBlur = 14;
        bCtx.lineWidth = fl.isCannonShot ? 7 : (fl.isChariot ? 9 : 5);
        bCtx.lineCap = 'round';
        bCtx.beginPath();
        bCtx.moveTo(p1.x, p1.y);
        bCtx.lineTo(curX, curY - lift);
        bCtx.stroke();
        bCtx.restore();

        // 2. Ground Shadow
        const tokenR = cellW * 0.41;
        bCtx.save();
        bCtx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        bCtx.beginPath();
        bCtx.ellipse(curX, curY + 5, tokenR * (1 - lift * 0.006), tokenR * 0.65 * (1 - lift * 0.006), 0, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.restore();

        // 3. 3D Sculpted Flying Token (plus blazing fireball aura if Cannon Shot!)
        bCtx.save();
        bCtx.translate(curX, curY - lift);
        const scale = 1 + Math.sin(Math.PI * rawT) * 0.16;
        bCtx.scale(scale, scale);

        if (fl.isCannonShot) {
          bCtx.fillStyle = 'rgba(249, 115, 22, 0.42)';
          bCtx.shadowColor = '#f97316';
          bCtx.shadowBlur = 22;
          bCtx.beginPath();
          bCtx.arc(0, 0, tokenR * 1.28, 0, Math.PI * 2);
          bCtx.fill();
        }

        const isDarkToken = fl.cssClass === 'chess-black';
        const isRedToken = fl.cssClass === 'xiangqi';
        const bgGrad = bCtx.createRadialGradient(-tokenR * 0.3, -tokenR * 0.3, tokenR * 0.1, 0, 0, tokenR);
        if (isDarkToken) {
          bgGrad.addColorStop(0, '#4b5568');
          bgGrad.addColorStop(1, '#111827');
        } else if (isRedToken || fl.cssClass === 'xiangqi-black') {
          bgGrad.addColorStop(0, '#fffdf7');
          bgGrad.addColorStop(1, '#ddb47e');
        } else {
          bgGrad.addColorStop(0, '#ffffff');
          bgGrad.addColorStop(1, '#bdd2eb');
        }

        bCtx.fillStyle = bgGrad;
        bCtx.strokeStyle = isRedToken ? '#a91d22' : (isDarkToken ? '#cbd5e1' : '#1d4e89');
        bCtx.lineWidth = 2.6;
        bCtx.shadowColor = fl.sideCol;
        bCtx.shadowBlur = 14;
        bCtx.beginPath();
        bCtx.arc(0, 0, tokenR, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.stroke();

        bCtx.shadowBlur = 0;
        bCtx.fillStyle = isRedToken ? '#a91d22' : (isDarkToken ? '#f8fafc' : '#102a4c');
        bCtx.font = `900 ${Math.round(tokenR * 1.18)}px "Noto Serif SC", "Segoe UI", serif`;
        bCtx.textAlign = 'center';
        bCtx.textBaseline = 'middle';
        bCtx.fillText(fl.sym, 0, 1);
        bCtx.restore();
      }

      // C. Render Explosions, Sword X-Slashes, Shatter Shards, Bolts & Callouts
      for (let i = battleEffects.length - 1; i >= 0; i--) {
        const ef = battleEffects[i];
        if (now < ef.start) continue;
        const t = (now - ef.start) / ef.dur;
        if (t >= 1) {
          battleEffects.splice(i, 1);
          continue;
        }
        const alpha = 1 - t;

        if (ef.kind === 'ring') {
          const pt = boardCoordToCanvasPx(ef.r, ef.c, bRect.width, bRect.height);
          const rad = cellW * (0.25 + t * ef.maxScale);
          bCtx.save();
          bCtx.globalAlpha = alpha;
          bCtx.strokeStyle = ef.color;
          bCtx.shadowColor = ef.color;
          bCtx.shadowBlur = 12;
          bCtx.lineWidth = 3 * alpha;
          bCtx.beginPath();
          bCtx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
          bCtx.stroke();
          bCtx.restore();
        } else if (ef.kind === 'xslash') {
          const pt = boardCoordToCanvasPx(ef.r, ef.c, bRect.width, bRect.height);
          const len = cellW * (ef.heavy ? 1.15 : 0.78);
          const prog = Math.min(1, t * 3.2);
          bCtx.save();
          bCtx.translate(pt.x, pt.y);
          bCtx.globalAlpha = alpha;
          for (const dir of [-1, 1]) {
            bCtx.save();
            bCtx.rotate(dir * Math.PI * 0.25);
            bCtx.strokeStyle = ef.color;
            bCtx.shadowColor = ef.color;
            bCtx.shadowBlur = 18;
            bCtx.lineWidth = (ef.heavy ? 7 : 4.5) * alpha;
            bCtx.lineCap = 'round';
            bCtx.beginPath();
            bCtx.moveTo(-len, 0);
            bCtx.lineTo(-len + len * 2 * prog, 0);
            bCtx.stroke();

            bCtx.strokeStyle = '#ffffff';
            bCtx.lineWidth = (ef.heavy ? 2.6 : 1.6) * alpha;
            bCtx.beginPath();
            bCtx.moveTo(-len, 0);
            bCtx.lineTo(-len + len * 2 * prog, 0);
            bCtx.stroke();
            bCtx.restore();
          }
          bCtx.restore();
        } else if (ef.kind === 'seal') {
          const pt = boardCoordToCanvasPx(ef.r, ef.c, bRect.width, bRect.height);
          const rad = cellW * (0.35 + t * (ef.heavy ? 1.15 : 0.75));
          bCtx.save();
          bCtx.translate(pt.x, pt.y);
          bCtx.rotate(t * Math.PI * 1.3);
          bCtx.globalAlpha = alpha * 0.9;
          bCtx.strokeStyle = ef.color;
          bCtx.shadowColor = ef.color;
          bCtx.shadowBlur = 14;
          bCtx.lineWidth = ef.heavy ? 2.4 : 1.6;
          bCtx.beginPath();
          bCtx.arc(0, 0, rad, 0, Math.PI * 2);
          bCtx.stroke();
          for (let tri = 0; tri < 2; tri++) {
            bCtx.beginPath();
            for (let k = 0; k < 3; k++) {
              const a = (k * 2 * Math.PI) / 3 + (tri * Math.PI) / 3;
              const px = Math.cos(a) * rad * 0.86;
              const py = Math.sin(a) * rad * 0.86;
              if (k === 0) bCtx.moveTo(px, py);
              else bCtx.lineTo(px, py);
            }
            bCtx.closePath();
            bCtx.stroke();
          }
          bCtx.restore();
        } else if (ef.kind === 'shards') {
          const pt = boardCoordToCanvasPx(ef.r, ef.c, bRect.width, bRect.height);
          const frames = t * 34;
          bCtx.save();
          bCtx.globalAlpha = Math.max(0, 1 - t * 1.1);
          ef.shards.forEach((sh) => {
            const sx = pt.x + sh.vx * frames;
            const sy = pt.y + sh.vy * frames + 0.14 * frames * frames;
            bCtx.save();
            bCtx.translate(sx, sy);
            bCtx.rotate(sh.rot + sh.vrot * frames);
            bCtx.fillStyle = sh.fill;
            bCtx.strokeStyle = sh.rim;
            bCtx.lineWidth = 1.3;
            bCtx.beginPath();
            bCtx.moveTo(-sh.sz, -sh.sz * 0.6);
            bCtx.lineTo(sh.sz, -sh.sz * 0.2);
            bCtx.lineTo(sh.sz * 0.3, sh.sz);
            bCtx.closePath();
            bCtx.fill();
            bCtx.stroke();
            bCtx.restore();
          });
          bCtx.restore();
        } else if (ef.kind === 'burst') {
          const pt = boardCoordToCanvasPx(ef.r, ef.c, bRect.width, bRect.height);
          bCtx.save();
          ef.sparks.forEach((sp) => {
            const dist = sp.spd * t * cellW * 1.75;
            const sx = pt.x + Math.cos(sp.ang) * dist;
            const sy = pt.y + Math.sin(sp.ang) * dist;
            bCtx.globalAlpha = Math.max(0, 1 - t * 1.15);
            bCtx.fillStyle = sp.color;
            bCtx.shadowColor = sp.color;
            bCtx.shadowBlur = 10;
            bCtx.beginPath();
            bCtx.arc(sx, sy, sp.sz * (1 - t * 0.5), 0, Math.PI * 2);
            bCtx.fill();
          });
          bCtx.restore();
        } else if (ef.kind === 'heaven_bolt') {
          const pt = boardCoordToCanvasPx(ef.r, ef.c, bRect.width, bRect.height);
          bCtx.save();
          bCtx.globalAlpha = alpha;
          bCtx.strokeStyle = ef.color;
          bCtx.shadowColor = ef.color;
          bCtx.shadowBlur = 22;
          bCtx.lineWidth = 5 * alpha + 1.5;
          bCtx.beginPath();
          bCtx.moveTo(pt.x + 14, 0);
          const segs = 7;
          for (let s = 1; s <= segs; s++) {
            const ratio = s / segs;
            const jit = s === segs ? 0 : Math.sin(s * 13 + now * 0.04) * 16;
            bCtx.lineTo(pt.x + jit, pt.y * ratio);
          }
          bCtx.stroke();

          bCtx.strokeStyle = '#ffffff';
          bCtx.lineWidth = 2 * alpha;
          bCtx.stroke();
          bCtx.restore();
        } else if (ef.kind === 'threat_beam') {
          const p1 = boardCoordToCanvasPx(ef.fromR, ef.fromC, bRect.width, bRect.height);
          const p2 = boardCoordToCanvasPx(ef.toR, ef.toC, bRect.width, bRect.height);
          bCtx.save();
          bCtx.globalAlpha = alpha * 0.85;
          bCtx.strokeStyle = '#ef4444';
          bCtx.shadowColor = '#ef4444';
          bCtx.shadowBlur = 14;
          bCtx.lineWidth = 3;
          bCtx.setLineDash([8, 6]);
          bCtx.lineDashOffset = -(now * 0.06);
          bCtx.beginPath();
          bCtx.moveTo(p1.x, p1.y);
          bCtx.lineTo(p2.x, p2.y);
          bCtx.stroke();
          bCtx.restore();
        } else if (ef.kind === 'callout') {
          const pt = boardCoordToCanvasPx(ef.r, ef.c, bRect.width, bRect.height);
          const floatY = pt.y - cellW * 0.45 - t * 34;
          const popScale = t < 0.16 ? 0.6 + (t / 0.16) * 0.55 : Math.max(0.95, 1.15 - (t - 0.16) * 0.25);
          bCtx.save();
          bCtx.translate(pt.x, Math.max(22, floatY));
          bCtx.scale(popScale, popScale);
          bCtx.globalAlpha = t > 0.72 ? (1 - t) / 0.28 : 1;
          bCtx.font = '800 13px "Be Vietnam Pro", "Segoe UI", sans-serif';
          bCtx.textAlign = 'center';
          bCtx.lineWidth = 3.5;
          bCtx.strokeStyle = 'rgba(8, 10, 18, 0.92)';
          bCtx.strokeText(ef.text, 0, 0);
          bCtx.fillStyle = ef.color;
          bCtx.shadowColor = ef.glow;
          bCtx.shadowBlur = 12;
          bCtx.fillText(ef.text, 0, 0);
          bCtx.restore();
        }
      }

      requestAnimationFrame(renderBattleCanvas);
    }

    requestAnimationFrame(renderBattleCanvas);
  }

  // ===================== BUILT-IN 4-TRACK EDM / SYNTHWAVE / CỔ PHONG BGM ENGINE =====================
  (() => {
    const BGM_TRACKS = [
      {
        name: '⚡ EDM Cyber Clash',
        sub: '126 BPM • Electro-House Chiến Thuật',
        bpm: 126,
        style: 'edm',
        // A minor energetic EDM riff (MIDI notes)
        bass: [45, 45, 45, 48, 41, 41, 43, 43, 48, 48, 48, 50, 43, 43, 40, 43],
        lead: [69, 0, 72, 76, 0, 74, 72, 69, 65, 0, 69, 72, 0, 71, 69, 67],
        chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
      },
      {
        name: '🔥 Bass Arena Phonk',
        sub: '132 BPM • Bass Nảy Kịch Tính',
        bpm: 132,
        style: 'bass',
        bass: [40, 0, 40, 43, 40, 0, 47, 45, 40, 0, 40, 43, 38, 0, 43, 42],
        lead: [64, 67, 71, 0, 72, 71, 67, 0, 64, 67, 74, 71, 69, 67, 64, 0],
        chords: [[52, 55, 59], [52, 55, 59], [48, 52, 55], [50, 54, 57]],
      },
      {
        name: '🌌 Synthwave Thiên Hà',
        sub: '112 BPM • Retro-Future Bay Bổng',
        bpm: 112,
        style: 'synthwave',
        bass: [45, 45, 45, 45, 41, 41, 41, 41, 48, 48, 48, 48, 43, 43, 43, 43],
        lead: [72, 76, 79, 76, 74, 77, 81, 77, 76, 79, 84, 79, 74, 79, 83, 79],
        chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 67]],
      },
      {
        name: '🎋 Cổ Phong Lo-Fi',
        sub: '88 BPM • Ngũ Cung Đông Phương Thư Giãn',
        bpm: 88,
        style: 'guzheng',
        // D minor pentatonic (D, F, G, A, C)
        bass: [38, 0, 0, 45, 41, 0, 0, 48, 43, 0, 0, 45, 38, 0, 43, 45],
        lead: [74, 0, 77, 79, 81, 0, 79, 77, 74, 72, 69, 0, 72, 74, 77, 0],
        chords: [[50, 57, 62], [53, 60, 65], [55, 62, 67], [50, 57, 62]],
      },
    ];

    const btnPlay = document.getElementById('btn-bgm-toggle');
    const btnNext = document.getElementById('btn-bgm-next');
    const volSlider = document.getElementById('bgm-volume-slider');
    const trackNameEl = document.getElementById('bgm-track-name');
    const trackSubEl = document.getElementById('bgm-track-sub');
    const eqEl = document.getElementById('bgm-eq');
    const btnArenaBgm = document.getElementById('btn-arena-bgm');
    const btnArenaNext = document.getElementById('btn-arena-bgm-next');
    const p5BgmTracks = document.getElementById('p5-bgm-tracks');

    // Synced In-Game Settings Drawer BGM Controls
    const btnInPlay = document.getElementById('btn-ingame-bgm-toggle');
    const btnInNext = document.getElementById('btn-ingame-bgm-next');
    const inVolSlider = document.getElementById('ingame-bgm-volume-slider');
    const inVolPct = document.getElementById('ingame-bgm-vol-pct');
    const inTrackNameEl = document.getElementById('ingame-bgm-track-name');
    const inTrackSubEl = document.getElementById('ingame-bgm-track-sub');
    const inEqEl = document.getElementById('ingame-bgm-eq');
    const inBgmTracks = document.getElementById('ingame-bgm-tracks');

    let bgmCtx = null;
    let masterGain = null;
    let bgmPlaying = false;
    let trackIdx = parseInt(localStorage.getItem('dtdq_bgm_track') || '0', 10) || 0;
    if (trackIdx < 0 || trackIdx >= BGM_TRACKS.length) trackIdx = 0;
    let bgmVol = parseInt(localStorage.getItem('dtdq_bgm_vol') || '35', 10);
    if (Number.isNaN(bgmVol)) bgmVol = 35;
    if (volSlider) volSlider.value = String(bgmVol);
    if (inVolSlider) inVolSlider.value = String(bgmVol);
    if (inVolPct) inVolPct.textContent = `${bgmVol}%`;

    let stepIdx = 0;
    let bgmTimer = null;

    function midiToFreq(m) {
      return 440 * Math.pow(2, (m - 69) / 12);
    }

    function ensureBgmAudio() {
      if (!bgmCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        bgmCtx = new AC();
        masterGain = bgmCtx.createGain();
        masterGain.gain.value = (bgmVol / 100) * 0.42;
        masterGain.connect(bgmCtx.destination);
      }
      if (bgmCtx.state === 'suspended') bgmCtx.resume();
      return true;
    }

    function playKick(t, punch = 1) {
      const osc = bgmCtx.createOscillator();
      const g = bgmCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145 * punch, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.13);
      g.gain.setValueAtTime(0.68, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g).connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.2);
    }

    function playHat(t, open = false) {
      const dur = open ? 0.12 : 0.04;
      const bufSize = Math.floor(bgmCtx.sampleRate * dur);
      const buf = bgmCtx.createBuffer(1, bufSize, bgmCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.35));
      const src = bgmCtx.createBufferSource();
      src.buffer = buf;
      const hp = bgmCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6800;
      const g = bgmCtx.createGain();
      g.gain.setValueAtTime(open ? 0.18 : 0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(hp).connect(g).connect(masterGain);
      src.start(t);
    }

    function playSnare(t) {
      const dur = 0.13;
      const bufSize = Math.floor(bgmCtx.sampleRate * dur);
      const buf = bgmCtx.createBuffer(1, bufSize, bgmCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.28));
      const src = bgmCtx.createBufferSource();
      src.buffer = buf;
      const bp = bgmCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1900;
      const g = bgmCtx.createGain();
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(bp).connect(g).connect(masterGain);
      src.start(t);
    }

    function playTone(t, midi, dur, type, vol, cutoff = 2400) {
      const osc = bgmCtx.createOscillator();
      const flt = bgmCtx.createBiquadFilter();
      const g = bgmCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(midiToFreq(midi), t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(cutoff, t);
      flt.frequency.exponentialRampToValueAtTime(Math.max(300, cutoff * 0.35), t + dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(flt).connect(g).connect(masterGain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    function scheduleStep() {
      if (!bgmPlaying || !bgmCtx) return;
      const tr = BGM_TRACKS[trackIdx];
      const stepSec = (60 / tr.bpm) / 2; // 8th-note groove
      const t = bgmCtx.currentTime + 0.02;
      const s = stepIdx % 16;

      // Drums
      if (tr.style === 'edm' || tr.style === 'synthwave') {
        if (s % 2 === 0) playKick(t, 1.0); // 4-on-the-floor EDM kick!
        if (s % 4 === 2) playSnare(t);
        playHat(t, s % 2 === 1);
      } else if (tr.style === 'bass') {
        if (s === 0 || s === 3 || s === 6 || s === 8 || s === 11) playKick(t, 1.15);
        if (s === 4 || s === 12) playSnare(t);
        playHat(t, s % 4 === 2);
      } else {
        // Cổ Phong Lo-Fi chill beat
        if (s === 0 || s === 6 || s === 10) playKick(t, 0.78);
        if (s === 4 || s === 12) playSnare(t);
        if (s % 2 === 0) playHat(t, false);
      }

      // Bassline
      const bNote = tr.bass[s];
      if (bNote) {
        const bType = tr.style === 'guzheng' ? 'triangle' : 'sawtooth';
        playTone(t, bNote, stepSec * 0.9, bType, tr.style === 'bass' ? 0.28 : 0.22, tr.style === 'bass' ? 950 : 750);
      }

      // Chords every 4 steps (warm pad / EDM stab)
      if (s % 4 === 0) {
        const chord = tr.chords[Math.floor(s / 4) % tr.chords.length];
        chord.forEach((n) => {
          playTone(t, n, stepSec * 3.6, tr.style === 'edm' ? 'sawtooth' : 'triangle', 0.065, tr.style === 'edm' ? 1600 : 1100);
        });
      }

      // Melodic Lead / Guzheng Pluck
      const lNote = tr.lead[s];
      if (lNote) {
        const lType = tr.style === 'guzheng' ? 'triangle' : (tr.style === 'synthwave' ? 'square' : 'sawtooth');
        const lCut = tr.style === 'guzheng' ? 3200 : (tr.style === 'edm' ? 2800 : 2100);
        playTone(t, lNote, stepSec * (tr.style === 'guzheng' ? 1.5 : 0.85), lType, tr.style === 'guzheng' ? 0.16 : 0.13, lCut);
      }

      stepIdx++;
      bgmTimer = setTimeout(scheduleStep, stepSec * 1000);
    }

    function syncBgmUI() {
      const tr = BGM_TRACKS[trackIdx];
      const subTxt = bgmPlaying ? `Đang phát • ${tr.sub}` : `${tr.sub} • Bấm ▶ để phát`;
      [trackNameEl, inTrackNameEl].forEach((el) => { if (el) el.textContent = tr.name; });
      [trackSubEl, inTrackSubEl].forEach((el) => { if (el) el.textContent = subTxt; });
      [btnPlay, btnInPlay].forEach((btn) => {
        if (!btn) return;
        btn.textContent = bgmPlaying ? '⏸' : '▶';
        btn.classList.toggle('playing', bgmPlaying);
      });
      [eqEl, inEqEl].forEach((el) => { if (el) el.classList.toggle('playing', bgmPlaying); });
      if (btnArenaBgm) {
        btnArenaBgm.textContent = bgmPlaying ? `🎵 ${tr.name.split(' ')[1] || 'BGM'}` : '🎵 Nhạc';
        btnArenaBgm.classList.toggle('active', bgmPlaying);
      }
      [p5BgmTracks, inBgmTracks].forEach((wrap) => {
        wrap?.querySelectorAll('[data-track]').forEach((b) => {
          b.classList.toggle('active', parseInt(b.dataset.track, 10) === trackIdx);
        });
      });
      if (volSlider) volSlider.value = String(bgmVol);
      if (inVolSlider) inVolSlider.value = String(bgmVol);
      if (inVolPct) inVolPct.textContent = `${bgmVol}%`;
    }

    function startBgm() {
      if (!ensureBgmAudio()) return;
      stopBgm(false);
      bgmPlaying = true;
      stepIdx = 0;
      syncBgmUI();
      scheduleStep();
    }

    function stopBgm(updateUi = true) {
      bgmPlaying = false;
      if (bgmTimer) {
        clearTimeout(bgmTimer);
        bgmTimer = null;
      }
      if (updateUi) syncBgmUI();
    }

    function toggleBgm() {
      if (bgmPlaying) stopBgm();
      else startBgm();
    }

    function selectTrack(idx, autoPlay = true) {
      trackIdx = ((idx % BGM_TRACKS.length) + BGM_TRACKS.length) % BGM_TRACKS.length;
      localStorage.setItem('dtdq_bgm_track', String(trackIdx));
      if (bgmPlaying || autoPlay) startBgm();
      else syncBgmUI();
    }

    btnPlay?.addEventListener('click', toggleBgm);
    btnNext?.addEventListener('click', () => selectTrack(trackIdx + 1, true));
    btnInPlay?.addEventListener('click', toggleBgm);
    btnInNext?.addEventListener('click', () => selectTrack(trackIdx + 1, true));
    btnArenaBgm?.addEventListener('click', toggleBgm);
    btnArenaNext?.addEventListener('click', () => selectTrack(trackIdx + 1, true));

    [p5BgmTracks, inBgmTracks].forEach((wrap) => {
      wrap?.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-track]');
        if (!chip) return;
        selectTrack(parseInt(chip.dataset.track, 10) || 0, true);
      });
    });

    function setBgmVolume(val) {
      bgmVol = Math.max(0, Math.min(100, parseInt(val, 10) || 0));
      localStorage.setItem('dtdq_bgm_vol', String(bgmVol));
      if (volSlider) volSlider.value = String(bgmVol);
      if (inVolSlider) inVolSlider.value = String(bgmVol);
      if (inVolPct) inVolPct.textContent = `${bgmVol}%`;
      if (masterGain && bgmCtx) {
        masterGain.gain.setTargetAtTime((bgmVol / 100) * 0.42, bgmCtx.currentTime, 0.04);
      }
    }

    volSlider?.addEventListener('input', () => setBgmVolume(volSlider.value));
    inVolSlider?.addEventListener('input', () => setBgmVolume(inVolSlider.value));

    syncBgmUI();
  })();
})();
