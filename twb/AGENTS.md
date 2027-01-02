# They Waved Back: for agents

Read [docs/llms.txt](docs/llms.txt) first, then [docs/SKILL.md](docs/SKILL.md) (how to run, look, test, pack, release) and [docs/STATUS.md](docs/STATUS.md) (what is next). What the owner decided is in [docs/DECISIONS.md](docs/DECISIONS.md) and wins over everything else here.

- Judge changes from pictures of the real renderer, next to `ref/`, never from code alone.
- Everything follows from the time t; any moment must be drawable in any order.
- Never edit `../public/twb/` by hand: it is made by `tools/pack.sh` and `tools/site/site.py`.
- At most two browsers at once: put `sh tools/heavy.sh` in front of everything that opens one.
- Push to `main` only when the owner agreed to that release: it is live two minutes later.
