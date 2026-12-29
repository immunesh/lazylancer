import React, { useCallback, useEffect, useState } from "react";
import API, { getErrorMessage } from "../utils/axios";

const STATUSES = ["draft", "sent", "interview", "won", "lost"];

const EMPTY_FORM = {
  title: "",
  platform: "",
  url: "",
  amount: "",
  clientName: "",
  jobDescription: "",
  proposal: "",
  matchScore: null,
};

const CARD =
  "bg-white dark:bg-[#0a0a0a] rounded-[2rem] border border-gray-200 dark:border-[#262626] p-6 md:p-10 shadow-sm dark:shadow-none";
const INPUT =
  "w-full p-3.5 rounded-xl border border-gray-200 dark:border-[#262626] bg-gray-50 dark:bg-[#121212] focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600";
const PRIMARY =
  "px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition disabled:opacity-50 disabled:pointer-events-none";
const SECONDARY =
  "px-6 py-3 rounded-xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-sm font-bold hover:bg-gray-200 dark:hover:bg-white/10 transition disabled:opacity-50 disabled:pointer-events-none";

const Stat = ({ label, value }) => (
  <div className="rounded-2xl bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#262626] p-5">
    <p className="text-gray-500 text-xs font-semibold uppercase tracking-wide">{label}</p>
    <p className="text-3xl font-bold mt-1">{value}</p>
  </div>
);

const SkillMatch = ({ match }) => (
  <div className="text-sm space-y-1" role="status">
    <p className="font-semibold">
      {match.matchScore === null
        ? "No known skills were named in this description."
        : `Skill match: ${match.matchScore}%`}
    </p>
    {match.matchedSkills.length > 0 && (
      <p className="text-green-600 dark:text-green-400">You have: {match.matchedSkills.join(", ")}</p>
    )}
    {match.missingSkills.length > 0 && (
      <p className="text-amber-600 dark:text-amber-400">
        Not in your portfolio: {match.missingSkills.join(", ")}
      </p>
    )}
  </div>
);

const Bids = () => {
  const [bids, setBids] = useState([]);
  const [stats, setStats] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [match, setMatch] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await API.get("/bids");
      setBids(data.bids);
      setStats(data.stats);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Runs one request at a time and shows its error, if any.
  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleDraft = () =>
    run(async () => {
      const { data } = await API.post("/bids/proposal", {
        jobTitle: form.title,
        jobDescription: form.jobDescription,
        clientName: form.clientName,
      });
      setMatch(data);
      setForm((current) => ({
        ...current,
        proposal: data.proposal,
        matchScore: data.matchScore,
      }));
    });

  const handleSave = (e) => {
    e.preventDefault();
    run(async () => {
      const { title, platform, url, amount, proposal, matchScore } = form;
      await API.post("/bids", { title, platform, url, amount, proposal, matchScore });
      setForm(EMPTY_FORM);
      setMatch(null);
      await load();
    });
  };

  const handleStatus = (bid, status) =>
    run(async () => {
      await API.patch(`/bids/${bid._id}`, { status });
      await load();
    });

  const handleDelete = (bid) => {
    if (!window.confirm(`Delete the bid "${bid.title}"?`)) return;
    run(async () => {
      await API.delete(`/bids/${bid._id}`);
      await load();
    });
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Bids</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Draft proposals from your portfolio and keep track of every bid.
        </p>
      </div>

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Stat label="Total bids" value={stats.total} />
          <Stat label="Interviews" value={stats.counts.interview} />
          <Stat label="Won" value={stats.counts.won} />
          <Stat label="Win rate" value={stats.winRate === null ? "–" : `${stats.winRate}%`} />
        </div>
      )}

      {error && (
        <p role="alert" className="text-red-500 text-sm font-medium">
          {error}
        </p>
      )}

      <form onSubmit={handleSave} className={`${CARD} flex flex-col gap-4`}>
        <h2 className="text-xl font-bold">New bid</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input name="title" value={form.title} onChange={handleChange} required maxLength={200} placeholder="Job title" aria-label="Job title" className={INPUT} />
          <input name="clientName" value={form.clientName} onChange={handleChange} maxLength={100} placeholder="Client name (optional)" aria-label="Client name" className={INPUT} />
          <input name="platform" value={form.platform} onChange={handleChange} maxLength={100} placeholder="Platform (optional)" aria-label="Platform" className={INPUT} />
          <input name="amount" type="number" min="0" step="any" value={form.amount} onChange={handleChange} placeholder="Bid amount (optional)" aria-label="Bid amount" className={INPUT} />
          <input name="url" type="url" value={form.url} onChange={handleChange} placeholder="Job link (optional)" aria-label="Job link" className={`${INPUT} md:col-span-2`} />
        </div>
        <textarea name="jobDescription" value={form.jobDescription} onChange={handleChange} rows={4} maxLength={20000} placeholder="Paste the job description to draft a proposal" aria-label="Job description" className={INPUT} />

        {match && <SkillMatch match={match} />}

        <textarea name="proposal" value={form.proposal} onChange={handleChange} rows={form.proposal ? 10 : 3} maxLength={10000} placeholder="Your proposal" aria-label="Proposal" className={INPUT} />

        <div className="flex flex-col sm:flex-row justify-end gap-3">
          <button
            type="button"
            onClick={handleDraft}
            disabled={busy || !form.title.trim() || !form.jobDescription.trim()}
            className={SECONDARY}
          >
            Draft proposal
          </button>
          <button type="submit" disabled={busy} className={PRIMARY}>
            Save bid
          </button>
        </div>
      </form>

      <div className={`${CARD} flex flex-col gap-4`}>
        <h2 className="text-xl font-bold">Your bids</h2>
        {bids.length === 0 && <p className="text-sm text-gray-500">No bids yet.</p>}
        {bids.map((bid) => (
          <div
            key={bid._id}
            className="p-4 rounded-xl bg-gray-50 dark:bg-[#121212] border border-gray-100 dark:border-[#262626] flex flex-col sm:flex-row sm:items-center gap-3"
          >
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">
                {bid.url ? (
                  <a href={bid.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    {bid.title}
                  </a>
                ) : (
                  bid.title
                )}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                {[
                  bid.platform,
                  bid.amount !== null && bid.amount.toLocaleString(),
                  bid.matchScore !== null && `${bid.matchScore}% match`,
                  new Date(bid.createdAt).toLocaleDateString(),
                ]
                  .filter(Boolean)
                  .join(" • ")}
              </p>
              {bid.proposal && (
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer text-indigo-600 dark:text-indigo-400">
                    Proposal
                  </summary>
                  <p className="whitespace-pre-wrap break-words mt-2">{bid.proposal}</p>
                </details>
              )}
            </div>
            <select
              value={bid.status}
              onChange={(e) => handleStatus(bid, e.target.value)}
              disabled={busy}
              aria-label={`Status of ${bid.title}`}
              className="p-2 rounded-lg border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1a1a1a] text-sm capitalize"
            >
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => handleDelete(bid)}
              disabled={busy}
              className="text-red-500 text-sm font-medium hover:underline"
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Bids;
