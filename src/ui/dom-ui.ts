/**
 * DOM overlay UI: main menu, HUD, pause modal, game over.
 * HTML/CSS overlay, not Three.js meshes.
 * Respects safe-area insets and prefers-reduced-motion.
 * Shop and Stats buttons exist but are disabled in MVP.
 */

export type Screen = 'menu' | 'hud' | 'pause' | 'gameover';

export interface UICallbacks {
  onPlay: () => void;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onShop: () => void;
  onStats: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
}

export class DomUI {
  private readonly container: HTMLElement;
  private readonly screens: Map<Screen, HTMLElement> = new Map();
  private currentScreen: Screen = 'menu';
  private callbacks: UICallbacks | null = null;

  // HUD elements
  private readonly scoreEl: HTMLElement;
  private readonly coinsEl: HTMLElement;
  private readonly multiplierEl: HTMLElement;
  private readonly pauseBtn: HTMLElement;

  // Game over elements
  private readonly finalScoreEl: HTMLElement;
  private readonly bestScoreEl: HTMLElement;
  private readonly reviveBtn: HTMLElement;
  private readonly reviveHeartEl: HTMLElement;

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;
    this.container = this._createContainer();

    // Build all screens
    this._buildMenu();
    this._buildHUD();
    this._buildPause();
    this._buildGameOver();

    // Cache HUD refs
    this.scoreEl = this.container.querySelector('[data-ui="score"]')!;
    this.coinsEl = this.container.querySelector('[data-ui="coins"]')!;
    this.multiplierEl = this.container.querySelector('[data-ui="multiplier"]')!;
    this.pauseBtn = this.container.querySelector('[data-ui="pause-btn"]')!;
    this.finalScoreEl = this.container.querySelector('[data-ui="final-score"]')!;
    this.bestScoreEl = this.container.querySelector('[data-ui="best-score"]')!;
    this.reviveBtn = this.container.querySelector('[data-ui="revive-btn"]')!;
    this.reviveHeartEl = this.container.querySelector('[data-ui="revive-heart"]')!;

