// Deterministic multi-seed GPU compute, VRAM fit/OOM check, and cloud USD cost estimator.
// Pure business logic with zero DOM access, shared across page UI, site-actions.js, and bridge.

import { BenchmarkCatalog } from "./benchmark-catalog.js";

/**
 * Computes deterministic GPU-hours, VRAM compatibility, wall-clock duration, and cloud
 * compute cost estimates for canonical benchmark reproductions.
 */
export class ComputeEstimator {
  static MIN_SEEDS = 1;
  static MAX_SEEDS = 20;

  /**
   * Supported GPU hardware tiers with VRAM limits, throughput relative to A100 80GB,
   * and cloud hourly rates in integer cents.
   */
  static GPU_TIERS = Object.freeze([
    Object.freeze({
      id: "a100_80gb",
      label: "NVIDIA A100 SXM (80 GB)",
      shortLabel: "A100 80 GB",
      vramGb: 80,
      hourlyRateCents: 240,
      hourlyRateText: "$2.40/hr",
      speedupVsA100: 1.0,
    }),
    Object.freeze({
      id: "h100_80gb",
      label: "NVIDIA H100 SXM (80 GB)",
      shortLabel: "H100 80 GB",
      vramGb: 80,
      hourlyRateCents: 380,
      hourlyRateText: "$3.80/hr",
      speedupVsA100: 2.0,
    }),
    Object.freeze({
      id: "rtx4090_24gb",
      label: "NVIDIA RTX 4090 (24 GB)",
      shortLabel: "RTX 4090 24 GB",
      vramGb: 24,
      hourlyRateCents: 75,
      hourlyRateText: "$0.75/hr",
      speedupVsA100: 0.8,
    }),
  ]);

  /**
   * List all valid GPU tier IDs.
   *
   * :return: Array of tier IDs.
   */
  static tierIds() {
    return ComputeEstimator.GPU_TIERS.map((tier) => tier.id);
  }

  /**
   * Return plain JSON copies of all GPU tiers.
   *
   * :return: Array of GPU tier objects.
   */
  static listTiers() {
    return ComputeEstimator.GPU_TIERS.map((tier) => ({ ...tier }));
  }

  /**
   * Look up a GPU tier by ID.
   *
   * :param gpuTier: GPU tier identifier.
   * :return: Plain tier object or null.
   */
  static tierById(gpuTier) {
    const found = ComputeEstimator.GPU_TIERS.find((item) => item.id === gpuTier);
    return found ? { ...found } : null;
  }

  /**
   * Format integer cents cleanly as a USD string (e.g. 4560 -> "$45.60").
   *
   * :param cents: Non-negative integer cents.
   * :return: Formatted USD amount.
   */
  static formatUsdFromCents(cents) {
    const whole = Math.floor(cents / 100);
    const remainder = String(Math.abs(cents % 100)).padStart(2, "0");
    return `$${whole}.${remainder}`;
  }

  /**
   * Round a floating-point hour count to 2 decimal places.
   *
   * :param value: Numeric value.
   * :return: Rounded number.
   */
  static roundHours(value) {
    return Math.round(value * 100) / 100;
  }

  /**
   * Estimate multi-seed reproduction compute and cost, refusing OOM configurations where
   * the selected GPU tier has less VRAM than the benchmark's minimum VRAM requirement.
   *
   * :param args: Object with benchmarkId, seeds (1..20), and gpuTier.
   * :return: Plain JSON quote with ok: true, or refusal with ok: false (and oom: true on VRAM insufficiency).
   */
  static estimate(args = {}) {
    const benchmark = BenchmarkCatalog.byId(args.benchmarkId);
    if (!benchmark) {
      return {
        ok: false,
        oom: false,
        field: "benchmarkId",
        reason: `Unknown benchmark ID "${args.benchmarkId ?? ""}". Choose one of: ${BenchmarkCatalog.ids().join(", ")}.`,
      };
    }

    const tier = ComputeEstimator.tierById(args.gpuTier);
    if (!tier) {
      return {
        ok: false,
        oom: false,
        field: "gpuTier",
        reason: `Unknown GPU tier "${args.gpuTier ?? ""}". Choose one of: ${ComputeEstimator.tierIds().join(", ")}.`,
      };
    }

    const seeds = Number(args.seeds);
    if (
      !Number.isInteger(seeds) ||
      seeds < ComputeEstimator.MIN_SEEDS ||
      seeds > ComputeEstimator.MAX_SEEDS
    ) {
      return {
        ok: false,
        oom: false,
        field: "seeds",
        reason: `Seed count must be a whole number from ${ComputeEstimator.MIN_SEEDS} to ${ComputeEstimator.MAX_SEEDS}.`,
      };
    }

    if (tier.vramGb < benchmark.minVramGb) {
      return {
        ok: false,
        oom: true,
        fitsVram: false,
        field: "gpuTier",
        benchmarkId: benchmark.id,
        benchmarkTitle: benchmark.title,
        gpuTier: tier.id,
        gpuLabel: tier.label,
        tierVramGb: tier.vramGb,
        minVramGb: benchmark.minVramGb,
        seeds,
        reason: `Out of VRAM: ${tier.label} provides ${tier.vramGb} GB VRAM, but ${benchmark.id} requires at least ${benchmark.minVramGb} GB VRAM. Select an 80 GB tier (a100_80gb or h100_80gb).`,
      };
    }

    const a100EquivalentHours = benchmark.a100GpuHoursPerSeed * seeds;
    const rawTierHours = a100EquivalentHours / tier.speedupVsA100;
    const totalGpuHours = ComputeEstimator.roundHours(rawTierHours);
    const wallClockHours = totalGpuHours;
    const estimatedCents = Math.round(rawTierHours * tier.hourlyRateCents);
    const estimatedCost = ComputeEstimator.formatUsdFromCents(estimatedCents);

    return {
      ok: true,
      oom: false,
      fitsVram: true,
      benchmarkId: benchmark.id,
      benchmarkTitle: benchmark.title,
      domain: benchmark.domain,
      seeds,
      gpuTier: tier.id,
      gpuLabel: tier.label,
      tierVramGb: tier.vramGb,
      minVramGb: benchmark.minVramGb,
      a100HoursPerSeed: benchmark.a100GpuHoursPerSeed,
      a100EquivalentHours: ComputeEstimator.roundHours(a100EquivalentHours),
      totalGpuHours,
      wallClockHours,
      hourlyRate: tier.hourlyRateText,
      hourlyRateCents: tier.hourlyRateCents,
      estimatedCents,
      estimatedCost,
    };
  }
}
