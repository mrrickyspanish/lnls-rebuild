# Cover tools

Two small scripts that build a cover to the standard in `COVER_STANDARD.md`:
a real player, cut out of a real photo, set into a world plate.

They run on a laptop or in a cloud session. They are not part of the site and
nothing here is deployed.

## Set up, once

```bash
python3 -m venv .venv-covers
```

```bash
.venv-covers/bin/pip install -r tools/covers/requirements.txt
```

The first cutout downloads a model of about 180 MB.

## 1. Cut the player out

```bash
.venv-covers/bin/python tools/covers/cutout.py photo.jpg cut.png
```

Add `--crop L T R B` when the photo holds something that is not the story.
Open `cut.png` and look at the edges before going on. If the edges are rough,
`--model birefnet-general` is cleaner and needs about 4 GB of memory.

## 2. Build the cover

Two-color wash (the hero in gold and purple over smoke):

```bash
.venv-covers/bin/python tools/covers/make_cover.py wash --cutout cut.png --out cover.jpg --preview preview.jpg
```

One color on paper (black and white on cream paper with one color circle):

```bash
.venv-covers/bin/python tools/covers/make_cover.py paper --cutout cut.png --out cover.jpg --preview preview.jpg
```

`--preview` saves what the link preview will show. Look at it: the player has
to be whole in that crop.

Useful settings: `--scale` and `--x` size and place the cutout, `--drop` pushes
it past the bottom edge, `--split 1` treats a lone player as the hero across
the whole frame (the default pushes anyone on the right back into purple),
`--circle X Y R` and `--color R G B` set the paper look's circle.

## The plates

`plates/smoke-purple-gold.jpg` and `plates/paper-cream.jpg` were generated on
Higgsfield on December 31, 2026 and have no people, words or logos in them.
For another team's colors, make a new plate with the matching prompt in the
editor's Cover image section and pass it with `--plate`. The wash look's
purple and gold ramps are set in `make_cover.py`; another team needs its own.

Only these two looks are built by the tool so far. Painted collage, breakout
frame and the cinematic scene are made by hand.

## The first two covers

Lakers 131, Rockets 113. The photos came from RJ and are not in this
repository.

```bash
.venv-covers/bin/python tools/covers/cutout.py shot.jpg shot-cut.png --model birefnet-general
```

```bash
.venv-covers/bin/python tools/covers/make_cover.py wash --cutout shot-cut.png --out the-shot.jpg
```

```bash
.venv-covers/bin/python tools/covers/cutout.py warmup.jpg warmup-cut.png --crop 40 0 340 800
```

```bash
.venv-covers/bin/python tools/covers/make_cover.py paper --cutout warmup-cut.png --out hes-back.jpg --drop 100
```
