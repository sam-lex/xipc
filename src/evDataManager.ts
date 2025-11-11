import { Subject } from "rxjs";
import { Colors } from "./colors";

type EvType = '' | 'progress' | 'error' | 'success';

export interface EvSourceData {
  title?: string;
  dt: Date;
  /** '' = normal messages */
  type?: EvType;
  message?: string;
};

export class EvDataManager {
  private _stack: EvSourceData[] = [];
  private _reqUpdatePolybar$ = new Subject<string>();
  reqUpdatePolybar$ = this._reqUpdatePolybar$.asObservable();

  processData(data: EvSourceData) {
    if (data.type == 'error' || data.type == 'success')
      this._stack.push(data);
    if (!data.dt)
      data.dt = new Date();
    this._reqUpdatePolybar$.next(this._getPolybarStr(data));
  }

  getLastData(): string {
    return !!this._stack.length
      ? this._getPolybarStr(this._stack[this._stack.length - 1])
      : '';
  }

  dismissLastData(): void {
    if (!!this._stack.length)
      this._stack.pop();
    this._reqUpdatePolybar$.next(this.getLastData());
  }

  dismissAllData(): void {
    this._stack = [];
    this._reqUpdatePolybar$.next('');
  }

  private _getPolybarStr(data: EvSourceData): string {
    const title = !!data.title ? `${data.title} ` : '';
    const stack = !!this._stack.length && (data.type == 'success' || data.type == 'error')
      ?`[${this._stack.length}] `
      : '';
    const time = `${timeStr(data.dt)} `;
    const msg = data.message || '';
    const str = `${stack}${time}${title}${msg}`;
    switch (data.type) {
      case 'success': return `${Colors.GREEN}${str}${Colors.RESET}`;
      case 'progress': return `${Colors.ORANGE}${str}${Colors.RESET}`;
      case 'error': return `${Colors.RED}${str}${Colors.RESET}`;
      default: return str;
    }
  }
}

function timeStr(dt: Date): string {
  const h = dt.getHours().toString().padStart(2, '0');
  const m = dt.getMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
}

export function isEvSourceData(data: any): data is EvSourceData {
  return !!data.title
    && !!data.message
    && !!data.type;
}
