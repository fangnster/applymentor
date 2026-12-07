# PDF font

regular.ttf is a static weight 400 instance of [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc), distributed under the [SIL Open Font License 1.1](OFL.txt). The font has its own license alongside the MIT application code.

The source was NotoSansSC[wght].ttf. We used FontTools varLib.instancer with wght=400 and corrected the inherited Thin naming records to Regular. The server embeds only the glyphs needed for each PDF, including a Unicode map for text extraction. No remote font service receives résumé text. Word viewers choose installed fonts and may paginate differently.
