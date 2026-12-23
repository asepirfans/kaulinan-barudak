# Tekstur muka dari kulit MakeHuman (CC0): hanya bagian kepala yang diambil. python kulit.py <folder jpg asal>
import sys, numpy as np
from PIL import Image, ImageFilter
KOTAK = (.632, .155, 1.0, .862)                        # u0, v0 (dari atas), u1, v1
def main(src):
    for n, o in (('young_asian_male', 'kulit_l'), ('young_asian_female', 'kulit_p')):
        im = Image.open(f'{src}/skin_{n}.jpg').convert('RGB'); w, h = im.size; im = im.crop((int(KOTAK[0] * w), int(KOTAK[1] * h), int(KOTAK[2] * w), int(KOTAK[3] * h)))
        im = im.filter(ImageFilter.UnsharpMask(2.2, 70, 2)); im.save(f'aset/tekstur/{o}.jpg', quality=86); print(o, im.size)
    e = Image.open(f'{src}/eyes_darkbrown.png').convert('RGB'); w = e.width; c, r = (.705 * w, .297 * w), .285 * w; e.crop((int(c[0] - r), int(c[1] - r), int(c[0] + r), int(c[1] + r))).resize((256, 256), Image.LANCZOS).save('aset/tekstur/mata.jpg', quality=90)
if __name__ == '__main__': main(sys.argv[1])
