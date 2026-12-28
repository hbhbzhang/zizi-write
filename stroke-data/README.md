# ZiziWrite stroke data / 字字练写笔顺数据

Stroke outlines and medians for 4056 simplified Chinese characters, exactly as used in the ZiziWrite app. Free for anyone to use, change and redistribute under the **Arphic Public License** ([ARPHICPL.TXT](ARPHICPL.TXT)).

- **Source:** [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) `graphics.txt`, commit `bddc96d41bef78427ed0e034e9f7e31d71fd1b92`, derived from the Arphic PL KaitiM GB and Arphic PL UKai fonts. Upstream notice: [makemeahanzi-COPYING.txt](makemeahanzi-COPYING.txt).
- **Copyright:** (C) 1999 Arphic Technology Co., Ltd.; 2016 Shaunak Kishore.
- **File:** `ziziwrite-strokes.json`

## Changes made (December 2026, Hongbo Zhang)

1. Kept only the characters used in ZiziWrite.
2. Flipped the vertical axis (`y' = 900 - y`), so y points down in a 1024 x 1024 box.
3. Merged each stroke's outline and median into one object and renamed the fields.

Thirty-seven characters missing from the source (凊, 俶, 磻, 輶, 寔, 芼, 芣, 苢, 袺, 襭, 晞, 涘, 沚, 蕡, 巘, 嵁, 佁, 飏, 棨, 襜, 秾, 珶, 遝, 袿, 珰, 𬴂, 𫐓, 滫, 螣, 囋, 鴳, 呺, 洴, 澼, 絖, 狌, 斄) were assembled from parts of other characters in the same data. All other stroke shapes and stroke orders are unchanged. The data comes with no warranty.

## 中文说明

这是字字练写 App 里实际使用的笔顺数据，共 4056 个字，按 Arphic Public License 公开，任何人都可以免费使用、修改和再分发。2026 年 12 月做过的改动：只保留 App 用到的字；上下翻转坐标；合并并改名字段。原数据里没有的 37 个字（凊、俶、磻、輶、寔、芼、芣、苢、袺、襭、晞、涘、沚、蕡、巘、嵁、佁、飏、棨、襜、秾、珶、遝、袿、珰、𬴂、𫐓、滫、螣、囋、鴳、呺、洴、澼、絖、狌、斄）是用同一套数据里的部件拼成的；其他字没有重画笔画，也没有改笔顺。
