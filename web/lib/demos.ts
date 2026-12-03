import type { Language } from "./trace";

export interface Demo {
  id: string;
  title: string;
  language: Language;
  source: string;
  input: string;
}

/** Week 1's two demos: two-sum on a sorted array, and binary search — both array + pointers. */
export const DEMOS: Demo[] = [
  {
    id: "two-sum-sorted",
    title: "Two sum (sorted array)",
    language: "python",
    input: "",
    source: `def two_sum_sorted(a, target):
    l, r = 0, len(a) - 1
    while l < r:
        s = a[l] + a[r]
        if s == target:
            return [l, r]
        elif s < target:
            l += 1
        else:
            r -= 1
    return [-1, -1]

nums = [1, 2, 4, 6, 10]
target = 8
result = two_sum_sorted(nums, target)
print(result)
`,
  },
  {
    id: "binary-search",
    title: "Binary search",
    language: "python",
    input: "",
    source: `def binary_search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        elif a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

arr = [1, 3, 5, 7, 9, 11, 13]
print(binary_search(arr, 11))
`,
  },
];

export const DEFAULT_DEMO = DEMOS[0];
