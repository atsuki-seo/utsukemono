<p align="center">
  <img src="docs/utsukemono-icon.png" alt="Utsukemono" width="128" height="128" />
</p>

<h1 align="center">Utsukemono（ウツケモノ）</h1>
<p align="center">オンラインで集まって遊ぶ、ブラウザ人狼。</p>

## Quick start

```bash
git clone https://github.com/atsuki-seo/utsukemono.git
# または: git clone git@github.com:atsuki-seo/utsukemono.git
cd utsukemono
npm install
npm test
```

`npm test` が Java や Emulator で失敗する場合は [docs/development.md](docs/development.md) を参照。

ゲームルール検証のみ（smoke なし）: `npm run test:game`。方針は [docs/verification.md](docs/verification.md)。任意で [pre-commit](https://pre-commit.com/) フック（`pre-commit install` と `pre-commit install --hook-type pre-push`、手順は verification.md）。

## Documentation

**ドキュメント:** [docs/README.md](docs/README.md)（設計の Why / Why not、ルール、開発手順）

## References

- [wwolfjs](https://www.npmjs.com/package/wwolfjs)
