import OpenEXR, numpy as np


def read(f):
    with OpenEXR.File(f) as x:
        ch = x.channels()
        if 'RGBA' in ch:
            return ch['RGBA'].pixels.astype(np.float32)
        return np.stack([ch[k].pixels for k in 'RGBA'], -1).astype(np.float32)
