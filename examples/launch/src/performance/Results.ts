export const frameworks = [
  "vanillajs",
  "effect-ui",
  "react-hooks",
  "vue",
  "svelte",
  "solid"
] as const
export type Framework = typeof frameworks[number]

export const columns = frameworks

export const names: Record<Framework, string> = {
  vanillajs: "Vanilla JS",
  "effect-ui": "Effect UI",
  "react-hooks": "React",
  vue: "Vue",
  svelte: "Svelte",
  solid: "Solid"
}

export interface Row {
  readonly benchmark: string
  readonly label: string
  readonly unit: "ms" | "MB" | "kB"
  readonly slowdown?: number
  readonly values: readonly [
    number,
    number,
    number,
    number,
    number,
    number
  ]
}

export const script: ReadonlyArray<Row> = [
  {
    benchmark: "01_run1k",
    label: "Create 1,000 rows",
    unit: "ms",
    values: [2.1, 2.8, 10.2, 7.3, 5.0, 4.1]
  },
  {
    benchmark: "02_replace1k",
    label: "Replace 1,000 rows",
    unit: "ms",
    values: [4.6, 6.2, 18.0, 12.1, 9.2, 8.1]
  },
  {
    benchmark: "03_update10th1k_x16",
    label: "Update every 10th row",
    unit: "ms",
    slowdown: 4,
    values: [1.2, 2.7, 10.0, 5.8, 3.9, 3.0]
  },
  {
    benchmark: "04_select1k",
    label: "Select a row",
    unit: "ms",
    slowdown: 4,
    values: [0.7, 1.1, 6.1, 2.9, 6.4, 2.2]
  },
  {
    benchmark: "05_swap1k",
    label: "Swap two rows",
    unit: "ms",
    slowdown: 4,
    values: [0.1, 1.0, 30.2, 2.4, 3.0, 2.2]
  },
  {
    benchmark: "06_remove-one-1k",
    label: "Remove a row",
    unit: "ms",
    slowdown: 2,
    values: [0.7, 0.5, 2.1, 3.7, 1.3, 0.7]
  },
  {
    benchmark: "07_create10k",
    label: "Create 10,000 rows",
    unit: "ms",
    values: [20.0, 27.3, 210, 54.9, 35.3, 37.2]
  },
  {
    benchmark: "08_create1k-after1k_x2",
    label: "Append 1,000 rows",
    unit: "ms",
    values: [2.1, 2.8, 10.2, 6.7, 4.4, 4.0]
  },
  {
    benchmark: "09_clear1k_x8",
    label: "Clear 1,000 rows",
    unit: "ms",
    slowdown: 4,
    values: [11.0, 14.6, 24.2, 18.3, 17.1, 14.1]
  }
]

export const load: ReadonlyArray<Row> = [
  {
    benchmark: "42_size-compressed",
    label: "Compressed size",
    unit: "kB",
    values: [2.5, 60.9, 51.4, 23.3, 9.7, 4.5]
  },
  {
    benchmark: "43_first-paint",
    label: "First paint",
    unit: "ms",
    values: [105, 498, 386, 134, 142, 109]
  },
  {
    benchmark: "21_ready-memory",
    label: "Memory after load",
    unit: "MB",
    values: [0.5, 1.3, 1.1, 0.9, 0.6, 0.6]
  },
  {
    benchmark: "22_run-memory",
    label: "Memory with 1,000 rows",
    unit: "MB",
    values: [1.8, 3.0, 4.4, 3.9, 2.9, 2.7]
  }
]

export const value = (row: Row, framework: Framework): number =>
  row.values[frameworks.indexOf(framework)]!

export interface Summary {
  readonly framework: Framework
  readonly multiple: number
}

export const summary: ReadonlyArray<Summary> = frameworks.map((
  framework
) => ({
  framework,
  multiple: Math.exp(
    script.reduce(
      (sum, row) =>
        sum +
        Math.log(value(row, framework) / value(row, "vanillajs")),
      0
    ) / script.length
  )
})).sort((a, b) => a.multiple - b.multiple)

export const format = (x: number): string =>
  x >= 100 ? x.toFixed(0) : x.toFixed(1)

const repo = "https://github.com/Effect-TS/ui"
const dir = "main/packages/ui/benchmark/js-framework-benchmark"

export const links = {
  methodology: `${repo}/blob/${dir}/README.md`,
  data: `${repo}/tree/${dir}/results`
}
