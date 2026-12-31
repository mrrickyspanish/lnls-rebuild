"""Cut the players out of a real photo, as a transparent PNG for make_cover.py.

    python tools/covers/cutout.py photo.jpg cut.png
    python tools/covers/cutout.py photo.jpg cut.png --crop 40 0 340 800

Use --crop (left top right bottom) when the photo holds something that is not
the story, so only the player you want is cut. Look at the result before you
build a cover from it.
"""
import argparse

from PIL import Image
from rembg import new_session, remove


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('photo')
    p.add_argument('out')
    p.add_argument('--crop', type=int, nargs=4, metavar=('L', 'T', 'R', 'B'))
    p.add_argument('--model', default='isnet-general-use', help='rembg model. birefnet-general is cleaner and needs about 4 GB of memory')
    args = p.parse_args()
    img = Image.open(args.photo).convert('RGB')
    if args.crop:
        img = img.crop(tuple(args.crop))
    remove(img, session=new_session(args.model), post_process_mask=True).save(args.out)
    print(f'saved {args.out}')


if __name__ == '__main__':
    main()
