# CW-Trainer

**[Open CW Trainer](https://rgnng.github.io/cw-trainer/)**

Offline morse code (CW) trainer based on Koch method. Inspired by the great [LCWO.net](https://lcwo.net/)

This fork adapts [spasutto’s CW Trainer](https://github.com/spasutto/cw-trainer) for touch screens. Open `cw-trainer.html` in a browser, or serve the repository as a static site. For a local preview, run `python3 -m http.server 8000` and open [the trainer](http://localhost:8000/cw-trainer.html).

<p align="center">
  <a href="images/screenshot.png"><img src="images/screenshot.png" width="300" alt="CW Trainer on a phone with lesson keys K and M"></a>
</p>

## Practice on a phone

- Choose a lesson and tap **Play**. Use **Lesson keys** to enter the characters you hear. Turn it off to use your phone’s keyboard. The browser remembers your choice.
- Open **Practice settings** to adjust groups, spacing and recent-letter emphasis, or select **Play my own text**. The gear on the player opens audio settings.
- Tap **Check answers** to see your score. Tap a group in the results to hear it again.
- When using the hosted page, tap the download icon next to the daily timer to save an offline HTML file. Include *Oliver Twist* if you want Free Text offline. The download icon inside the player saves the exercise audio.

### Koch method

Start with lesson 1. Try 20–25 WPM with an effective speed of 10 WPM. Listen for each character and write it down as you hear it. A score of 90% or higher unlocks the **Next lesson** button.

To slow down the exercise, lower **Eff. WPM** or increase **Extra word spacing** in seconds.

There are 40 lessons consisting in letters/symbols and 9 additional lessons :
 - Letters
 - Numbers
 - Symbols : 19 symbols (for the most part not included in Koch's lessons)
 - Custom Set : choose wich symbols to focus on
 - Prosigns : common prosigns
 - Callsigns : random callsigns
 - Simple phrases : basic sentences (article/adjective/noun)
 - QSO : chunks of sample QSO, with randomly generated callsigns, RST...
 - Free text : Randomly picked portions of Oliver Twist (by Charles Dickens, thanks to [Project Gutenberg](https://www.gutenberg.org/ebooks/730) !)

### Simple mode
Tap **Play character** and enter the character you hear. A correct answer plays the next character. Tap **Replay character** or press space to listen again.

### Learn mode
Type a letter/symbol and it will be played in morse, displayed in dots and dashes and also spelled out loud in the current browser defined language (if your browser [support speech synthesis](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis#browser_compatibility). Note also that speech synthesis on Android/iOS **[doesn't work very well](https://talkrapp.com/speechSynthesis.html)**).

## Commands
*Note* : some of these shortcuts might needs the usage of <kbd>ctrl</kbd> key if input has focus
 - <kbd>space</kbd> : pause
 - <kbd>left</kbd>/<kbd>right</kbd> : fast forward/rewind
 - <kbd>end</kbd>/<kbd>home</kbd> : fast fwd to start/end
 - <kbd>ctrl</kbd>-<kbd>enter</kbd> : submit answers
 - <kbd>ctrl</kbd>-<kbd>R</kbd> : reset
 - **right click on  play** (long click on touch devices) to activate "Automatic start"
 - **double click on app's name** to display symbols currently being played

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
  <morse-player id="player2" clearzone="true">this text is played in morse</morse-player>
  <morse-player id="player3" wpm="25" effwpm="17" tone="1000" configbutton="false">this also</morse-player>
```
