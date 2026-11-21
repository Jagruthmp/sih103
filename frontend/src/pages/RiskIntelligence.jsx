import { useState, useEffect, useRef } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Info } from "lucide-react";
import { pretty, monthLabel } from "../utils/format.js";
import { cn } from "../utils/cn.js";
import { useRequest } from "../hooks/useRequest.js";
import { ErrorBox } from "../components/common/ErrorBox.jsx";
import { Loading } from "../components/common/Loading.jsx";
import { MonthSelect } from "../components/common/MonthSelect.jsx";
import { MONTHS } from "../constants.js";
import { Filters } from "../components/filters/Filters.jsx";
import { FilterChips } from "../components/filters/FilterChips.jsx";

export function RiskIntelligence({ db, client, mode, month, setMonth, filters, setFilters, onInspect }) {
  if (mode !== "live") {
    return (
      <>
        <div className="page-heading">
          <div>
            <div className="eyebrow">EVIDENCE-BASED SCREENING</div>
            <h1>Risk intelligence<span className="heading-dot">.</span></h1>
            <p>Reported changes that may deserve closer review, with their original sources.</p>
          </div>
        </div>
        <div className="notice amber">
          <Info size={20} />
          <p>This view requires the validated live API. Reference examples are deliberately not treated as a complete risk assessment. Use <strong>Connect API</strong> above to enable it.</p>
        </div>
      </>
    );
  }
  return (
    <LiveRiskIntelligence
      db={db} client={client} month={month} setMonth={setMonth}
      filters={filters} setFilters={setFilters} onInspect={onInspect}
    />
  );
}
const RISK_TYPES = [
  ["", "All reported signals"],
  ["reported_progress_decrease", "Progress decreased"],
  ["spending_without_reported_progress", "Spending with unchanged progress"],
  ["reported_target_postponed", "Revised target moved later"],
];
function LiveRiskIntelligence({ db, client, month, setMonth, filters, setFilters, onInspect }) {
  const [kind, setKind] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [nameSearch, setNameSearch] = useState("");
  const [codeSearch, setCodeSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [mobileDetail, setMobileDetail] = useState(null);
  const detailHeading = useRef(null);
  const opener = useRef(null);
  const pageSize = 20;
  const previousMonth = MONTHS[MONTHS.indexOf(month) - 1];
  useEffect(() => {
    const timer = setTimeout(() => { setNameSearch(nameInput.trim()); setCodeSearch(codeInput.trim()); }, 250);
    return () => clearTimeout(timer);
  }, [nameInput, codeInput]);
  useEffect(() => setPage(1), [kind, month, filters, nameSearch, codeSearch]);
  const { result, loading, error } = useRequest(client, "/risk-signals", {
    report_month: month, ...filters, page, page_size: pageSize,
    ...(nameSearch ? { q: nameSearch } : {}),
    ...(codeSearch ? { project_code: [codeSearch] } : {}),
    ...(kind ? { signal_type: kind } : {}),
  });
  const data = result?.data;
  const signals = data?.signals ?? [];
  const selected = signals.find((signal) => signal.id === selectedId) ?? signals[0];
  const detailOpen = Boolean(selected && mobileDetail === selected.id);
  useEffect(() => {
    if (detailOpen && window.matchMedia("(max-width: 700px)").matches) {
      detailHeading.current?.focus();
    }
  }, [detailOpen, mobileDetail]);
  const closeDetail = () => {
    setMobileDetail(null);
    requestAnimationFrame(() => opener.current?.focus());
  };
  const pagination = result?.meta?.pagination;
  return (
    <div className="report-review">
      <header className="review-heading">
        <div>
          <h1>What changed in {fullMonth(month)}?</h1>
          <p>{monthLabel(month)} {previousMonth ? `compared with ${monthLabel(previousMonth)}` : "· earliest report"}</p>
        </div>
        <div className="review-months">
          <MonthSelect value={month} onChange={setMonth} />
          {previousMonth && <span>Compared with {monthLabel(previousMonth)}</span>}
        </div>
      </header>
      <div className="signals-controls">
        <label>
          <span>Find a project</span>
          <input aria-label="Search risk signals by project name"
            placeholder="Search by project name…" value={nameInput}
            onChange={(e) => setNameInput(e.target.value)} />
        </label>
        <label>
          <span>Project code (exact)</span>
          <input aria-label="Filter risk signals by project code"
            placeholder="e.g. 400298" value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)} />
        </label>
        <label>
          <span>Reported signal type</span>
          <select aria-label="Reported signal type" value={kind} onChange={(e) => setKind(e.target.value)}>
            {RISK_TYPES.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
        </label>
        <Filters db={db} client={client} month={month} filters={filters}
          onChange={setFilters} mode="live" />
      </div>
      <FilterChips filters={filters} onChange={setFilters} />
      {error ? <ErrorBox error={error} /> : loading ? <Loading /> : (
        <>
          {!data.comparison_month || !signals.length ? (
            <div className="empty-state">
              <h2>{data.comparison_month ? "No matching changes" : "No earlier adjacent report"}</h2>
              <p>{data.comparison_month ? "Try a different search or filter." : "Select a later report to see changes."}</p>
            </div>
          ) : (
            <div className={cn("review-workspace", detailOpen && "review-detail-open")}>
              <section className="review-list" aria-label="Projects with changes">
                <h2>Projects with changes</h2>
                <p>{pagination.total_items} matching observations</p>
                <ul>
                  {signals.map((signal) => (
                    <li key={signal.id}>
                      <button type="button" aria-pressed={signal.id === selected.id}
                        onClick={(event) => {
                          opener.current = event.currentTarget;
                          setSelectedId(signal.id);
                          setMobileDetail(signal.id);
                        }}>
                        <span><strong>{signal.project_name}</strong><small>{signal.title}</small></span>
                        <ChevronRight size={18} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="signal-card review-detail" aria-labelledby="review-project">
                <button className="button review-back" onClick={closeDetail}>‹ All changes</button>
                <h2 id="review-project" tabIndex={-1} ref={detailHeading}>{selected.project_name}</h2>
                <h3>{selected.title}</h3>
                <p>{selected.explanation}</p>
                {selected.evidence.map((evidence) => (
                  <div className="review-field" key={evidence.field}>
                    <h4>{pretty(evidence.field)}</h4>
                    <div className="review-comparison">
                      <ReportValue side="before" signal={selected} value={evidence.before_raw} onInspect={onInspect} />
                      <ArrowRight className="review-arrow" aria-label="changed to" />
                      <ReportValue side="after" signal={selected} value={evidence.after_raw} onInspect={onInspect} />
                    </div>
                    <p className="review-note">
                      {pretty(evidence.status)}
                      {evidence.delta != null && ` · Reported difference: ${evidence.delta}`}
                    </p>
                  </div>
                ))}
                {selected.pair_wide_review_required && (
                  <p className="review-warning"><strong>Review required.</strong> {selected.review_reasons.join(", ") || "Conservative screening gate"}.</p>
                )}
                <ReviewHistory key={selected.project_code} client={client} signal={selected} onInspect={onInspect} />
                <button className="button" onClick={() => onInspect(selected.project_code, selected.after_month, "history")}>
                  Inspect project history <ArrowRight size={15} />
                </button>
                <p className="review-note">Reported observations only. A missing entry does not establish completion.</p>
              </section>
            </div>
          )}
          <div className="signals-pagination">
            <span>Page {pagination.page} of {Math.max(pagination.total_pages, 1)}</span>
            <button className="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft size={16} /> Previous
            </button>
            <button className="button" disabled={page >= pagination.total_pages} onClick={() => setPage(page + 1)}>
              Next <ChevronRight size={16} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function fullMonth(month) {
  return new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" })
    .format(new Date(`${month}-01T00:00:00Z`));
}

function ReportValue({ side, signal, value, onInspect }) {
  const month = signal[`${side}_month`];
  const pages = signal.source_pdf_pages[side];
  return (
    <div className={`review-value review-${side}`}>
      <strong>{fullMonth(month)} report</strong>
      <div className="review-number">{value ?? "Unknown"}</div>
      <button className="review-source" onClick={() => onInspect(signal.project_code, month, "provenance")}>
        View {fullMonth(month)} source{pages.length > 0 ? ` · PDF ${pages.join(", ")}` : ""}
      </button>
      <small>{signal.source_files[side]}</small>
    </div>
  );
}

function ReviewHistory({ client, signal, onInspect }) {
  const { result, loading, error } = useRequest(client,
    `/projects/${encodeURIComponent(signal.project_code)}/history`,
    { from_month: MONTHS[0], to_month: MONTHS.at(-1), page: 1, page_size: 25 });
  return (
    <section className="review-history" aria-label="Monthly history">
      <h3>Monthly history</h3>
      {loading ? <Loading /> : error ? <ErrorBox error={error} /> : (
        <ul>{MONTHS.map((month) => {
          const reported = result.data.some((row) => row.report_month === month);
          const gap = result.meta.not_observed_months?.includes(month);
          const current = month === signal.after_month;
          return (
            <li key={month} className={cn(current && "review-current")}>
              {reported ? (
                <button onClick={() => onInspect(signal.project_code, month, "overview")}>
                  {monthLabel(month, true)} · {current ? "Selected" : "Reported"}
                </button>
              ) : <span>{monthLabel(month, true)} · {gap ? "No entry" : "Unavailable"}</span>}
            </li>
          );
        })}</ul>
      )}
    </section>
  );
}
