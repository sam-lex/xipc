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
 * Prioritizes matching the key to the first letter of a word; falls back to the first overall occurrence.
 * @param optionsString - The '::'-separated list of options.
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
  const optionList = optionsString.split('::').map(s => s.trim());
  const keyList = keysString.split('');

  if (optionList.length !== keyList.length) {
    throw new Error('Options and keys arrays must have the same length.');
  }

  const formattedOptions = optionList.map((option, index) => {
    const key = keyList[index];
    const highlightTags = `${highlightStart}$&${highlightEnd}`;

    // --- STRATEGY 1: Match First Letter of a Word (Safely Handle Space) ---
    // Matches start of string (^) OR one or more spaces (\\s+), followed by the key.
    // Group 1 ($1) = the word boundary (^ or one/more spaces)
    // Group 2 ($2) = the key character
    const wordBoundaryRegex = new RegExp(`(^|\\s+)(${key})`, 'i');

    if (wordBoundaryRegex.test(option)) {
      
      // Use the function version of replace() for precise control over the output space.
      return option.replace(wordBoundaryRegex, (match, p1, p2) => {
        // If p1 is the start of the string (empty string), use no prefix.
        // If p1 is space(s), use a single space as the prefix.
        const prefix = p1 === '' ? '' : ' '; 
        const highlightedKey = `${highlightStart}${p2}${highlightEnd}`;
        
        // This ensures one and only one space is placed between words.
        return prefix + highlightedKey;
      });

    } 
    
    // --- STRATEGY 2: Match First Overall Occurrence (Fallback) ---
    else {
      // Use the simple regex that replaces the key with the highlighted version.
      const simpleRegex = new RegExp(key, 'i');
      return option.replace(simpleRegex, highlightTags);
    }
  });

  return formattedOptions.join('    ');
}