    this._wireEvents();
    this.show('menu');
    document.body.appendChild(this.container);
  }

  setCallbacks(cb: UICallbacks): void {
    this.callbacks = cb;
  }

  show(screen: Screen): void {
    this.currentScreen = screen;
    for (const [s, el] of this.screens) {
      el.style.display = s === screen ? 'block' : 'none';
    }
    // Pause button only visible on HUD
    this.pauseBtn.style.display = screen === 'hud' ? 'block' : 'none';
  }

  get screen(): Screen {
    return this.currentScreen;
  }

  /** Update HUD values during gameplay. */
  updateHUD(score: number, coins: number, multiplier: number, shieldActive: boolean): void {
    this.scoreEl.textContent = score.toLocaleString();
    this.coinsEl.textContent = `×${coins}`;
    this.multiplierEl.textContent = `×${multiplier}`;
    this.multiplierEl.style.opacity = multiplier > 1 ? '1' : '0.4';
    this.multiplierEl.style.display = shieldActive ? 'none' : 'block';
    // Show shield indicator when active (could swap icon)
    if (shieldActive) {
      this.multiplierEl.textContent = 'SHIELD';
      this.multiplierEl.style.opacity = '1';
      this.multiplierEl.style.display = 'block';
    }
  }

  /** Update game over screen. */
  setGameOver(score: number, best: number, canRevive: boolean, revivesUsed: number): void {
    this.finalScoreEl.textContent = score.toLocaleString();
    this.bestScoreEl.textContent = best.toLocaleString();
    if (canRevive && revivesUsed === 0) {
      this.reviveBtn.style.display = 'block';
      this.reviveHeartEl.textContent = '1x ❤';
    } else {
      this.reviveBtn.style.display = 'none';
    }
  }

  destroy(): void {
    this.container.remove();
  }

  /* ---------- private ---------- */

  private _createContainer(): HTMLElement {
    const el = document.createElement('div');
    el.id = 'game-ui';
    el.className = 'ui-container';
    el.style.cssText = `
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 50;
      padding: env(safe-area-inset-top) env(safe-area-inset-right)
               env(safe-area-inset-bottom) env(safe-area-inset-left);
      box-sizing: border-box;
      font-family: 'CityRunUI', sans-serif;
    `;
    return el;
  }

  private _screen(id: string, name: Screen, html: string): HTMLElement {
    const el = document.createElement('div');
    el.id = id;
    el.className = 'ui-screen';
    el.dataset.screen = name;
    el.style.display = 'none';
    el.innerHTML = html;
    this.screens.set(name, el);
    this.container.appendChild(el);
    return el;
  }

  private _buildMenu(): void {
    this._screen(
      'ui-menu',
      'menu',
      `
      <div class="menu-card">
        <h1>CITY<span>RUN</span></h1>
        <button class="btn btn-play" data-action="play">PLAY ▶</button>
        <div class="btn-row">
          <button class="btn btn-disabled" data-action="shop" disabled>Shop</button>
          <button class="btn btn-disabled" data-action="settings" disabled>Settings</button>
          <button class="btn btn-disabled" data-action="stats" disabled>Stats</button>
        </div>
        <div class="currency">
          <span class="coin">✦</span><span id="ui-menu-coins">0</span>
          <span class="gem">✧</span><span id="ui-menu-gems">0</span>
        </div>
      </div>
    `
    );
  }

  private _buildHUD(): void {
    this._screen(
      'ui-hud',
      'hud',
      `
      <div class="hud-top">
        <button class="btn hud-pause" data-ui="pause-btn">‖</button>
        <div class="score" data-ui="score">0</div>
        <div class="coins" data-ui="coins">×0</div>
      </div>
      <div class="hud-center">
        <span class="power" data-ui="multiplier">×1</span>
      </div>
      <div class="lane-controls">
        <button class="lane-btn" data-lane="-1">◀</button>
        <button class="lane-btn" data-lane="1">▶</button>
      </div>
    `
    );
  }

  private _buildPause(): void {
    this._screen(
      'ui-pause',
      'pause',
      `
      <div class="modal">
        <h2>PAUSED</h2>
        <div class="modal-sound">
          <button class="btn sound-btn" data-action="toggle-sound">🔊</button>
          <button class="btn sound-btn" data-action="toggle-music">🎵</button>
        </div>
        <button class="btn btn-primary" data-action="resume">RESUME</button>
        <button class="btn btn-secondary" data-action="restart">RESTART</button>
        <button class="btn btn-secondary" data-action="main-menu">MAIN MENU</button>
      </div>
    `
    );
  }

  private _buildGameOver(): void {
    this._screen(
      'ui-gameover',
      'gameover',
      `
      <div class="modal">
        <h2 class="gameover-title">GAME OVER!</h2>
        <div class="score-row">
          <div>SCORE:</div>
          <div class="score-value" data-ui="final-score">0</div>
        </div>
        <div class="score-row">
          <div>BEST:</div>
          <div class="best-value" data-ui="best-score">0</div>
        </div>
        <button class="btn btn-primary revive-btn" data-ui="revive-btn" style="display:none">
          <span data-ui="revive-heart">1x ❤</span> REVIVE
        </button>
        <div class="btn-row">
          <button class="btn btn-secondary" data-action="retry">RETRY</button>
          <button class="btn btn-secondary" data-action="main-menu">HOME</button>
        </div>
      </div>
    `
    );
  }

  private _wireEvents(): void {
    const click = (el: Element, action: string) => {
      el.addEventListener('click', () => {
        const cb = this.callbacks;
        if (!cb) return;
        switch (action) {
          case 'play':
            cb.onPlay?.();
            break;
          case 'resume':
            cb.onResume?.();
            break;
          case 'restart':
            cb.onRestart?.();
            break;
          case 'main-menu':
            cb.onMainMenu?.();
            break;
          case 'shop':
            cb.onShop?.();
            break;
          case 'stats':
            cb.onStats?.();
            break;
          case 'toggle-sound':
            cb.onToggleSound?.();
            break;
          case 'toggle-music':
            cb.onToggleMusic?.();
            break;
          case 'retry':
            cb.onRestart?.();
            break;
        }
      });
    };

    this.container.querySelectorAll<HTMLElement>('[data-action]').forEach((el) => {
      const action = el.dataset.action!;
      click(el, action);
    });

    // Lane change buttons on HUD
    this.container.querySelectorAll<HTMLElement>('[data-lane]').forEach((el) => {
      el.addEventListener('click', () => {
        const evt = new CustomEvent('lanerequest', {
          detail: { dir: parseInt(el.dataset.lane!, 10) },
        });
        this.container.dispatchEvent(evt);
      });
    });
  }

  /** Expose lane request events for the input system to consume. */
  onLaneRequest(handler: (dir: -1 | 1) => void): void {
    this.container.addEventListener('lanerequest', (e: Event) => {
      const ce = e as CustomEvent<{ dir: number }>;
      handler(ce.detail.dir as -1 | 1);
    });
  }
}
