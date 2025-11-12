import { Colors } from './colors';
import { EvBindingManager, isEvBindingData } from './evBindingManager';
import { EvDataManager, isEvSourceData } from './evDataManager';
import { getRandomShortQuote } from './quotes';
import { XIpc } from './xipc';

export interface EvCommand {
  command: string;
}

const evBindingManager = new EvBindingManager();
evBindingManager.reqUpdatePolybar$
  .subscribe(str => updatePolybar('binding', str));

const evDataManager = new EvDataManager();
evDataManager.reqUpdatePolybar$
  .subscribe(str => updatePolybar('data', str));

const ipc = new XIpc();
ipc.start();
console.log(getQuote());

ipc.on('data', data => {
  if (isEvSourceData(data))
    evDataManager.processData(data);
  else if (isEvCommand(data))
    handleEvCommand(data);
  else if (isEvBindingData(data))
    evBindingManager.processBinding(data)
  else {
    console.log('unhandled...');
  }
});

function handleEvCommand(data: EvCommand): void {
  switch (data.command) {
    case 'dismiss':
      evDataManager.dismissLastData();
      break;
    case 'dismissall':
      evDataManager.dismissAllData();
      break;
    default: break;
  }
}

function isEvCommand(data: any): data is EvCommand {
  return !!data.command;
}

function getQuote(): string {
  return `${Colors.PURPLE}${getRandomShortQuote()}${Colors.RESET}`;
}

function updatePolybar(from: 'data' | 'binding', str?: string) {
  if (from == 'data' && evBindingManager.isActive)
    return;

  let value = str;
  if (from == 'binding' && !evBindingManager.isActive && str == '')
    value = evDataManager.getLastData();

  // Don't log if there are higher priority stuff (E.g.: binding modes)
  if (!!value)
    console.log(value);
  else
    console.log(getQuote());
}
