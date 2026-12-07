interface ErrorInfo {
  message: string;
  source?: string;
  lineno?: number;
  colno?: number;
  time: number;
}

export class ErrorOverlay {
  private element: HTMLElement;
  private errors: ErrorInfo[] = [];
  private maxErrors = 10;
  private unhandledRejectionHandler: (event: PromiseRejectionEvent) => void;
  private errorHandler: (event: ErrorEvent) => void;

  constructor() {
    this.element = document.getElementById('error-overlay') as HTMLElement;
    this.element.hidden = true;

    this.unhandledRejectionHandler = this.onUnhandledRejection.bind(this);
    this.errorHandler = this.onError.bind(this);

    window.addEventListener('unhandledrejection', this.unhandledRejectionHandler);
    window.addEventListener('error', this.errorHandler);
  }

  private onUnhandledRejection(event: PromiseRejectionEvent): void {
    this.addError({
      message: `Unhandled promise rejection: ${String(event.reason)}`,
      time: Date.now(),
    });
  }

  private onError(event: ErrorEvent): void {
    this.addError({
      message: event.message,
      source: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      time: Date.now(),
    });
  }

  private addError(info: ErrorInfo): void {
    this.errors.push(info);
    if (this.errors.length > this.maxErrors) {
      this.errors.shift();
    }
    this.render();
    this.element.hidden = false;
  }

  private render(): void {
    const lines = this.errors.map((e) => {
      const loc = e.source && e.lineno !== undefined ? ` (${e.source}:${e.lineno})` : '';
      return `[${new Date(e.time).toLocaleTimeString()}] ${e.message}${loc}`;
    });
    this.element.textContent = lines.join('\n');
  }

  reportShaderError(message: string): void {
    this.addError({ message: `Shader error: ${message}`, time: Date.now() });
  }

  reportContextLost(): void {
    this.addError({ message: 'WebGL context lost', time: Date.now() });
  }

  clear(): void {
    this.errors = [];
    this.render();
    this.element.hidden = true;
  }

  destroy(): void {
    window.removeEventListener('unhandledrejection', this.unhandledRejectionHandler);
    window.removeEventListener('error', this.errorHandler);
    this.element.hidden = true;
  }
}
