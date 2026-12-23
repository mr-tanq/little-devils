# Prepares a private roster: finds where each supplied head sits on its body and cuts one soft-edged face per mood, so that the body,
# the hair and the outline never move when the mood changes. Usage: python roster-faces.py pack_folder out_folder
# pack_folder: roster.json and the PNGs it names. A character may carry "like" (the mood already drawn on its body), and "name".
import sys, os, json
import numpy as np, cv2
src, out = sys.argv[1:3]; spec = json.load(open(os.path.join(src, 'roster.json'))); os.makedirs(out, exist_ok=True); MOODS = ['idle', 'smug', 'sulk', 'shock']; done = []
read = lambda f: cv2.imread(os.path.join(src, f), cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
def flat(i): return cv2.cvtColor(i[..., :3] * i[..., 3:] + .5 * (1 - i[..., 3:]), cv2.COLOR_BGR2GRAY)
def ecc(a, b, W, mask, kind=cv2.MOTION_AFFINE, blur=(21, 9, 5)):
    for g in blur: cc, W = cv2.findTransformECC(a, b, W, kind, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 120, 1e-6), mask, g)
    return cc, W
yy, xx = np.mgrid[0:512, 0:512].astype(np.float32)
for c in spec['characters']:
    body = read(c['body']); feet = np.where(body[..., 3] > .15)[0].max(); body = cv2.warpAffine(body, np.float32([[1, 0, 0], [0, 1, 962 - feet]]), (1024, 1024)); heads = {m: read(c['heads'][m]) for m in MOODS}; gb = flat(body); al = body[..., 3]
    top = np.zeros(al.shape, np.uint8); top[8:480] = 255; best = None
    for m in ([c['like']] if c.get('like') else MOODS):
        for k in (1.0, 1.1):
            ys, xs = np.where(al[:420] > .5); cx = 512 if not len(xs) else np.median(xs[ys < 200]); W = np.array([[k, 0, cx - 256 * k], [0, k, 30]], np.float32)
            try: cc, W = ecc(flat(heads[m]), gb, W, top)
            except cv2.error: continue
            if best is None or cc > best[0]: best = (cc, m, W)
    cc, like, W = best; M = np.vstack([W, [0, 0, 1]]); ref = heads[like]; layers = {}; said = []
    # the four heads differ by a pixel or two: line them up with each other outside the face, so nothing jumps
    fcx, fcy, frx, fry = c.get('face', [258, 283, 146, 186]); out_face = ((((xx - fcx) / frx) ** 2 + ((yy - fcy) / fry) ** 2 > .8) & (yy < 440)).astype(np.uint8) * 255
    for m in MOODS:
        T = np.eye(2, 3, dtype=np.float32)
        if m != like: q, T = ecc(flat(ref), flat(heads[m]), T, out_face, blur=(9, 5)); said.append(f'{m} {q:.3f}')
        A = M @ np.linalg.inv(np.vstack([T, [0, 0, 1]])); layers[m] = cv2.warpAffine(heads[m], A[:2], (1024, 1024), flags=cv2.INTER_AREA if A[0, 0] < 1 else cv2.INTER_CUBIC)
    p = np.where(yy > fcy, 2.05, 2.8); r = (np.abs((xx - fcx) / frx) ** p + np.abs((yy - fcy) / fry) ** p) ** (1 / p); soft = np.clip((1 - r) / .15, 0, 1); soft = soft * soft * (3 - 2 * soft); mask = cv2.warpAffine(soft, M[:2], (1024, 1024))
    ys, xs = np.where(mask > .004); x0, x1, y0, y1 = xs.min() - 1, xs.max() + 2, ys.min() - 1, ys.max() + 2; side = max(x1 - x0, y1 - y0); x0 -= (side - (x1 - x0)) // 2; y0 -= (side - (y1 - y0)) // 2; d = os.path.join(out, c['id']); os.makedirs(d, exist_ok=True)
    ring = (mask > .05) & (mask < .6)
    for m in MOODS:
        f = np.clip(layers[m], 0, 1); a = mask * f[..., 3] * (al > .5); skin = ring & (body[..., 2] > .7) & (f[..., 2] > .7); gain = np.clip(body[skin][:, :3].mean(0) - f[skin][:, :3].mean(0), -.05, .05); rgb = np.clip(f[..., :3] + gain * (f[..., 2:3] > .5), 0, 1)
        cut = np.dstack([rgb, a])[y0:y0 + side, x0:x0 + side]; cv2.imwrite(os.path.join(d, m + '.png'), (cut * 255 + .5).astype(np.uint8))
    cv2.imwrite(os.path.join(d, 'body.png'), (body * 255 + .5).astype(np.uint8)); ys, xs = np.where(al > .15)
    ear = M[:2] @ np.array([460, 120, 1]); done.append({'id': c['id'], 'name': c['name'], 'face': [round(float(v) / 1024, 5) for v in (x0, y0, side)], 'fx': [round(float(v) / 1024, 4) for v in ear], 'ground': round(float(ys.max()) / 1024, 4)})
    print(c['id'], 'like', like, f'{cc:.3f}', 'tilt', round(float(np.degrees(np.arctan2(W[1, 0], W[0, 0]))), 1), 'heads', *said)
json.dump({'version': 1, 'characters': done}, open(os.path.join(out, 'roster.json'), 'w'), ensure_ascii=False, indent=1)
