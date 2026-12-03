# js-framework-benchmark

Effect UI and Foldkit 0.x next to React, Vue, Svelte, Solid and vanilla JS on [krausest/js-framework-benchmark](https://github.com/krausest/js-framework-benchmark), the keyed table benchmark that most UI frameworks publish numbers for.

The harness already has entries for Foldkit and the other frameworks. `effect-ui/` is the entry for Effect UI. It isn't in the harness, and it doesn't need `@effect/ui` on npm: `run.sh` builds `packages/ui` from this checkout, packs it the way `pnpm publish` would, and installs the tarball. The version in the results is the commit.

## Results

Measured on 2026-12-03 with harness revision [`0f4e789`](https://github.com/krausest/js-framework-benchmark/tree/0f4e78932bf85ed60b163b801bbdbd720fdda54f), headless Chrome for Testing 159.0.8154.6, Node 26.13 and macOS 27.2.1, on an Apple M5 Pro (6 performance and 12 efficiency cores) with 64 GB of RAM. Effect UI is commit `8fa16b1`. The result files name `5ccb425`, the commit it was measured at, whose library and entry source is the same.

This is one run of the harness's defaults: 15 iterations of each CPU benchmark (25 of select row) and one of each memory and size benchmark. It ran with `INTERLEAVE=1`: one benchmark at a time, each for all seven frameworks in turn, the order reversed from one benchmark to the next. Other jobs shared the machine, and its load average was between 31 and 69 during the run, so every framework's times are about one and a half to two times what they were in a quieter run on this machine. The load average when each framework started each benchmark is in `results/interleaved/load.txt`. Earlier runs on this machine measured one framework at a time, and vanilla JS's times moved by 28% within minutes, so a busy stretch could fall on one framework's whole run.

Each cell is the median of the samples. Lower is better everywhere.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="charts/summary-dark.svg">
  <img alt="JavaScript time as a multiple of vanilla JS: Vanilla JS 1.00, Effect UI 1.69, Solid 2.41, Svelte 3.29, Vue 4.12, Foldkit 0.x 7.38, React 8.04" src="charts/summary-light.svg">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="charts/script-dark.svg">
  <img alt="JavaScript time on each of the nine CPU benchmarks, one bar per framework; the figures are in the script table below" src="charts/script-light.svg">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="charts/load-dark.svg">
  <img alt="First paint, compressed size and memory, one bar per framework; the figures are in the memory and size table below" src="charts/load-light.svg">
</picture>

| CPU, script (ms)      | vanillajs | effect-ui |  foldkit | react-hooks |      vue |   svelte |    solid |
| --------------------- | --------: | --------: | -------: | ----------: | -------: | -------: | -------: |
| create 1,000 rows     |       2.1 |       2.8 |     17.5 |        10.2 |      7.3 |      5.0 |      4.1 |
| replace 1,000 rows    |       4.6 |       6.2 |     23.1 |        18.0 |     12.1 |      9.2 |      8.1 |
| update every 10th row |       1.2 |       2.7 |     17.6 |        10.0 |      5.8 |      3.9 |      3.0 |
| select row            |       0.7 |       1.1 |      5.9 |         6.1 |      2.9 |      6.4 |      2.2 |
| swap rows             |       0.1 |       1.0 |      4.7 |        30.2 |      2.4 |      3.0 |      2.2 |
| remove row            |       0.7 |       0.5 |      2.5 |         2.1 |      3.7 |      1.3 |      0.7 |
| create 10,000 rows    |      20.0 |      27.3 |      124 |         210 |     54.9 |     35.3 |     37.2 |
| append 1,000 rows     |       2.1 |       2.8 |     15.6 |        10.2 |      6.7 |      4.4 |      4.0 |
| clear 1,000 rows      |      11.0 |      14.6 |     17.9 |        24.2 |     18.3 |     17.1 |     14.1 |
| **vs vanilla**        |  **1.00** |  **1.69** | **7.38** |    **8.04** | **4.12** | **3.29** | **2.41** |

| CPU, total (ms)       | vanillajs | effect-ui |  foldkit | react-hooks |      vue |   svelte |    solid |
| --------------------- | --------: | --------: | -------: | ----------: | -------: | -------: | -------: |
| create 1,000 rows     |      31.8 |      34.8 |     58.7 |        42.9 |     38.3 |     36.9 |     35.9 |
| replace 1,000 rows    |      36.0 |      40.3 |     62.8 |        53.7 |     47.7 |     42.0 |     40.6 |
| update every 10th row |      38.2 |      44.4 |     55.3 |        49.5 |     50.3 |     45.4 |     39.3 |
| select row            |       8.3 |      10.9 |     16.1 |        17.2 |     16.1 |     20.6 |     14.6 |
| swap rows             |      31.1 |      32.2 |     36.2 |         161 |     32.5 |     37.8 |     33.7 |
| remove row            |      22.0 |      25.4 |     23.5 |        25.3 |     27.5 |     25.2 |     23.9 |
| create 10,000 rows    |       341 |       351 |      496 |         604 |      385 |      351 |      405 |
| append 1,000 rows     |      35.5 |      36.3 |     55.1 |        43.9 |     42.9 |     39.4 |     37.0 |
| clear 1,000 rows      |      15.1 |      20.6 |     22.4 |        28.7 |     23.0 |     21.6 |     18.2 |
| **vs vanilla**        |  **1.00** |  **1.14** | **1.50** |    **1.72** | **1.31** | **1.28** | **1.17** |

| Memory and size           | vanillajs | effect-ui | foldkit | react-hooks |  vue | svelte | solid |
| ------------------------- | --------: | --------: | ------: | ----------: | ---: | -----: | ----: |
| ready memory (MB)         |       0.5 |       1.3 |     2.3 |         1.1 |  0.9 |    0.6 |   0.6 |
| run memory (MB)           |       1.8 |       3.0 |     6.1 |         4.4 |  3.9 |    2.9 |   2.7 |
| create/clear 5 times (MB) |       0.7 |       1.6 |     2.7 |         2.0 |  1.2 |    0.9 |   0.8 |
| uncompressed size (kB)    |      11.3 |       198 |     303 |         190 | 64.3 |   26.6 |  11.5 |
| compressed size (kB)      |       2.5 |      60.9 |    87.0 |        51.4 | 23.3 |    9.7 |   4.5 |
| first paint (ms)          |       105 |       498 |     868 |         386 |  134 |    142 |   109 |

`script` is the JavaScript that ran between the click and the end of the next paint, read from the Chrome trace. `total` is the whole of that time, most of it the browser's layout and paint. `vs vanilla` is the geometric mean, over the nine CPU benchmarks, of each framework's median over vanilla JS's. It's unweighted, unlike the harness's own result page, so vanilla JS's shortest times weigh as much as its longest: its swap rows took 0.1 ms in this run, which puts every framework at about 10 to 300 times vanilla JS on that benchmark alone.

On this machine a benchmark's totals move by several milliseconds from one batch of iterations to the next, whatever the framework, so compare frameworks with the `script` table, and read the `total` table for magnitudes. Sizes and first paint are one sample each, so treat them as rough: first paint moved most with the load, and vanilla JS's took 105 ms here against 57 ms in the quieter run. The harness slows the CPU down 4 times for update every 10th row, select row, swap rows and clear 1,000 rows, and 2 times for remove row, so those rows of the tables are 4 (or 2) times what the same work takes at full speed.

## What the results say

In script time, Effect UI runs the least JavaScript of the six frameworks on eight of the nine benchmarks. Solid is ahead on the ninth, clearing 1,000 rows (14.1 ms against 14.6 ms). Over the nine, Effect UI is 1.69 times vanilla JS, against 2.41 for Solid, 3.29 for Svelte and 4.12 for Vue. It needs about half Solid's script time to select a row (1.1 ms against 2.2 ms) and to swap two rows (1.0 ms against 2.2 ms), and two thirds to three quarters of it to create, replace or append rows. It's closest to Solid on update every 10th row (2.7 ms against 3.0 ms), removing a row (0.5 ms against 0.7 ms) and clearing. A second run in the same session, of this commit and Solid alternating, had the two level on update every 10th row (1.9 ms each) and Effect UI ahead on clearing (11.5 ms against 13.7 ms), so read those two as level.

The entry renders each row with `Html.template`, which builds a row by copying the nodes it built for the first one and writing the values that differ, and lists the rows with `h.list`, which builds again only the rows whose item changed and tells the runtime which ones those are. That's where creating, appending and replacing get their lead. Update every 10th row stays closest: each message still runs `update` and then the whole `view`, so it builds 100 rows' values and compares their slots, where Solid writes the 100 labels straight from the signals that changed.

In total time, Effect UI has the lowest figure over the nine in this run, 1.14 times vanilla JS, then Solid at 1.17, Svelte at 1.28 and Vue at 1.31. Those four are closer to each other than totals move between batches here. Foldkit 0.x and React are at 1.50 and 1.72.

Effect UI's bundle, 60.9 kB compressed, is larger than React's (51.4 kB) and smaller than Foldkit's (87.0 kB). Its first paint, 498 ms, is behind React's (386 ms) and well behind vanilla JS, Solid, Vue and Svelte (105 to 142 ms). After the page loads it holds 1.3 MB, about twice Solid's and Svelte's. With 1,000 rows it holds 3.0 MB, less than React (4.4 MB) and Vue (3.9 MB) and close to Svelte (2.9 MB) and Solid (2.7 MB). Against Foldkit 0.x, Effect UI runs less than a third of the JavaScript on eight of the nine benchmarks, and 82% on clearing rows (14.6 ms against 17.9 ms). It uses half the memory with 1,000 rows (3.0 MB against 6.1 MB).

## What the workloads measure

| Benchmark                        | What happens                                                               |
| -------------------------------- | -------------------------------------------------------------------------- |
| create 1,000 rows                | 1,000 rows into an empty table, after 5 warm-up runs                       |
| replace 1,000 rows               | 1,000 new rows over 1,000 existing ones                                    |
| update every 10th row            | the label of every 10th row of 1,000 gets `!!!` appended (16 warm-up runs) |
| select row                       | a click on a row's label highlights it                                     |
| swap rows                        | rows 2 and 999 of 1,000 swap places                                        |
| remove row                       | a click removes one of 1,000 rows                                          |
| create 10,000 rows               | 10,000 rows into an empty table                                            |
| append 1,000 rows                | 1,000 rows after 1,000 existing ones                                       |
| clear 1,000 rows                 | all 1,000 rows removed                                                     |
| ready memory                     | JS heap after the page loads                                               |
| run memory                       | JS heap after creating 1,000 rows                                          |
| create/clear 5 times             | JS heap after creating and clearing 1,000 rows 5 times                     |
| uncompressed and compressed size | the JavaScript the page loads                                              |
| first paint                      | from navigation to the first paint                                         |

Every entry renders the same DOM, and the harness checks that each one is keyed: a row's DOM node follows its data when rows move or are removed. The Effect UI entry renders each row with `Html.template` and lists the rows with `h.list`, so a row whose data and selection haven't changed isn't built again, as Foldkit's `createKeyedLazy` does for its entry. The page around the table is a template too, with the rows in the slot that is the `tbody`'s only child, so a message patches the rows and nothing else on the page.

## Versions

| Entry         | Package                | Version          |
| ------------- | ---------------------- | ---------------- |
| `effect-ui`   | `@effect/ui`, `effect` | `8fa16b1`, 4.1.6 |
| `foldkit`     | `foldkit`, `effect`    | 0.171.0, 4.1.6   |
| `react-hooks` | `react`                | 19.2.0           |
| `vue`         | `vue`                  | 3.5.39           |
| `svelte`      | `svelte`               | 5.42.1           |
| `solid`       | `solid-js`             | 1.9.3            |
| `vanillajs`   |                        |                  |

The React, Vue, Svelte, Solid and vanilla JS entries are the harness's own, installed from its lockfiles. The Foldkit entry is the harness's too, moved from 0.170.0 to 0.171.0 and from Effect 4.1.0 to 4.1.6 so that both Effect frameworks use the same Effect.

## Reproducing

From the repository root, inside `nix develop` or on macOS, with Chromium on `PATH` or `$CHROMIUM` set. On macOS, the Chrome for Testing that Playwright installs works: `$CHROMIUM` is the `Google Chrome for Testing` binary inside its app bundle.

```sh
pnpm install
INTERLEAVE=1 packages/ui/benchmark/js-framework-benchmark/run.sh ../js-framework-benchmark
```

The argument is where the harness is cloned, outside this repository. `run.sh` clones the harness at the pinned revision with only the seven entries, installs it, builds and packs `@effect/ui`, builds every entry, starts the harness's server on port 8080, checks that every entry is keyed and runs the benchmarks. The results above are this command's, copied from `../js-framework-benchmark/webdriver-ts/results` to `results/interleaved`. It took 41 minutes here.

`INTERLEAVE=1` runs the harness's default benchmarks one at a time, each for every framework in turn, and reverses the order from one benchmark to the next, so that a busy stretch of a shared machine falls on every framework's runs of a benchmark within minutes. Without it, `run.sh` runs one framework at a time, and `REVERSE=1` runs the frameworks in reverse order. Arguments after the directory go to the harness, for example `--count 3 --benchmark 01_ 07_` for a quick check. With `INTERLEAVE=1`, the prefixes given with `--benchmark` are the benchmarks it runs in turn. Keep the default count when comparing frameworks: the harness starts a browser for each benchmark, and the first iteration in it is slower than the rest, most of all for the larger bundles, so a small count weighs that iteration more.

For a quicker comparison while working on a change, `quick.mjs` runs the CPU benchmarks in the harness's protocol against the harness's server, set up as above: a fresh page per sample, the harness's warm-up steps and CPU slowdowns, and the script time read from a trace of the measured click. The entries alternate sample by sample, so a change can be compared with the commit before it, or with another framework, in a few minutes:

```sh
node packages/ui/benchmark/js-framework-benchmark/quick.mjs --samples 11 solid effect-ui effect-ui:index-before.html
```

`effect-ui:index-before.html` is a copy of the entry's `index.html` that loads another build of it. Its figures are close to the harness's but not the same, so report the harness's.

To summarize one or more runs, and draw the charts above from them:

```sh
node packages/ui/benchmark/js-framework-benchmark/summarize.mjs \
  --charts packages/ui/benchmark/js-framework-benchmark/charts \
  packages/ui/benchmark/js-framework-benchmark/results/interleaved
```

## Files

| Path                  | What it is                                                                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `effect-ui/`          | the harness entry for Effect UI                                                                                                                  |
| `run.sh`              | sets up the harness and runs it                                                                                                                  |
| `quick.mjs`           | compares entries on the CPU benchmarks in the harness's protocol, in minutes                                                                     |
| `summarize.mjs`       | turns the harness's result files into the tables and charts above                                                                                |
| `charts/`             | the charts, in a light and a dark version each, drawn by `summarize.mjs --charts`                                                                |
| `results/interleaved` | the harness's raw result files from the run above, with every iteration's value, and the load average when each framework started each benchmark |
