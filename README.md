# Ellie's English · 逐句精听英语学习工具

<p align="center">
  <a href="https://github.com/poliscinotdatasci/ellies-english-app/releases/latest"><img src="https://img.shields.io/badge/%E2%AC%87%20%E4%B8%8B%E8%BD%BD%20DMG%20%C2%B7%20Download%20for%20Mac-2563EB?style=for-the-badge" alt="⬇ 下载 DMG · Download for Mac" height="48"></a>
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
