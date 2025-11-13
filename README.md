A simple IPC module for polybar for displaying custom data.
By default it shows a random pre-defined quote.
`success` and `error` messages will be "stacked".
Left click "dismisses" these messages one by one.
Right click clears all the stack.
If you're in a binding mode (If you've defined it to use with this ipc), messages won't be displayed until you've exited the binding mode.

Example:
- Display progress status/info on long running scripts.
- Display custom binding modes.
- Whatever other info you want on your polybar.

## IPC Module Setup

Steps, clone and install:
`npm i`

Change the Socket Path in `xipc.ts` and `xipc_client.ts`:
```ts
const SOCKET_PATH = '/home/light/tmp/polybar-xsse.sock';
```

Build:
`npm run build`

Define the module for polybar. Also change the path for the socket (`click-left` and `click-right`):
```ini
[module/xipc]
type = custom/script
exec = node ~/dev/xipc/dist/index.js

; The key setting: Polybar reads new lines from stdout immediately.
tail = true 

; Ignore the interval since updates are handled by `tail = true`
interval = 0 

; Format the module appearance
format = <label>
label = %output%
click-left = echo '{"command":"dismiss"}' | ncat -U /home/light/tmp/polybar-xsse.sock &
click-right = echo '{"command":"dismissall"}' | ncat -U /home/light/tmp/polybar-xsse.sock &
```

Include the Module on your bar, e.g.:
```ini
modules-left = launcher color-switch sep workspaces sep xipc
```

## Using as Script Progress Display
<video src="https://github.com/user-attachments/assets/69016079-b21c-4dd2-aa2f-11e0a9307552" width="800" autoplay loop muted></video>

This is the data that you need to send:
```ts
type EvType = '' | 'progress' | 'error' | 'success';

export interface EvSourceData {
  title?: string;
  dt: Date;
  /** '' = normal messages */
  type?: EvType;
  message?: string;
};
```
#### Typescript
If you're script uses Typescript also, then you can just copy `xipc_client.ts` to your project and use it like so:
```ts
import { XIpcClient } from './xipc_client';

aLongRunningScript()
  .then(() => {
    XIpcClient.getInstance().send({ title: 'Custom Script', message: 'Completed Successfully', type: 'success' });
  })
  .catch(err => {
    XIpcClient.getInstance().send({ title: 'Custom Script', message: 'Failed', type: 'error' });
    console.error(err);
  })
  .finally(() => {
    XIpcClient.getInstance().disconnect();
  });

async function aLongRunningScript() {
  XIpcClient.getInstance().send({ title: 'Custom Script', message: 'Initializing...', type: 'progress' });
  const queue = await getQueuedWork();
  for (let i = 0; i < queue.length; i++) {
    XIpcClient.getInstance().send({ title: 'Custom Script', message: `Processing: ${i + 1}/${queue.length}`, type: 'progress' });
    await process(queue[i]);
  }
}

```
#### Bash
You can send data to the socket directly with this one line, just make sure to use the correct socket path.
```bash
echo '{"title":"Custom Script","message":"Done","type":"success"}' | ncat -U /home/light/tmp/polybar-xsse.sock &
```
#### Other languages
Use AI to translate xipc_client.ts to your language, or find a way to send json data to the socket.

## i3 Binding Modes
Here's the data type for binding modes:
```ts
export interface EvBindingData {
  binding: string;
  desc?: string;
  options?: string;
  keys?: string;
}
```
If `desc` is provided, then `options` and `keys` will be ignored.

#### i3_binding.sh

Now, I wasn't able to send json data like: `'{"title":"Custom Script","message":"Done","type":"success"}` directly from i3config, so I had to create a separate script for it:
```sh
#!/bin/sh

TITLE=$1
DESC=$2
OPTIONS=$3
KEYS=$4

# 1. Execute the mode change using i3-msg
# We exit if the mode command fails, though it usually won't.
i3-msg "mode $TITLE" || exit 1

# 2. Send the notification to the Polybar socket (in the background)
# Again, make sure to change the socket path
echo "{\"binding\":\"$TITLE\",\"desc\":\"$DESC\",\"options\":\"$OPTIONS\",\"keys\":\"$KEYS\"}" | ncat -U /home/light/tmp/polybar-xsse.sock &

exit 0
```

#### i3config : Title + Description Example:
<video src="https://github.com/user-attachments/assets/0d1288ae-a5ee-4c49-b03d-31b360dad7da" width="800" autoplay loop muted></video>

```ini
# resize window (you can also use the mouse for that)
mode "Resize" {
  bindsym h resize shrink width 10 px or 10 ppt
  bindsym k resize grow height 10 px or 10 ppt
  bindsym j resize shrink height 10 px or 10 ppt
  bindsym l resize grow width 10 px or 10 ppt

  # same bindings, but for the arrow keys
  bindsym Left resize shrink width 10 px or 10 ppt
  bindsym Up resize grow height 10 px or 10 ppt
  bindsym Down resize shrink height 10 px or 10 ppt
  bindsym Right resize grow width 10 px or 10 ppt

  # back to normal: Enter or Escape or $mod+r
  bindsym Return exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "default"
  bindsym Escape exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "default"
  bindsym $mod+r exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "default"
}

# Change to Resize mode
bindsym $mod+r exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "Resize" "Use hjkl or arrow keys" "" ""
```

#### i3config : Title + Options and Keys Example:
<video src="https://github.com/user-attachments/assets/01fcfc37-686f-4d47-a7b8-6b4c0617c3d8" width="800" autoplay loop muted></video>

```ini
# Scripts Mode
mode "Scripts" {
  bindsym a exec --no-startup-id "/home/light/.nvm/versions/node/v22.19.0/bin/node /home/light/dev/ansacc/index.js"; exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "default"
  bindsym b exec --no-startup-id "/home/light/.nvm/versions/node/v22.19.0/bin/node /home/light/dev/bcel/src/index.js all"; exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "default"
  bindsym c exec --no-startup-id "/home/light/.nvm/versions/node/v22.19.0/bin/node /home/light/dev/bcel/src/index.js clear"; exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "default"
  bindsym l exec --no-startup-id "/home/light/.nvm/versions/node/v22.19.0/bin/node /home/light/dev/bcel/src/index.js last"; exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "default"
  bindsym p exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "Power Off?" "" "Yes::No" "yn";

  # back to normal: Enter or Escape or $mod+shift+c
  bindsym Return exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "default"
  bindsym Escape exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "default"
  bindsym $mod+shift+s exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "default"
}

bindsym $mod+shift+s exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "Scripts" "" "Ans Acc::BCel All::BCel Clear::BCel Last::Power Off" "abclp"

# Power Mode
mode "Power Off?" {
  bindsym y exec --no-startup-id /sbin/poweroff;
  bindsym n exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "default"

  # back to normal: Enter or Escape or $mod+shift+c
  bindsym Return exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "default"
  bindsym Escape exec --no-startup-id /home/light/dev/scripts/i3_binding.sh "default"
}
```
