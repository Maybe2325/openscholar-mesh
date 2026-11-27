// Deterministic results-table arithmetic, baseline delta, weighted/unweighted split mean,
// boldface extremum, and stochastic zero-variance auditor.

import { AuditData } from "./audit-data.js";

function round2(val) {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

function fmt2(val) {
  return Number(val).toFixed(2);
}

export class TableAuditor {
  /**
   * Format a structured table object as a human-editable Markdown pipe table.
   * Bolded cells are wrapped in **...**, and the baseline row carries [baseline].
   */
  static formatPipeTable(table) {
    if (!table || !Array.isArray(table.columns) || !Array.isArray(table.rows)) {
      return "";
    }
    const headers = ["Method", ...table.columns.map((col) => col.label)];
    const divider = headers.map(() => "---");
    const lines = [
      `| ${headers.join(" | ")} |`,
      `| ${divider.join(" | ")} |`,
    ];

    for (const row of table.rows) {
      const methodCell = row.isBaseline ? `${row.method} [baseline]` : row.method;
      const boldSet = new Set(row.bolded || []);
      const cells = table.columns.map((col) => {
        const rawVal = row.values[col.key];
        const formatted = Number.isFinite(rawVal)
          ? (col.unit === "ms" ? Number(rawVal).toFixed(1) : fmt2(rawVal))
          : "n/a";
        const display = col.direction === "variance" ? `±${formatted}` : formatted;
        return boldSet.has(col.key) ? `**${display}**` : display;
      });
      lines.push(`| ${[methodCell, ...cells].join(" | ")} |`);
    }
    return lines.join("\n");
  }

  /**
   * Parse visitor-edited JSON or pipe-delimited Markdown table text against an existing
   * column specification (or infer numeric columns for custom pipe tables).
   *
   * :param rawText: Pipe table or JSON string.
   * :param templateTable: Active case's table spec to preserve column semantics when headers match.
   * :return: { ok: true, table } or { ok: false, reason }.
   */
  static parseTableInput(rawText, templateTable = null) {
    const trimmed = String(rawText || "").trim();
    if (!trimmed) {
      return { ok: false, reason: "Enter a Markdown pipe table or JSON table specification." };
    }

    if (trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (!Array.isArray(parsed.columns) || !Array.isArray(parsed.rows) || parsed.rows.length === 0) {
          return { ok: false, reason: "JSON table requires non-empty 'columns' and 'rows' arrays." };
        }
        return { ok: true, table: parsed };
      } catch (err) {
        return { ok: false, reason: `Malformed table JSON: ${err.message}` };
      }
    }

    const lines = trimmed
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.startsWith("|") && line.endsWith("|"));

    if (lines.length < 3) {
      return {
        ok: false,
        reason: "Pipe table needs a header row, a separator row (| --- |), and at least one data row.",
      };
    }

    const splitCells = (line) =>
      line
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim());

    const headerCells = splitCells(lines[0]);
    if (headerCells.length < 2) {
      return { ok: false, reason: "Pipe table needs a Method column and at least one numeric metric column." };
    }

    const metricLabels = headerCells.slice(1);
    let columns;
    if (
      templateTable &&
      Array.isArray(templateTable.columns) &&
      templateTable.columns.length === metricLabels.length
    ) {
      columns = templateTable.columns.map((col, idx) => ({
        ...structuredClone(col),
        label: metricLabels[idx] || col.label,
      }));
    } else {
      columns = metricLabels.map((label, idx) => {
        const lower = label.toLowerCase();
        let direction = "higher";
        if (lower.includes("latency") || lower.includes("cost") || lower.includes("error") || lower.includes("perplexity")) {
          direction = "lower";
        } else if (lower.includes("std") || lower.includes("±")) {
          direction = "variance";
        } else if (lower.includes("δ") || lower.includes("delta") || label.includes("Δ")) {
          direction = "delta";
        }
        const key = `col_${idx + 1}`;
        return { key, label, direction, unit: "" };
      });
      const firstMetric = columns.find((c) => c.direction === "higher" || c.direction === "lower");
      for (const col of columns) {
        if (col.direction === "delta" && firstMetric && !col.deltaOf) {
          col.deltaOf = firstMetric.key;
        }
      }
    }

    const dataLines = lines.slice(2);
    const rows = [];
    for (let rIdx = 0; rIdx < dataLines.length; rIdx += 1) {
      const cells = splitCells(dataLines[rIdx]);
      if (cells.length !== headerCells.length) {
        return {
          ok: false,
          reason: `Row ${rIdx + 1} has ${cells.length} cells, expected ${headerCells.length} to match headers.`,
        };
      }
      let rawMethod = cells[0].replace(/^\*\*(.*)\*\*$/, "$1").trim();
      let isBaseline = false;
      if (/\[baseline\]/i.test(rawMethod)) {
        isBaseline = true;
        rawMethod = rawMethod.replace(/\s*\[baseline\]\s*/i, "").trim();
      } else if (rIdx === 0 && /baseline/i.test(rawMethod)) {
        isBaseline = true;
      }

      const values = {};
      const bolded = [];
      for (let cIdx = 0; cIdx < columns.length; cIdx += 1) {
        const col = columns[cIdx];
        let cellText = cells[cIdx + 1];
        const isBold = /^\*\*.*\*\*$/.test(cellText) || /^\\textbf\{.*\}$/.test(cellText);
        cellText = cellText
          .replace(/^\*\*(.*)\*\*$/, "$1")
          .replace(/^\\textbf\{(.*)\}$/, "$1")
          .replace(/±/g, "")
          .replace(/[%$,]/g, "")
          .replace(/^\+/, "")
          .trim();

        const num = Number.parseFloat(cellText);
        if (!Number.isFinite(num)) {
          return {
            ok: false,
            reason: `Non-numeric value "${cells[cIdx + 1]}" in row "${rawMethod}", column "${col.label}".`,
          };
        }
        values[col.key] = num;
        if (isBold) {
          bolded.push(col.key);
        }
      }

      rows.push({
        rowId: `row-${rIdx + 1}`,
        method: rawMethod,
        isBaseline,
        isProposed: /ours/i.test(rawMethod),
        values,
        bolded,
      });
    }

    const baselineRow = rows.find((r) => r.isBaseline) || rows[0];
    return {
      ok: true,
      table: {
        caption: templateTable?.caption || "Custom Manuscript Results Table",
        baselineRowId: baselineRow.rowId,
        stochasticRegime: Boolean(templateTable?.stochasticRegime),
        columns,
        rows,
      },
    };
  }

  /**
   * Run deterministic arithmetic, weighted/unweighted mean, baseline delta, boldface,
   * and stochastic variance checks on a published case without mutating anything.
   */
  static auditCase(caseObj) {
    if (!caseObj || !caseObj.table) {
      return {
        ok: false,
        reason: "Unknown audit case.",
      };
    }
    return TableAuditor.auditTable(caseObj.table, {
      caseId: caseObj.id,
      manuscriptId: caseObj.manuscriptId,
      linkedBenchmarkId: caseObj.linkedBenchmarkId,
      protocol: caseObj.protocol,
    });
  }

  /**
   * Audit a structured table specification deterministically.
   */
  static auditTable(table, meta = {}) {
    const tol = AuditData.AUDIT_RUBRIC.meanTolerancePctPoints;
    const meanDiscrepancies = [];
    const deltaDiscrepancies = [];
    const boldfaceDiscrepancies = [];
    const varianceWarnings = [];
    const findings = [];

    const rows = table.rows || [];
    const columns = table.columns || [];
    const baselineRow =
      rows.find((r) => r.isBaseline) ||
      rows.find((r) => r.rowId === table.baselineRowId) ||
      rows[0] ||
      null;

    // 1. Check unweighted and weighted row means
    for (const col of columns) {
      if (Array.isArray(col.meanOf) && col.meanOf.length > 0) {
        for (const row of rows) {
          const parts = col.meanOf.map((k) => row.values[k]).filter(Number.isFinite);
          if (parts.length === col.meanOf.length && Number.isFinite(row.values[col.key])) {
            const expected = round2(parts.reduce((acc, v) => acc + v, 0) / parts.length);
            const stated = row.values[col.key];
            const diff = round2(stated - expected);
            if (Math.abs(diff) > tol) {
              const item = {
                rowMethod: row.method,
                column: col.label,
                kind: "unweighted_mean",
                subValues: parts,
                statedValue: stated,
                expectedValue: expected,
                difference: diff,
              };
              meanDiscrepancies.push(item);
              findings.push({
                category: "arithmetic",
                severity: "critical",
                summary: `${row.method}: stated ${col.label} is ${fmt2(stated)}, but exact mean of [${parts.join(", ")}] is ${fmt2(expected)} (off by ${diff > 0 ? "+" : ""}${fmt2(diff)}).`,
                evidence: `Column "${col.label}" over sub-columns [${col.meanOf.join(", ")}]: sum=${fmt2(parts.reduce((a, b) => a + b, 0))} / ${parts.length} = ${fmt2(expected)} vs reported ${fmt2(stated)}.`,
              });
            }
          }
        }
      }

      if (Array.isArray(col.weightedMeanOf) && col.weightedMeanOf.length > 0) {
        const totalWeight = col.weightedMeanOf.reduce((acc, item) => acc + item.weight, 0);
        for (const row of rows) {
          const valid = col.weightedMeanOf.every((item) => Number.isFinite(row.values[item.key]));
          if (valid && totalWeight > 0 && Number.isFinite(row.values[col.key])) {
            const weightedSum = col.weightedMeanOf.reduce(
              (acc, item) => acc + item.weight * row.values[item.key],
              0
            );
            const expectedWeighted = round2(weightedSum / totalWeight);
            const unweightedMean = round2(
              col.weightedMeanOf.reduce((acc, item) => acc + row.values[item.key], 0) /
                col.weightedMeanOf.length
            );
            const stated = row.values[col.key];
            const diff = round2(stated - expectedWeighted);
            if (Math.abs(diff) > tol) {
              const confusedUnweighted = Math.abs(stated - unweightedMean) <= tol;
              const detail = confusedUnweighted
                ? `reported unweighted level average (${fmt2(unweightedMean)}) instead of episode-weighted overall (${fmt2(expectedWeighted)})`
                : `stated ${fmt2(stated)} vs episode-weighted overall ${fmt2(expectedWeighted)}`;
              meanDiscrepancies.push({
                rowMethod: row.method,
                column: col.label,
                kind: "weighted_mean",
                statedValue: stated,
                expectedValue: expectedWeighted,
                unweightedMean,
                confusedUnweightedWithWeighted: confusedUnweighted,
                difference: diff,
              });
              findings.push({
                category: "arithmetic",
                severity: "critical",
                summary: `${row.method}: ${col.label} ${detail}.`,
                evidence: `Weights [${col.weightedMeanOf.map((w) => `${w.key}*${w.weight}`).join(" + ")}] / ${totalWeight} = ${fmt2(expectedWeighted)}%, whereas unweighted mean is ${fmt2(unweightedMean)}% and table states ${fmt2(stated)}%.`,
              });
            }
          }
        }
      }
    }

    // 2. Check stated baseline deltas
    if (baselineRow) {
      for (const col of columns) {
        if (col.direction === "delta" && col.deltaOf) {
          const baseVal = baselineRow.values[col.deltaOf];
          if (!Number.isFinite(baseVal)) continue;
          for (const row of rows) {
            const rowVal = row.values[col.deltaOf];
            const statedDelta = row.values[col.key];
            if (!Number.isFinite(rowVal) || !Number.isFinite(statedDelta)) continue;
            const expectedDelta = round2(rowVal - baseVal);
            const diff = round2(statedDelta - expectedDelta);
            if (Math.abs(diff) > AuditData.AUDIT_RUBRIC.deltaTolerancePctPoints) {
              deltaDiscrepancies.push({
                rowMethod: row.method,
                baselineMethod: baselineRow.method,
                column: col.label,
                metricValue: rowVal,
                baselineValue: baseVal,
                statedDelta,
                expectedDelta,
                difference: diff,
              });
              findings.push({
                category: "arithmetic",
                severity: "critical",
                summary: `${row.method}: stated Δ in "${col.label}" is ${statedDelta >= 0 ? "+" : ""}${fmt2(statedDelta)}, but ${fmt2(rowVal)} - ${fmt2(baseVal)} = ${expectedDelta >= 0 ? "+" : ""}${fmt2(expectedDelta)}.`,
                evidence: `Baseline "${baselineRow.method}" = ${fmt2(baseVal)}, "${row.method}" = ${fmt2(rowVal)}; Δ error of ${diff > 0 ? "+" : ""}${fmt2(diff)}.`,
              });
            }
          }
        }
      }
    }

    // 3. Check boldface claims against column direction (higher-is-better max vs lower-is-better min)
    for (const col of columns) {
      if (col.direction !== "higher" && col.direction !== "lower") continue;
      const numericRows = rows.filter((r) => Number.isFinite(r.values[col.key]));
      if (numericRows.length < 2) continue;

      const bestVal =
        col.direction === "higher"
          ? Math.max(...numericRows.map((r) => r.values[col.key]))
          : Math.min(...numericRows.map((r) => r.values[col.key]));
      const bestRow = numericRows.find((r) => Math.abs(r.values[col.key] - bestVal) < 1e-6);

      for (const row of numericRows) {
        const isBolded = Array.isArray(row.bolded) && row.bolded.includes(col.key);
        if (isBolded && Math.abs(row.values[col.key] - bestVal) > 1e-6) {
          boldfaceDiscrepancies.push({
            rowMethod: row.method,
            column: col.label,
            direction: col.direction,
            boldedValue: row.values[col.key],
            bestValue: bestVal,
            bestMethod: bestRow ? bestRow.method : "",
          });
          findings.push({
            category: "boldface",
            severity: "warning",
            summary: `${row.method} bolds non-optimal ${col.label} (${ row.values[col.key] }) when ${col.direction === "higher" ? "maximum" : "minimum"} is ${bestVal} (${bestRow ? bestRow.method : "other row"}).`,
            evidence: `Metric "${col.label}" (${col.direction}-is-better): bolded ${row.values[col.key]} vs best ${bestVal} on "${bestRow ? bestRow.method : "other"}".`,
          });
        }
      }
    }

    // 4. Check zero variance (±0.00) under stochastic decoding
    const isStochastic =
      Boolean(table.stochasticRegime) ||
      (meta.protocol && Number(meta.protocol.temperature) > 0);

    for (const col of columns) {
      if (col.direction !== "variance") continue;
      for (const row of rows) {
        const val = row.values[col.key];
        if (Number.isFinite(val) && Math.abs(val) < 1e-6 && isStochastic) {
          varianceWarnings.push({
            rowMethod: row.method,
            column: col.label,
            reportedStd: val,
            decodingRegime: meta.protocol?.decodingRegime || "stochastic sampling",
          });
          findings.push({
            category: "methodology",
            severity: "warning",
            summary: `${row.method} reports ±${fmt2(val)} zero variance in "${col.label}" despite stochastic decoding (${meta.protocol?.decodingRegime || "temp > 0"}).`,
            evidence: `Zero multi-seed standard deviation (±0.00) under non-zero temperature sampling typically indicates cached outputs, fixed seed reuse, or greedy decoding mismatch.`,
          });
        }
      }
    }

    const issueCount =
      meanDiscrepancies.length +
      deltaDiscrepancies.length +
      boldfaceDiscrepancies.length +
      varianceWarnings.length;

    return {
      ok: true,
      caseId: meta.caseId || "custom",
      manuscriptId: meta.manuscriptId || "CUSTOM-BUFFER",
      linkedBenchmarkId: meta.linkedBenchmarkId || null,
      caption: table.caption || "",
      metricColumns: columns.map((c) => ({ key: c.key, label: c.label, direction: c.direction })),
      rowCount: rows.length,
      issueCount,
      passedAllChecks: rows.length > 0 && issueCount === 0,
      checks: {
        meanDiscrepancies,
        deltaDiscrepancies,
        boldfaceDiscrepancies,
        varianceWarnings,
      },
      findings,
    };
  }
}
