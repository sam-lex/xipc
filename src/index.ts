import { Colors } from './colors';
import { EvDataManager, isEvSourceData } from './evDataManager';
import { getRandomShortQuote } from './quotes';
import { XIpc } from './xipc';

export interface EvCommand {
  command: string;
}

const evDataManager = new EvDataManager();
evDataManager.reqUpdatePolybar$
  .subscribe(str => {
    // TODO: Don't log if there are higher priority stuff (E.g.: binding modes)
    if (!!str)
      console.log(str);
    else
      console.log(getQuote());
  });

const ipc = new XIpc();
ipc.start();
console.log(getQuote());

ipc.on('data', data => {
  if (isEvSourceData(data))
    evDataManager.processData(data);
  else if (isEvCommand(data))
    handleEvCommand(data);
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
