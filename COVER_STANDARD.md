# The Daily Dribble cover standard

Approved by RJ on December 31, 2026 ("That's the standard", on his decision board).
The eight rules below are the wording he approved. Change them only on his word.

The editor shows the same rules in the Cover image section
(`components/admin/ArticleForm.tsx`, `COVER_RULES`). Keep the two in step.

## The rules

1. A player is always the hero. No cover without one.
2. Five looks are in: two-color wash, one color on paper, painted collage, breakout frame, and the cinematic scene.
3. Out: flat cartoon repeats, loud clashing shapes, and big floating heads on a pattern.
4. The player's body and the moment carry it, not a posed face.
5. The player comes from a real photo you have the right to run. Higgsfield builds the world and the finish around it. No invented faces of real players.
6. Team colors lead.
7. Words on a cover only when the word is the idea, set by hand, never generated. Otherwise no words, because the site adds the headline.
8. Wide 16:9, 1920 by 1080, with the player big enough to read on a phone card.

## How RJ got here

He reacted to twelve reference covers, lettered A to L, on December 31, 2026.

| Look | His answer |
| --- | --- |
| A. Two-color wash | Liked |
| C. One color on paper | Liked |
| F. Painted collage | Liked |
| G. Breakout frame | Liked, with the note "Love" |
| H. Big type behind the player | Liked |
| L. Cinematic scene | Keep |
| B. Stacked motion | Not for us |
| D. Graphic burst | Not for us |
| E. Portraits on a pattern | Not for us |
| K. The score is the cover | Retired |
| I. 3D type world | Not answered |
| J. Straight game photo | Not answered |

Asked where the player comes from, he chose "Real photo plus Higgsfield" over
covers that are fully generated with no faces.

The rules are the operator's words, built from those taps. RJ wrote one word
himself ("Love"). He approved the wording as a whole.

## Photo rights

RJ, December 31, 2026, on the photo rights finding: "I'll carry the burden."

He supplies the photos and the rights question is his. What the finding said,
for the record: the standard editorial licences of the paid photo agencies
(Getty, Imagn, Icon Sportswire, Alamy) allow cropping and small fixes, and do
not allow cutting a player out to build a cover around him without written
approval. Photos under a Creative Commons Attribution licence do allow it, with
a credit line and a note that the photo was changed. This is a reading of the
licences as written, not legal advice.

Fill in the Photo credit field on every cover that uses a photo.

## Production notes

These are the operator's notes, not RJ's rules.

- **Keep the player in the middle.** The link preview (`lib/share/card.tsx`)
  shows the middle 58 percent of the cover's width. A hero near an edge is cut
  off there.
- **Higgsfield makes the world, never the player.** The editor holds one
  prompt per look. Four of them ask for a plate with no people. The cinematic
  scene shows the player from behind or with the face out of frame.
- **The player's pixels stay real.** `tools/covers/` cuts the player out of
  the photo and prints him in the look's finish. Nothing about him is redrawn.
- **Check every generated plate at full size** for stray words, logos or
  newsprint before it is used. Paint them out or make another.
- **Higgsfield spend follows RJ's credits rule:** check the balance, quote
  the exact cost, wait for his yes.

## First covers made to this standard

Lakers 131, Rockets 113 (December 29, 2026). Two options, both marked "Use it":

- The shot: two-color wash, purple and gold, from a game photo RJ supplied.
- He's back: one color on paper, a gold circle, from a warm-up photo RJ supplied.

The photos and the finished covers are not in this repository. The commands
that built them are in `tools/covers/README.md`.
