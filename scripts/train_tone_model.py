"""Fits the small tone net on .cache/tone-model/features.json. Run through build-tone-model.mjs.

One hidden layer of 24. Prints how it does on words and on a voice it did not
train on; the shipped model then trains on both voices.
"""
import json
import numpy as np
import torch

torch.manual_seed(0)
rng = np.random.RandomState(0)
torch.set_num_threads(4)
P = 12  # contour points; then length, creak, alone, last, pitch before, pitch after, rise
rows = json.load(open(".cache/tone-model/features.json"))


def arrays(rs):
    return torch.tensor([r["x"] for r in rs], dtype=torch.float32), torch.tensor([r["tone"] - 1 for r in rs])


def vary(X, y):
    """Other voices: wider or narrower range, a drift, a shift, other lengths."""
    X, n = X.clone(), len(X)
    # Learners say the full textbook dip; the recordings mostly have the short low 3rd.
    dip = (y == 2) & (X[:, 15] == 1) & (torch.rand(n) < 0.35)
    k = int(dip.sum())
    if k:
        t = torch.linspace(0, 1, P)
        turn, start = torch.empty(k, 1).uniform_(0.35, 0.65), torch.empty(k, 1).uniform_(-2, 2)
        low, end = torch.empty(k, 1).uniform_(-6, -2), torch.empty(k, 1).uniform_(-1, 3.5)
        X[dip, :P] = torch.where(t < turn, start + (low - start) * t / turn, low + (end - low) * (t - turn) / (1 - turn))
    g = torch.empty(n, 1).uniform_(0.55, 1.5)
    X[:, :P] = X[:, :P] * g + torch.randn(n, 1) * 0.6 * torch.linspace(-0.5, 0.5, P) + torch.randn(n, 1) * 0.6 + torch.randn(n, P) * 0.15
    X[:, 16:18] = X[:, 16:18] * g + torch.randn(n, 2) * 0.5 * (X[:, 16:18] != 0)
    X[:, 12] *= torch.empty(n).uniform_(0.7, 1.5)
    X[:, 13] *= torch.empty(n).uniform_(0, 1.5)
    X[:, 18] = X[:, P - 1] - X[:, 0]
    return X


def fit(rs, hidden=24, steps=3000):
    X, y = arrays(rs)
    mu, sd = X.mean(0), X.std(0) + 1e-3
    m = torch.nn.Sequential(torch.nn.Linear(X.shape[1], hidden), torch.nn.Tanh(), torch.nn.Linear(hidden, 4))
    opt = torch.optim.AdamW(m.parameters(), 4e-3, weight_decay=1e-2)
    plan = torch.optim.lr_scheduler.CosineAnnealingLR(opt, steps)
    w = 1 / torch.bincount(y, minlength=4).float()
    for _ in range(steps):
        i = torch.randint(0, len(X), (512,))
        loss = torch.nn.functional.cross_entropy(m((vary(X[i], y[i]) - mu) / sd), y[i], weight=w / w.mean(), label_smoothing=0.03)
        opt.zero_grad()
        loss.backward()
        opt.step()
        plan.step()
    return m, mu, sd


def report(name, model, rs, at=0.2):
    m, mu, sd = model
    X, y = arrays(rs)
    p = m((X - mu) / sd).softmax(1).detach()
    said = p[range(len(y)), y]
    other = p[torch.nn.functional.one_hot(y, 4) == 0]
    each = [round((p[y == t].argmax(1) == t).float().mean().item(), 2) for t in range(4)]
    print(f"{name:28s} {len(y):5d}  best guess right {(p.argmax(1) == y).float().mean():.3f} {each}  refuses right {(said < at).float().mean():.3f}  passes wrong {(other >= at).float().mean():.3f}")


words = [r for r in rows if r["voice"] == "words"]
clips = [r for r in rows if r["voice"] == "clips"]
names = sorted({r["word"] for r in words})
held = set(rng.permutation(names)[: len(names) // 5])
new = [r for r in words if r["word"] in held]
model = fit([r for r in words if r["word"] not in held])
report("new words", model, new)
report("  alone", model, [r for r in new if r["n"] == 1])
report("  first of two", model, [r for r in new if r["n"] == 2 and r["i"] == 0])
report("  last of two", model, [r for r in new if r["n"] == 2 and r["i"] == 1])
report("another voice", model, clips)

m, mu, sd = fit(rows)
flat = lambda t: [round(v, 3) for v in t.flatten().tolist()]
json.dump(
    dict(mu=flat(mu), sd=flat(sd), w1=flat(m[0].weight), b1=flat(m[0].bias), w2=flat(m[2].weight), b2=flat(m[2].bias)),
    open("src/lib/learn/toneModel.json", "w"),
    separators=(",", ":"),
)
