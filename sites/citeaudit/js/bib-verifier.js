// Deterministic BibTeX parser & scholarly citation verifier, with optional browser
// CrossRef / OpenAlex live verification and explicit source attribution.

import { AuditData } from "./audit-data.js";

const DOI_SYNTAX = /^10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+$/;

function normalizeDoi(raw) {
  if (!raw) return "";
  return String(raw)
    .trim()
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "")
    .replace(/^doi:\s*/i, "")
    .trim()
    .toLowerCase();
}

function extractSurnames(authorStr) {
  if (!authorStr) return [];
  return String(authorStr)
    .split(/\s+and\s+/i)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      if (part.includes(",")) {
        return part.split(",")[0].trim().toLowerCase().replace(/[^a-z-]/g, "");
      }
      const tokens = part.split(/\s+/);
      return tokens[tokens.length - 1].trim().toLowerCase().replace(/[^a-z-]/g, "");
    })
    .filter(Boolean);
}

function normalizeTitle(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[{}]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export class BibVerifier {
  /**
   * Parse BibTeX text into normalized citation records.
   *
   * :param rawBibtex: Raw BibTeX string.
   * :return: Array of parsed entry objects.
   */
  static parseBibtex(rawBibtex) {
    const text = String(rawBibtex || "");
    const entries = [];
    const headerRegex = /@([A-Za-z]+)\s*\{\s*([^,\s]+)\s*,/g;
    let match;

    while ((match = headerRegex.exec(text)) !== null) {
      const entryType = match[1].toLowerCase();
      const id = match[2].trim();
      let cursor = headerRegex.lastIndex;
      let depth = 1;
      while (cursor < text.length && depth > 0) {
        const ch = text[cursor];
        if (ch === "{") depth += 1;
        else if (ch === "}") depth -= 1;
        cursor += 1;
      }
      const body = text.slice(headerRegex.lastIndex, Math.max(headerRegex.lastIndex, cursor - 1));
      const fields = BibVerifier.parseFields(body);
      const yearNum = fields.year ? Number.parseInt(fields.year, 10) : null;
      entries.push({
        id,
        entryType,
        title: fields.title || "",
        author: fields.author || "",
        year: Number.isFinite(yearNum) ? yearNum : null,
        yearRaw: fields.year || "",
        venue: fields.booktitle || fields.journal || fields.venue || "",
        doi: (fields.doi || "").trim(),
        normalizedDoi: normalizeDoi(fields.doi || ""),
      });
    }
    return entries;
  }

  /**
   * Parse key = {value} or key = "value" pairs inside a BibTeX body.
   */
  static parseFields(body) {
    const fields = {};
    let idx = 0;
    const len = body.length;

    while (idx < len) {
      while (idx < len && /[\s,]/.test(body[idx])) idx += 1;
      if (idx >= len) break;

      const keyStart = idx;
      while (idx < len && /[A-Za-z0-9_-]/.test(body[idx])) idx += 1;
      const key = body.slice(keyStart, idx).toLowerCase();
      if (!key) {
        idx += 1;
        continue;
      }

      while (idx < len && /\s/.test(body[idx])) idx += 1;
      if (body[idx] !== "=") {
        while (idx < len && body[idx] !== ",") idx += 1;
        continue;
      }
      idx += 1;
      while (idx < len && /\s/.test(body[idx])) idx += 1;

      let value = "";
      if (body[idx] === "{") {
        let depth = 1;
        idx += 1;
        const valStart = idx;
        while (idx < len && depth > 0) {
          if (body[idx] === "{") depth += 1;
          else if (body[idx] === "}") depth -= 1;
          idx += 1;
        }
        value = body.slice(valStart, Math.max(valStart, idx - 1));
      } else if (body[idx] === '"') {
        idx += 1;
        const valStart = idx;
        while (idx < len && body[idx] !== '"') idx += 1;
        value = body.slice(valStart, idx);
        idx += 1;
      } else {
        const valStart = idx;
        while (idx < len && body[idx] !== "," && body[idx] !== "\n") idx += 1;
        value = body.slice(valStart, idx);
      }

      fields[key] = value.replace(/\s+/g, " ").trim();
    }
    return fields;
  }

  /**
   * Run deterministic offline bibliography verification against syntax rules and the
   * curated verified DOI catalog. Never fabricates results.
   *
   * :param rawBibtex: BibTeX input string.
   * :param meta: Optional { caseId, manuscriptId }.
   * :return: Structured audit report.
   */
  static verifyDeterministic(rawBibtex, meta = {}) {
    const parsed = BibVerifier.parseBibtex(rawBibtex);
    const seenIds = new Set();
    const entryReports = [];
    const findings = [];

    if (parsed.length === 0) {
      findings.push({
        category: "citation",
        severity: "warning",
        entryId: null,
        summary: "No valid BibTeX entries could be parsed from the bibliography buffer.",
        evidence: "Expected @article{...} or @inproceedings{...} blocks with key = {value} fields.",
      });
    }

    for (const entry of parsed) {
      const issues = [];
      let status = "verified";
      let severity = "info";

      if (seenIds.has(entry.id)) {
        issues.push(`Duplicate BibTeX citation key "${entry.id}".`);
        status = "incomplete_or_malformed";
        severity = "warning";
      }
      seenIds.add(entry.id);

      const missing = [];
      if (!entry.title) missing.push("title");
      if (!entry.author) missing.push("author");
      if (!entry.year) missing.push("year");
      if (!entry.venue) missing.push("venue/booktitle/journal");
      if (!entry.doi) missing.push("doi");

      if (missing.length > 0) {
        issues.push(`Missing required BibTeX field(s): ${missing.join(", ")}.`);
        status = "incomplete_or_malformed";
        severity = missing.includes("doi") || missing.includes("title") ? "critical" : "warning";
      }

      const cleanDoi = entry.normalizedDoi;
      if (entry.doi && !DOI_SYNTAX.test(cleanDoi)) {
        issues.push(`Malformed DOI syntax "${entry.doi}" (expected 10.xxxx/...).`);
        status = "fabricated_or_invalid_doi";
        severity = "critical";
      } else if (cleanDoi && AuditData.KNOWN_NONEXISTENT_DOIS.has(cleanDoi)) {
        issues.push(`DOI "${entry.doi}" does not resolve in scholarly registries (placeholder/fabricated identifier for "${entry.title}").`);
        status = "fabricated_or_invalid_doi";
        severity = "critical";
      } else if (cleanDoi && Object.hasOwn(AuditData.VERIFIED_DOI_INDEX, cleanDoi)) {
        const canonical = AuditData.VERIFIED_DOI_INDEX[cleanDoi];
        const mismatches = [];

        if (entry.year && entry.year !== canonical.year) {
          mismatches.push(`year reported as ${entry.year} vs canonical ${canonical.year}`);
        }

        const citedSurnames = extractSurnames(entry.author);
        const unexpectedAuthors = citedSurnames.filter((surname) => !canonical.leadAuthors.includes(surname));
        if (citedSurnames.length === 0 || citedSurnames[0] !== canonical.leadAuthors[0] || unexpectedAuthors.length > 0) {
          mismatches.push(
            `authors [${citedSurnames.join(", ")}] mismatch canonical author list [${canonical.leadAuthors.join(", ")}]`
          );
        }

        if (entry.venue) {
          const venueNorm = entry.venue.toLowerCase().trim();
          const matchesVenue = canonical.venueAliases.some((alias) => venueNorm.includes(alias));
          if (!matchesVenue) {
            mismatches.push(`venue "${entry.venue}" mismatches canonical venue "${canonical.venue}"`);
          }
        }

        if (entry.title && normalizeTitle(entry.title) !== normalizeTitle(canonical.title)) {
          mismatches.push(`title "${entry.title}" differs from canonical "${canonical.title}"`);
        }

        if (mismatches.length > 0) {
          status = "metadata_mismatch";
          severity = "warning";
          issues.push(`DOI ${canonical.doi} metadata drift: ${mismatches.join("; ")}.`);
        }
      } else if (cleanDoi) {
        status = "unindexed_local";
        severity = "info";
        issues.push(`DOI ${entry.doi} has valid syntax but is not in the offline curated index; use Live CrossRef & OpenAlex check in the browser to verify.`);
      }

      for (const issue of issues) {
        if (status !== "unindexed_local") {
          findings.push({
            category: "citation",
            severity,
            entryId: entry.id,
            summary: `[${entry.id}] ${issue}`,
            evidence: `Entry "${entry.id}" (${entry.title || "untitled"}, ${entry.yearRaw || "n/a"}, DOI: ${entry.doi || "missing"})`,
          });
        }
      }

      entryReports.push({
        id: entry.id,
        title: entry.title,
        author: entry.author,
        year: entry.year,
        venue: entry.venue,
        doi: entry.doi || null,
        status,
        severity,
        source: "curated-index",
        issues,
      });
    }

    const verifiedCount = entryReports.filter((item) => item.status === "verified").length;
    const issueCount = findings.length;

    return {
      ok: true,
      source: "curated-index",
      caseId: meta.caseId || "custom",
      manuscriptId: meta.manuscriptId || "CUSTOM-BUFFER",
      totalEntries: entryReports.length,
      verifiedCount,
      issueCount,
      passedAllChecks: entryReports.length > 0 && issueCount === 0,
      entries: entryReports,
      findings,
    };
  }

  /**
   * Optional browser-initiated live query against public CrossRef & OpenAlex REST APIs
   * (zero API key required), with graceful timeout fallback to deterministic curated-index.
   */
  static async verifyLiveBrowser(rawBibtex, meta = {}) {
    const baseReport = BibVerifier.verifyDeterministic(rawBibtex, meta);
    if (typeof fetch !== "function") {
      return baseReport;
    }

    const updatedEntries = [];
    const liveFindings = [];

    for (const entry of baseReport.entries) {
      const cleanDoi = normalizeDoi(entry.doi || "");
      if (!cleanDoi || !DOI_SYNTAX.test(cleanDoi)) {
        updatedEntries.push(entry);
        for (const issue of entry.issues) {
          liveFindings.push({
            category: "citation",
            severity: entry.severity,
            entryId: entry.id,
            summary: `[${entry.id}] ${issue}`,
            evidence: `DOI: ${entry.doi || "missing"} (source: curated-index)`,
          });
        }
        continue;
      }

      let liveRecord = await BibVerifier.fetchCrossRef(cleanDoi);
      let liveSource = "live-crossref";
      if (!liveRecord) {
        liveRecord = await BibVerifier.fetchOpenAlex(cleanDoi);
        liveSource = "live-openalex";
      }

      if (!liveRecord) {
        // Fallback cleanly to deterministic report if network is offline or rate-limited
        updatedEntries.push(entry);
        for (const issue of entry.issues) {
          if (entry.status !== "unindexed_local") {
            liveFindings.push({
              category: "citation",
              severity: entry.severity,
              entryId: entry.id,
              summary: `[${entry.id}] ${issue}`,
              evidence: `DOI: ${entry.doi} (fallback source: curated-index)`,
            });
          }
        }
        continue;
      }

      if (liveRecord.notFound) {
        const msg = `DOI "${entry.doi}" returned HTTP 404 Not Found from ${liveSource}.`;
        updatedEntries.push({
          ...entry,
          status: "fabricated_or_invalid_doi",
          severity: "critical",
          source: liveSource,
          issues: [msg],
        });
        liveFindings.push({
          category: "citation",
          severity: "critical",
          entryId: entry.id,
          summary: `[${entry.id}] ${msg}`,
          evidence: `Live registry lookup (${liveSource}) confirmed DOI ${entry.doi} is unregistered.`,
        });
        continue;
      }

      const mismatches = [];
      if (entry.year && liveRecord.year && Math.abs(entry.year - liveRecord.year) > 1) {
        mismatches.push(`year ${entry.year} vs registry year ${liveRecord.year}`);
      }
      const citedSurnames = extractSurnames(entry.author);
      if (liveRecord.authors.length > 0 && citedSurnames.length > 0) {
        const overlap = citedSurnames.filter((s) => liveRecord.authors.includes(s));
        if (overlap.length < citedSurnames.length) {
          mismatches.push(`cited authors [${citedSurnames.join(", ")}] mismatch registry authors [${liveRecord.authors.join(", ")}]`);
        }
      }

      if (mismatches.length > 0) {
        const msg = `Live ${liveSource} metadata mismatch: ${mismatches.join("; ")}.`;
        updatedEntries.push({
          ...entry,
          status: "metadata_mismatch",
          severity: "warning",
          source: liveSource,
          issues: [msg],
        });
        liveFindings.push({
          category: "citation",
          severity: "warning",
          entryId: entry.id,
          summary: `[${entry.id}] ${msg}`,
          evidence: `DOI ${entry.doi} verified via ${liveSource} ("${liveRecord.title}", ${liveRecord.year}).`,
        });
      } else {
        updatedEntries.push({
          ...entry,
          status: "verified",
          severity: "info",
          source: liveSource,
          issues: [],
        });
      }
    }

    const usedLive = updatedEntries.some((e) => e.source.startsWith("live-"));
    return {
      ok: true,
      source: usedLive ? "live-crossref" : "curated-index",
      caseId: meta.caseId || "custom",
      manuscriptId: meta.manuscriptId || "CUSTOM-BUFFER",
      totalEntries: updatedEntries.length,
      verifiedCount: updatedEntries.filter((e) => e.status === "verified").length,
      issueCount: liveFindings.length,
      passedAllChecks: updatedEntries.length > 0 && liveFindings.length === 0,
      entries: updatedEntries,
      findings: liveFindings,
    };
  }

  static async fetchCrossRef(cleanDoi) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch(`https://api.crossref.org/works/${encodeURIComponent(cleanDoi)}`, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (res.status === 404) return { notFound: true };
      if (!res.ok) return null;
      const data = await res.json();
      const msg = data && data.message ? data.message : null;
      if (!msg) return null;
      const dateParts = msg.issued?.["date-parts"]?.[0] || msg.published?.["date-parts"]?.[0] || [];
      const authors = (msg.author || [])
        .map((a) => String(a.family || "").toLowerCase().replace(/[^a-z-]/g, ""))
        .filter(Boolean);
      return {
        notFound: false,
        title: Array.isArray(msg.title) ? msg.title[0] : String(msg.title || ""),
        year: dateParts[0] || null,
        authors,
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  static async fetchOpenAlex(cleanDoi) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch(`https://api.openalex.org/works/https://doi.org/${encodeURIComponent(cleanDoi)}`, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      if (res.status === 404) return { notFound: true };
      if (!res.ok) return null;
      const data = await res.json();
      const authors = (data.authorships || [])
        .map((a) => {
          const parts = String(a.author?.display_name || "").trim().split(/\s+/);
          return parts[parts.length - 1].toLowerCase().replace(/[^a-z-]/g, "");
        })
        .filter(Boolean);
      return {
        notFound: false,
        title: String(data.title || ""),
        year: data.publication_year || null,
        authors,
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
}
