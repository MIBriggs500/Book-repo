MARKDOWN STYLE GUIDE
====================
Based on your custom parser (js.js)


HEADINGS
--------
## Section Title      →  <h2> — major section break
### Sub-heading        →  <h3> — sub-section
#### Intro Text        →  <h4 class="intro"> — styled intro label

Note: Only ##, ###, and #### are supported. H1 (#) is not parsed.


INLINE FORMATTING
-----------------
**bold text**          →  <strong> — bold
*italic text*          →  <em> — italic
_italic text_          →  <em> — italic (alternate)

Note: Links, inline code, and strikethrough are not supported.


PARAGRAPHS & BREAKS
-------------------
Blank line between text  →  New <p> paragraph
---  or  ***             →  <hr class="scene-break"> — scene divider

Note: Lines within the same paragraph block are joined with a space,
not line-broken. Use a blank line to start a new paragraph.


BLOCKQUOTES
-----------
> Line one
> Line two
> Line three

  →  <blockquote> — multi-line block; lines joined with <br>

Note: Consecutive lines starting with "> " are collected into one
blockquote. A blank line ends it.


CUSTOM CLASSES
--------------
::Etched text here::         →  <p class="etched"> — styled etched text

:quote: Text on same line    →  <p class="quote"> — single-line quote

:quote:                      →  <p class="quote"> — multi-line block quote
Line one                        (ends on blank line)
Line two

Tip: ::text:: is for short etched/epigraph labels. Use the block
:quote: form for multi-line verse or poetry.


WHAT'S NOT SUPPORTED
--------------------
# H1 headings          →  Not parsed — avoid
[links](url)           →  Not parsed — renders as plain text
- lists / 1. lists     →  Not parsed — renders as plain text
`inline code`          →  Not parsed — renders as plain text


GOTCHAS
-------
- Lines in the same paragraph block are joined with a space. You need
  a blank line for separation, not just a single newline.

- The :quote: block form collects lines until the next blank line.
  Always leave a blank line after multi-line quote blocks or the next
  paragraph will be swallowed into the quote.

- --- and *** both produce scene breaks, but must be on a line by
  themselves with no other content.

- ::text:: etched syntax is single-line only. Use the block :quote:
  form for anything spanning more than one line.