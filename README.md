# CodecScout

Pick an image format and encoder settings before doing the encode.

I wanted to know how close a quick look at the pixels could get to trying
every option. CodecScout samples up to 4,096 pixel pairs and recommends one
setting. It runs locally and has no runtime dependencies.

## Use

```js
import { predict } from 'codecscout'

const { format, options, estimatedScore } = predict({ data, width, height })
```

Pass packed 8-bit sRGB pixels, three bytes per pixel, at least 2 × 2.
A Node Buffer or Uint8Array works. The first version handles opaque images only.

There are two controls.

```js
const pick = predict(image, {
  target: 80,
  formats: ['webp', 'jpeg']
})
```

- `target` defaults to 70 on the SSIMULACRA2 scale. It describes the visual
  quality you're aiming for. Each encoder has its own quality dial.
- `formats` defaults to JPEG, WebP, AVIF and PNG. Restrict it to what your
  encoder and viewer support.

`estimatedScore` is a prediction. If every allowed setting falls short,
you get the setting with the highest estimate. Compare the estimate to
your target before using it if that matters to your application.

### With Sharp

From a local checkout, run `npm ci` and use the package name in an ES module.
This example flattens transparency onto white before prediction.

```js
import sharp from 'sharp'
import { predict } from 'codecscout'

const { data, info } = await sharp('input.png')
  .flatten({ background: 'white' })
  .toColourspace('srgb')
  .raw()
  .toBuffer({ resolveWithObject: true })

const { format, options } = predict({ data, ...info })
const output = await sharp(data, { raw: info })[format](options).toBuffer()
```

Sharp is used for calibration and benchmarks. You can use another encoder,
but the same quality number can give a different result.

## How it works

The [profile](src/profile.json) contains 54 examples. Each row starts with
five measurements of texture, edges and color. The rest of the row records
the score and bytes per thousand pixels for each [setting](src/settings.js).

The five closest examples vote. A setting qualifies when four of them meet
the target. Among the qualifying settings, the one with the smallest total
normalized size wins. The estimate is the second-lowest of the five scores.

## Results

I used 36 public images to try out changes, then checked the result on
18 [other images](bench/public.js). At the default target, all 18 passed.
CodecScout picked the winning format on 17 and the smallest passing file
on 8. The benchmark tries 11 settings per image.

| Method | Passed at 70 | Total bytes | Mean encode time |
| --- | ---: | ---: | ---: |
| CodecScout | 18/18 | 531,404 | 25.9 ms |
| AVIF 60, effort 3 | 18/18 | 533,734 | 25.9 ms |
| WebP 80 | 16/18 | 684,234 | 20.8 ms |
| Smallest passing file per image | 18/18 | 497,586 | |

Predicting took about 0.05 ms per image on my Mac with Node 24.24,
Sharp 0.35.6 and SSIMULACRA2 from libjxl 0.11.1. Decoding and encoding
are separate costs. The gain over fixed AVIF 60 was just 0.44%.
At a target of 80, 16 of 18 predictions passed. Treat this as an experiment.

## Run the benchmarks

Use Node 22 or newer. The tests run with Node alone. Benchmarks also need
Sharp and the `ssimulacra2` command from [JPEG XL](https://github.com/libjxl/libjxl).

```sh
npm test
npm ci
npm run bench
```

The default run is offline. It uses two layouts reserved for testing.
These commands add your own images or run the public set separately.

```sh
npm run bench -- --input ./images
npm run bench:public
npm run bench:public -- --holdout
```

The first reads opaque PNG, JPEG and WebP files directly inside the folder.
The public runs fetch [VS Code screenshots](https://github.com/microsoft/vscode-docs/tree/98fd20ed40dfda56a143a4f10fa7f244e70ad07a/docs)
and [OpenCV samples](https://github.com/opencv/opencv/tree/f222ae939b4662151d88efd43e9557586129d946/samples/data)
from GitHub and fit them inside 800 × 600 without enlarging them.
Use the 36 development images while making changes. Save `--holdout`
for the final check. It writes a separate report to `.local/holdout.json`.

Press Ctrl+C to stop. Repeat the command to reuse completed scores.
Results and the measurement cache stay in the ignored `.local/` directory.
Use a fresh cache when changing the scorer or measuring encode time on a new machine.

- `format` counts matches with the winning format, regardless of quality.
- `exact` counts files that passed and matched the winning size.
- `bytes` includes all outputs, even misses. Compare it alongside `passed`.
- `extraPercent` averages each passing file's percentage above its own best size.
- Prediction timings use 50 calls per decoded image. Encode timings use one
  encode per setting. Lossy outputs are decoded and scored. Lossless outputs
  have to match every pixel.

## Rebuild the profile

Put the 24 original [Kodak images](https://r0k.us/graphics/kodak/) in
`.local/photos/kodak/`, named `kodim01.png` through `kodim24.png`.

```sh
npm run train -- .local/photos/kodak
npm run bench -- --kodak .local/photos/kodak
```

Training replaces `src/profile.json` using 36 rendered scenes and 18 photos.
Every fourth photo is reserved for the benchmark. Local fonts and encoder
versions affect the measurements. Keep new evaluation images out of training.
