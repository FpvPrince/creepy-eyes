# creepy-eyes

Creepy blinking eyes for your terminal, built out of their own source code.

![Red eyes opening, looking around and staring](media/red.gif)

Eyes open in the dark, look around, blink at their own pace and disappear. Every 10 to 17 seconds they notice you, one after another, until all of them are staring.

Look closely at the whites of the eyes: the text in them is `creepy-eyes.js` itself.

## Quick start

You need [Node.js](https://nodejs.org) 14 or newer. There is nothing else to install.

```sh
git clone https://github.com/FpvPrince/creepy-eyes.git
cd creepy-eyes
node creepy-eyes.js
```

For red eyes:

```sh
node creepy-eyes.js --red
```

Or run it without cloning:

```sh
npx github:FpvPrince/creepy-eyes --red
```

## Black and white

![Black and white eyes](media/mono.gif)

This is the default look.

## Controls

| Key | What it does |
| --- | --- |
| `Space` | All eyes stare at you |
| `Q`, `Esc` or `Ctrl+C` | Quit |

## Options

| Option | What it does |
| --- | --- |
| `--red` | Red eyes |
| `--all` | Quitting one window closes every window started with `--all` |
| `--help` | Show the options |

## Tips

- **Make the window bigger.** Larger windows get larger eyes.
- **Change the font size.** A smaller font gives you more eyes with finer detail. A larger font makes the code easier to read.
- **Use a terminal with 24-bit color**, such as Windows Terminal, iTerm2, Kitty, Alacritty, GNOME Terminal or the VS Code terminal. Without it, the shades may look wrong.

## Full screen on every monitor (Windows)

`start-fullscreen.ps1` opens the eyes full screen on each monitor. It needs [Windows Terminal](https://aka.ms/terminal), which comes with Windows 11. Run it from the `creepy-eyes` folder:

```powershell
powershell -ExecutionPolicy Bypass -File .\start-fullscreen.ps1 -Red
```

Leave out `-Red` for black and white. Press `Q` in any window to close them all.

### Start at sign-in

```powershell
powershell -ExecutionPolicy Bypass -File .\start-fullscreen.ps1 -Install -Red
```

This adds a shortcut to your Startup folder. The shortcut points to this folder, so run the command again if you move it.

To remove it:

```powershell
powershell -ExecutionPolicy Bypass -File .\start-fullscreen.ps1 -Uninstall
```

## How it works

1. Each eye is a small set of formulas: two curves for the eyelids, a circle for the iris, and a round or slit pupil.
2. For every character cell, the program samples the eye at eight points and averages the brightness.
3. Brightness picks the character, from `.` and `'` for the faint eyelids up to `#`, `@` and `W` for the bright iris. The whites are filled with the program's own source, so the code stays still while the gaze slides over it.
4. Only the cells that changed are sent to the terminal, 25 times a second.

To make your own eyes, edit `THEMES` near the top of `creepy-eyes.js`. Each line is one kind of eye: the brightness of the white, the iris and the eyelids, the pupil shape, and how bloodshot it is. `paint` sets the color.

## Platforms

Tested on Windows 11 with Windows Terminal. The animation uses only Node.js and standard terminal codes, so it should also run on macOS and Linux. If something looks wrong there, please open an issue.

## License

[MIT](LICENSE)
