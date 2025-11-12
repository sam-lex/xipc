import { Subject } from "rxjs";
import { Colors } from "./colors";

// const options = 'Laptop Mode; Desktop Mode; Balance; Baseball';
// const keys = 'ldba';

export interface EvBindingData {
  binding: string;
  desc?: string;
  options?: string;
  keys?: string;
}

export class EvBindingManager {
  private _reqUpdatePolybar$ = new Subject<string>();
  reqUpdatePolybar$ = this._reqUpdatePolybar$.asObservable();
  isActive = false;

  processBinding(data: EvBindingData) {
    if (data.binding == 'default')
      this.defaultMode();
    else {
      this.isActive = true;
      let str = `${Colors.BINDING_TITLE} ${data.binding} ${Colors.RESET}  `;
      if (!!data.desc)
        str += `${Colors.BINDING_NORMAL}${data.desc}${Colors.RESET}`;
      else if (!!data.options && !!data.keys)
        str += getFormattedOptions(data.options, data.keys, Colors.BINDING_KEY, `${Colors.RESET}${Colors.BINDING_NORMAL}`);

      this._reqUpdatePolybar$.next(str);
    }
  }

  defaultMode() {
    this.isActive = false;
    this._reqUpdatePolybar$.next('');
  }

}

export function isEvBindingData(data: any): data is EvBindingData {
  return !!data.binding;
}

/**
 * Generates the formatted string by highlighting the keybinding letter in each option.
 * @param optionsString - The semicolon-separated list of options.
 * @param keysString - The keybinding characters for each option.
 * @param highlightStart - The string to use for the highlight start.
 * @param highlightEnd - The string to use for the highlight end.
 * @returns The formatted string.
 */
function getFormattedOptions(
  optionsString: string,
  keysString: string,
  highlightStart: string,
  highlightEnd: string
): string {
  // 1. Split the options string into an array of individual options
  const optionList = optionsString.split('::').map(s => s.trim());
  
  // 2. Convert keys string to an array of characters
  const keyList = keysString.split('');

  // 3. Check for matching length (optional, but good for validation)
  if (optionList.length !== keyList.length) {
    throw new Error('Options and keys arrays must have the same length.');
  }

  // 4. Map and format each option
  const formattedOptions = optionList.map((option, index) => {
    const key = keyList[index];

    // Create a RegExp to find the first occurrence of the key, case-insensitive
    // The pattern is built to match the key globally ('g') and case-insensitively ('i').
    // Since we only want to replace the FIRST occurrence, we use String.prototype.replace()
    // without the global flag on the regex.
    const regex = new RegExp(key, 'i');
    
    // Replace the found character with the highlight tags around the original match ($&).
    // The original character's case is preserved by using the '$&' in the replacement string.
    return option.replace(regex, `${highlightStart}$&${highlightEnd}`);
  });

  // 5. Join the formatted options with the separator ' | '
  return formattedOptions.join('   ');
}
