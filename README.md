# CW-Trainer

**[Open CW Trainer](https://rgnng.github.io/cw-trainer/)**

Offline Morse code (CW) trainer. Inspired by the great [LCWO.net](https://lcwo.net/)

This fork adapts [spasutto’s CW Trainer](https://github.com/spasutto/cw-trainer) for touch screens. Open `cw-trainer.html` in a browser, or serve the repository as a static site. For a local preview, run `python3 -m http.server 8000` and open [the trainer](http://localhost:8000/cw-trainer.html).

<p align="center">
  <a href="images/screenshot.png"><img src="images/screenshot.png" width="300" alt="CW Trainer on a phone in Koch mode"></a>
</p>

## Practice on a phone

- Tap the lesson name below the speed controls to choose a lesson. Tap it again to collapse the dropdown, then tap **Play**. Tap the answer field and type what you hear using your device’s keyboard.
- Tap **−** or **+** to change speed. In Koch mode, open the lesson dropdown to adjust group length, group count, and word spacing. Tap the value itself to type a number or select a length.
- Tap the gear in the upper right for audio settings. The default tone is 345 Hz. To hear your own text, enter it in **Text to Morse test** and tap **Play**. This pauses practice and keeps your answers intact.
- To listen without scoring, turn off **Type answers** in Audio settings. Tap **Show sent text** to reveal the exercise. **Next groups** hides the text and plays a fresh set. Simple mode advances one character at a time.
- Tap the moon or sun next to the gear to switch themes. The browser remembers your choice.
- Each box represents one word or group. Simple phrases and Free Text hide the boxes. Pale boxes are upcoming, gold marks the current word, and solid teal marks completed words.
- Tap the center button to play or pause. Previous replays the gap before the word so you have time to listen. Next jumps straight to the next word. Double-tap or hold the previous button to return to the beginning. Skipping keeps playback paused if you paused it first.
- Tap **Check answers** to see your score. Tap a group in the results to hear it again.
- When using the hosted page, open the gear menu and select **Save CW Trainer for offline use**. Include *Oliver Twist* if you want Free Text offline.

### Koch mode

Choose a practice set and copy the groups you hear. Try 20–25 WPM with an effective speed of 10 WPM. To slow down the exercise, lower **Eff. WPM** or increase **Extra word spacing** in seconds.

**Prosigns** is the default for new users. You can also choose Letters, Numbers, Symbols, Custom, Callsigns, Simple phrases or Free Text. Choose **Custom** and tap **Edit** to pick your own characters. Free Text uses excerpts from [Oliver Twist](https://www.gutenberg.org/ebooks/730) by Charles Dickens.

### Simple mode

Use **Focus on mistakes** beside WPM to hear missed characters more often. Tap **Play character** and enter the character you hear. A correct answer plays the next character. Tap **Replay character** or press space to listen again.

## Commands
*Note* : some of these shortcuts might needs the usage of <kbd>ctrl</kbd> key if input has focus
 - <kbd>space</kbd> to play or pause
 - <kbd>left</kbd>/<kbd>right</kbd> for the previous or next word
 - <kbd>end</kbd>/<kbd>home</kbd> : fast fwd to start/end
 - <kbd>ctrl</kbd>-<kbd>enter</kbd> : submit answers
 - <kbd>ctrl</kbd>-<kbd>R</kbd> : reset
 - **right click on  play** (long click on touch devices) to activate "Automatic start"

## Reuse

The `CWPlayer` and `MorsePlayer` classes (defined in [morseplayer.js](morseplayer.js)) can be reused :

### CWPlayer
`CWPlayer` is the back-end of cw-trainer, in charge of the text-to-morse transcription and sound generation.

More infos [here](cwplayer.md) & [samples here](samples.html)
```html
  <script src="morseplayer.js"></script>
  <textarea id="cwtext" rows="4" cols="43" spellcheck="false">CQ CQ CQ DE F8XYZ K</textarea><br>
  <input type="button" onclick="player.play(cwtext.value)" value="play">
  <input type="button" onclick="player.pause()" value="pause">
  <input type="button" onclick="player.stop()" value="stop">
  <input type="button" onclick="player.WPM = 15" value="15 WPM">
  <input type="button" onclick="player.WPM = 25" value="25 WPM">
  <input type="button" onclick="player.EffWPM = 15" value="Eff 15 WPM">
  <input type="button" onclick="player.EffWPM = 25" value="Eff 25 WPM">
  <input type="button" onclick="player.Tone = 700" value="700 Hz">
  <input type="button" onclick="player.Tone = 1500" value="1500 Hz">
  <script>
    var player = new CWPlayer();
    //  or specify options
    //var player = new CWPlayer({'wpm': 25, 'effwpm': 12, 'tone': 1200});

    // Utility function (static)
    var translated = CWPlayer.translate("Bonjour");
    console.log(translated);
    // '-... --- -. .--- --- ..- .-.'

    // Input text is cleaned : 
    player.Text = "StrÀngé ïnpùt tèxt";
    console.log(player.Text);
    // 'STRANGE INPUT TEXT'
  </script>
```

### MorsePlayer
`MorsePlayer` is the "morse media player" HTML control used in cw-trainer (visible in Koch's tab).

More infos [here](morseplayer.md) & [samples here](samples.html)
```html
  <script src="morseplayer.js"></script>
  <style>
    #player2 {
      width: 380px;
    }
  </style>
  <morse-player id="player1" text="cq cq cq de F8XYZ" progressbar="false" predelay="2"></morse-player>
  <morse-player id="player2">this text is played in morse</morse-player>
  <morse-player id="player3" wpm="25" effwpm="17" tone="1000" configbutton="false">this also</morse-player>
```
