# Line by Line · 逐句精听

**[Open & install on Windows and Android](https://kaigu2024.github.io/ellies-english-app/)** · [Download standalone HTML](https://github.com/KaiGu2024/ellies-english-app/releases/latest/download/Line-by-Line.html)

This is an independent listening app inspired by [Shengqiao Lin’s Ellie’s English](https://github.com/poliscinotdatasci/ellies-english-app). The upstream repository distributes a Mac build without its source. Line by Line uses its own implementation and does not include that binary or its assets.

## Start a podcast lesson

Select **Random lesson · 随机精听** to start listening. Choose a topic to narrow the selection or choose one podcast and press **Play latest**. The app checks the publisher’s RSS feed on demand. No account or API key is needed. If autoplay is blocked, press **Play**.

| Topic | Podcasts |
| --- | --- |
| Social science | [Social Science Bites](https://podcasts.apple.com/us/podcast/id524122804), [Speaking of Psychology](https://podcasts.apple.com/us/podcast/id705934263), [EconTalk](https://podcasts.apple.com/us/podcast/id135066958), [The Insightful Leader](https://podcasts.apple.com/us/podcast/id294932425) |
| US politics | [The Political Scene](https://podcasts.apple.com/us/podcast/id268213039), [The Dispatch Podcast](https://podcasts.apple.com/us/podcast/id1493229344), [Why Is This Happening? with Chris Hayes](https://podcasts.apple.com/us/podcast/id1382983397) |

- Random mode shuffles shows and favors unseen episodes among the latest three. It checks the past 21 days for politics and 90 days for social science. Specific shows always start with their newest eligible episode.
- Practice an excerpt of roughly one to two minutes, taken a few minutes into the episode. It can start mid-sentence or include ads. **Full episode** streams the entire program. **Back to lesson** restores the excerpt.
- The first time you start a podcast, choose an automation mode. The browser remembers it. Change it in **Podcast settings · 自动学习设置**.
- A new lesson saves its audio, transcribes it on this device and begins playback with timed English lines. Chinese translations appear as they finish in both the player and **Transcript**. **Notebook** holds your saved words. The English-only and manual modes skip automatic translation.
- Local translation needs a supported browser and language pack. Only the online fallback option lets the app automatically send generated English podcast lines to MyMemory when local translation fails or times out. Edited or imported lines are excluded. Use **Retry** to fill missing translations after a connection or quota failure.
- Publishers and their delivery providers receive requests for feeds and audio. Each excerpt requests about 2 MB of audio plus the feed. Audio and personal notes stay on your device.

### Learning history · 学习历史

Open **History** to resume a saved excerpt at the last sentence, even offline. The browser stores audio, timestamps, captions, notes, stars and progress in IndexedDB. Remove a lesson to free space. Saved vocabulary stays in the notebook. The Podcast menu also lists the last 12 excerpts. Older lessons from before this update need to be reopened online once to save the audio when still available.

Use the same device, browser profile and app address. The web app and downloaded HTML have separate storage. Full streams and imported recordings are not copied to history. Reopen local files to restore their notes. Clearing browser data or running out of storage can remove offline access. **Export .md** saves notes and vocabulary. **Export .srt** saves timed subtitles. Both use the browser’s download settings.

**中文**　首次点击“随机精听”时可设置自动转录和翻译。若本机翻译不可用，可选择“本机优先，可用在线翻译”。在线服务只接收自动生成的英文播客字幕。学习历史保存在当前浏览器中，可离线恢复片段、字幕、进度、星标和笔记。点击“学习历史”继续或删除练习。手动导出的文件保存在浏览器指定的下载目录。

## Installation and local audio

1. Open in Edge or Chrome on Windows, or Chrome on Android. Select **Install** or use the browser's Install app / Add to Home screen menu. On Windows you can also open the downloaded HTML directly. File and web versions have separate storage.
2. **Open audio** accepts local MP3, WAV and other formats your browser can decode. Direct HTTPS audio links require a host that supports playback and seeking. Save the file locally for transcription. For podcasts use the built-in list. The URL field only accepts direct audio links.
3. **Subtitles** loads UTF-8 SRT or WebVTT. Put Chinese on a separate line in the same cue. Or choose **Transcribe** to generate timed English sentences from a local clip up to 20 minutes. For longer recordings, use subtitles or the default eight-second clips.
4. Choose 1, 3, 5 or infinite repetitions, change speed, toggle subtitles, edit lines or star a favorite. **Translate** translates the current line. Tap a word to look it up and save it. **Export .md** saves the current transcript, notes, stars and vocabulary.

**中文**　请使用 Windows 的 Edge 或 Chrome，安卓的 Chrome 打开上方网页，点“安装”或通过浏览器菜单“添加到主屏幕”。选择本地音频后，可导入 SRT/VTT 双语字幕或在本机转录不超过 20 分钟的英文录音。点击单词查词，点 Translate 翻译当前句子。再次打开同一音频即可继续练习。清除浏览器数据前请导出笔记。

### Offline use and privacy

- Once loaded, local playback, captions, notes and the glossary work offline. The browser stores transcript and notebook data locally. Reopen the same audio file to resume. Clearing site data removes these records.
- Optional [Whisper Tiny English](https://huggingface.co/Xenova/whisper-tiny.en) transcription downloads models and code from Hugging Face and jsDelivr. Allow roughly 65 MB initially. Audio stays on the device. Memory and speed vary, so try a short clip first. Check timings and text before studying.
- Manual line translation first tries the [browser's on-device translator](https://developer.chrome.com/docs/ai/translator-api), which may download language data. If unavailable, the app asks before sending the selected sentence to MyMemory. You can decline and enter the translation yourself.
- The offline glossary contains 28,131 selected [ECDICT](https://github.com/skywind3000/ECDICT/tree/39cfb9672c0906b63569e0453c2e6abfb9ab182a) entries with abbreviated definitions. See the [MIT notice](docs/ECDICT-LICENSE.txt).

Serve `docs/` on localhost for development. Run `node pack.cjs` to create the HTML in `dist/`. The glossary is included. To regenerate it, run `python dictionary.py path/to/ecdict.csv` using the linked revision. Increment the cache version in `docs/sw.js` for updates. To test offline restore, translation consent, partial failure, retries and SRT export, install Playwright and Chrome, build the HTML and run `node tests/podcast.cjs`. The test uses simulated feeds, audio and translation services.

## Original macOS distribution information

# Ellie's English · 逐句精听英语学习工具

<p align="center">
  <a href="https://github.com/poliscinotdatasci/ellies-english-app/releases/latest"><img src=".github/download-dmg.svg" alt="⬇ 下载 DMG · Download for Mac" width="250"></a>
  <br>
  <sub>免费 Free · Apple 芯片 Apple silicon (M1+) · macOS 12+</sub>
</p>

A free, offline-first macOS app for **intensive listening** practice in English.
Drop in any audio (or paste a podcast link), and it splits the audio sentence by
sentence, transcribes it locally, adds Chinese translations, and lets you look up
any word with one click.

一款**免费**的 Mac 精听工具：把音频逐句拆分、本机离线识别英文、自动配上中文翻译，
点任意单词即弹出词典。所有识别与查词都在本机进行，无需联网。

> **v1.7.0 更新：** 修复中文翻译失效的问题；新增苹果本机翻译（macOS 15+，可离线）；
> 翻译服务可自动切换，也可自己选。旧版翻译用不了的，请下载新版。
> See the [release notes](../../releases/latest).

> Free / 公益软件。Made by [Shengqiao Lin](https://shengqiaolin.com).

---

## Download / 下载

**[⬇︎ Download the latest release](../../releases/latest)**

- **Requirements / 系统要求:** Apple Silicon Mac (M1/M2/M3/M4 or newer), macOS 12+
- The app is **not** paid-signed by Apple, so macOS will warn you the first time.
  This is expected — see *First launch* below.

## First launch / 第一次打开

Because the app isn't notarized, macOS blocks it the first time. Any one of these works:

1. **Recommended:** double-click the app → click **Done** on the warning (do *not* move
   to Trash) → open **System Settings → Privacy & Security**, scroll down, find
   *"Ellie's English was blocked"*, click **Open Anyway** → confirm.
2. In the Applications folder, **right-click** (or Control-click) the icon → **Open** → **Open**.
3. If it says *"damaged"*, open **Terminal** and run:
   ```
   xattr -cr "/Applications/Ellie's English.app"
   ```
   then open it normally.

## What it does / 功能

- **Import:** drag in MP3 / m4a / wav, or paste an MP3 direct link, Apple Podcasts /
  小宇宙 episode link, or a podcast RSS feed. 音频由你自己提供或粘贴链接导入。
- **Sentence-by-sentence:** automatic segmentation + English transcription, done
  **entirely on-device** (takes seconds).
- **Click any word** for an instant dictionary (IPA, definitions, exam tags); save it
  to your notebook.
- **Chinese translation** appears under each line, free and with no account. The app
  uses Microsoft online and switches automatically to Apple's on-device translation
  (macOS 15+, works offline after a one-time language download), Google or MyMemory
  when needed. You can also pick a service in Settings.
  中文翻译免费、免注册，自动挑选可用的服务，也可以在"设置"里自己选。
- Loop a sentence (3 / 5 / ∞), adjust speed (0.5×–1.5×), hide the English or Chinese
  subtitle for pure listening, star sentences, and export sentences + notes to
  `.md` / `.txt`.

## Privacy / 隐私

Speech recognition and the dictionary are **fully offline**. Translation
normally sends the English sentence to an online service; choose Apple translation in
Settings to translate on your Mac instead (an online service is used only if it is
unavailable). Your audio, subtitles, and notes stay on your machine at
`~/Library/Application Support/ellies-english/`.

## License / 许可

Free to download and use. This repository distributes the macOS build only.
