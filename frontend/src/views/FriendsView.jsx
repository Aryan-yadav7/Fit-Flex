import React, { useEffect, useState } from "react";
import { Award, Check, Flame, Heart, Lock, Search, UserPlus, Users, X } from "lucide-react";
import { api, fmtShort } from "../api/client";
import { Modal } from "../components/Modal";

export function FriendsView({ auth, overview, onOpenAuth, toast }) {
  const [subTab, setSubTab] = useState("feed");
  const [lbMode, setLbMode] = useState("workouts");
  const [friendsData, setFriendsData] = useState(null);
  const [feedItems, setFeedItems] = useState([]);
  const [addIdent, setAddIdent] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [profileModalData, setProfileModalData] = useState(null);

  async function loadAll() {
    try {
      const [fr, fd] = await Promise.all([api("/api/friends"), api("/api/feed")]);
      setFriendsData(fr);
      setFeedItems(fd.items || []);
    } catch (err) {
      toast(err.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, [auth?.user?.id]);

  async function openFriendProfile(userId) {
    try {
      const data = await api(`/api/friends/${encodeURIComponent(userId)}/profile`);
      setProfileModalData(data);
    } catch (err) {
      toast(err.message);
    }
  }

  async function sendRequest(identifier) {
    const id = identifier.trim();
    if (!id) return;
    try {
      const res = await api("/api/friends/request", {
        method: "POST",
        body: JSON.stringify({ identifier: id }),
      });
      toast(
        res.status === "accepted"
          ? `You and @${res.username} are now friends!`
          : `Friend request sent to @${res.username}`
      );
      setAddIdent("");
      await loadAll();
    } catch (err) {
      toast(err.message);
    }
  }

  async function respondRequest(frId, action) {
    try {
      await api(`/api/friends/${encodeURIComponent(frId)}/respond`, {
        method: "POST",
        body: JSON.stringify({ action }),
      });
      toast(action === "accept" ? "Friend request accepted!" : "Request declined");
      setProfileModalData(null);
      await loadAll();
    } catch (err) {
      toast(err.message);
    }
  }

  async function removeFriend(frId) {
    try {
      await api(`/api/friends/${encodeURIComponent(frId)}`, { method: "DELETE" });
      toast("Friend removed");
      await loadAll();
    } catch (err) {
      toast(err.message);
    }
  }

  async function toggleKudos(item) {
    try {
      const res = await api("/api/feed/kudos", {
        method: "POST",
        body: JSON.stringify({ target_type: item.item_type, target_id: item.id }),
      });
      setFeedItems((prev) =>
        prev.map((x) =>
          x.item_type === item.item_type && x.id === item.id
            ? { ...x, user_kudoed: res.liked, kudos_count: res.kudos_count }
            : x
        )
      );
    } catch (err) {
      toast(err.message);
    }
  }

  async function runSearch(e) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      return;
    }
    try {
      const res = await api(`/api/friends/search?q=${encodeURIComponent(q)}`);
      setSearchResults(res.results || []);
    } catch (err) {
      toast(err.message);
    }
  }

  if (!friendsData) return <div className="loading-state">Loading social feed...</div>;

  const myAcc = friendsData.my_account;
  const accepted = friendsData.accepted || [];
  const incoming = friendsData.incoming_requests || [];
  const outgoing = friendsData.outgoing_requests || [];

  const myStats = overview?.stats || {};
  const myProfile = overview?.profile || {};
  const allBoardEntries = [
    {
      user_id: myAcc.id,
      display_name: `${myAcc.display_name} (You)`,
      username: myAcc.username,
      is_self: true,
      sessions_this_week: myStats.sessions_this_week ?? 0,
      weekly_volume_kg: myStats.weekly_volume_kg ?? 0,
      weekly_run_km: myStats.weekly_run_km ?? 0,
      weekly_streak: myStats.weekly_streak ?? 0,
      shares_workouts: myProfile.share_workouts_with_friends !== false,
      shares_runs: myProfile.share_runs_with_friends !== false,
    },
    ...accepted.map((f) => ({
      user_id: f.user_id,
      display_name: f.display_name,
      username: f.username,
      is_self: false,
      sessions_this_week: f.sessions_this_week,
      weekly_volume_kg: f.weekly_volume_kg,
      weekly_run_km: f.weekly_run_km,
      weekly_streak: f.weekly_streak,
      shares_workouts: f.privacy?.share_workouts_with_friends !== false,
      shares_runs: f.privacy?.share_runs_with_friends !== false,
    })),
  ];

  let rankedRows = [];
  if (lbMode === "workouts") {
    rankedRows = allBoardEntries
      .filter((r) => r.is_self || r.shares_workouts)
      .sort(
        (a, b) =>
          (b.sessions_this_week || 0) - (a.sessions_this_week || 0) ||
          (b.weekly_volume_kg || 0) - (a.weekly_volume_kg || 0)
      );
  } else if (lbMode === "running") {
    rankedRows = allBoardEntries
      .filter((r) => r.is_self || r.shares_runs)
      .sort(
        (a, b) =>
          (b.weekly_run_km || 0) - (a.weekly_run_km || 0) ||
          (b.weekly_streak || 0) - (a.weekly_streak || 0)
      );
  } else {
    rankedRows = allBoardEntries
      .map((r) => ({
        ...r,
        combined_score: Math.round(
          ((r.sessions_this_week ?? 0) * 10 + (r.weekly_run_km ?? 0) * 2) * 10
        ) / 10,
      }))
      .sort(
        (a, b) =>
          b.combined_score - a.combined_score || (b.weekly_streak || 0) - (a.weekly_streak || 0)
      );
  }

  const pModalProf = profileModalData?.profile;
  const pModalStats = profileModalData?.stats;
  const pModalPrivacy = pModalProf?.privacy || {};
  const pModalRel = profileModalData?.relationship || {};

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1 className="page-title">Friends &amp; Community</h1>
          <p className="page-subtitle">
            {myAcc.is_local_default ? (
              <>
                Using local guest mode (<strong>@{myAcc.username}</strong>). Sign in or register
                with email to connect across accounts.
              </>
            ) : (
              <>
                Signed in as <strong>@{myAcc.username}</strong> · Friend Code{" "}
                <strong className="num">{myAcc.friend_code}</strong>
              </>
            )}
          </p>
        </div>
        <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onOpenAuth(myAcc.is_local_default ? "register" : "account")}
          >
            {myAcc.is_local_default ? "Sign In / Register" : `@${myAcc.username}`}
          </button>
          <div className="segmented">
            {[
              ["feed", "Activity Feed"],
              ["friends", `Friends (${accepted.length})`],
              ["leaderboard", "Leaderboard"],
            ].map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={subTab === k ? "active" : ""}
                onClick={() => setSubTab(k)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {myAcc.is_local_default && (
        <div className="callout">
          <div>
            <strong>Create your email account to verify &amp; sync with friends</strong>
            <div className="card-meta" style={{ marginTop: 2 }}>
              You can already test the feed &amp; sample friends below (or search for{" "}
              <code>maya_runs</code>, <code>kabir_lifts</code>, <code>rohan_hybrid</code>).
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onOpenAuth("register")}
          >
            Verify Email
          </button>
        </div>
      )}

      {subTab === "feed" && (
        <div className="stack-md">
          {feedItems.length === 0 ? (
            <div className="card">
              <p className="card-meta" style={{ margin: 0 }}>
                No activity yet. Add friends or log a workout/run!
              </p>
            </div>
          ) : (
            feedItems.map((item) => (
              <div key={`${item.item_type}-${item.id}`} className="card stack-sm">
                <div className="row-between" style={{ flexWrap: "wrap", gap: 8 }}>
                  <div className="row" style={{ gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: "2px 6px", fontWeight: 600 }}
                      onClick={() => !item.is_self && openFriendProfile(item.user_id)}
                    >
                      {item.display_name}
                    </button>
                    <span className="card-meta">@{item.username}</span>
                    <span
                      className={`badge ${item.item_type === "run" ? "badge-accent" : ""}`}
                    >
                      {item.item_type === "run" ? "Run" : "Workout"}
                    </span>
                  </div>
                  <span className="card-meta num">{fmtShort(item.date)}</span>
                </div>

                <div style={{ fontWeight: 600, fontSize: 15 }}>{item.title}</div>

                {item.item_type === "session" ? (
                  <div className="stack-xs">
                    <div className="row" style={{ gap: 8, flexWrap: "wrap", fontSize: 12.5 }}>
                      <span className="badge num">{item.working_sets} sets</span>
                      <span className="badge num">
                        {Number(item.total_volume_kg).toLocaleString()} kg
                      </span>
                      <span className="badge num">{item.duration_minutes} min</span>
                    </div>
                    {item.exercise_names?.length > 0 && (
                      <div className="card-meta">{item.exercise_names.join(" · ")}</div>
                    )}
                  </div>
                ) : (
                  <div className="row" style={{ gap: 8, flexWrap: "wrap", fontSize: 12.5 }}>
                    <span className="badge num">{item.distance_km} km</span>
                    <span className="badge num">{item.duration_formatted}</span>
                    <span className="badge num">{item.pace_formatted}</span>
                  </div>
                )}

                {item.notes && (
                  <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>{item.notes}</div>
                )}

                <div
                  className="row-between"
                  style={{ borderTop: "1px solid var(--border)", paddingTop: 8 }}
                >
                  <button
                    type="button"
                    className={`btn btn-sm ${item.user_kudoed ? "btn-primary" : "btn-ghost"}`}
                    onClick={() => toggleKudos(item)}
                  >
                    <Heart size={13} strokeWidth={1.7} />{" "}
                    <span>{item.kudos_count || 0}</span>
                  </button>
                  {!item.is_self && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => openFriendProfile(item.user_id)}
                    >
                      View Profile
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === "friends" && (
        <div className="stack-lg">
          <div className="grid-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendRequest(addIdent);
              }}
              className="card stack-sm"
            >
              <div className="row-between" style={{ flexWrap: "wrap", gap: 6 }}>
                <h2 className="card-title">Add Friend Directly</h2>
                <span className="card-meta">
                  Your Code: <strong className="num">{myAcc.friend_code}</strong>
                </span>
              </div>
              <div className="row" style={{ gap: 8 }}>
                <input
                  type="text"
                  className="input"
                  style={{ flex: 1 }}
                  value={addIdent}
                  onChange={(e) => setAddIdent(e.target.value)}
                  placeholder="@username, email, or IRON-XXXX"
                  required
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  <UserPlus size={14} strokeWidth={1.6} /> Add
                </button>
              </div>
            </form>

            <form onSubmit={runSearch} className="card stack-sm">
              <div className="row-between">
                <h2 className="card-title">Discover Athletes</h2>
                <span className="card-meta">Respects privacy settings</span>
              </div>
              <div className="row" style={{ gap: 8 }}>
                <input
                  type="search"
                  className="input"
                  style={{ flex: 1 }}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, @username, or Friend Code..."
                />
                <button type="submit" className="btn btn-sm">
                  <Search size={14} strokeWidth={1.6} /> Search
                </button>
              </div>
            </form>
          </div>

          {searchResults !== null && (
            <div className="card stack-sm">
              <div className="row-between">
                <h2 className="card-title">Search Results ({searchResults.length})</h2>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchResults(null);
                  }}
                >
                  Clear
                </button>
              </div>
              {searchResults.length === 0 ? (
                <p className="card-meta" style={{ margin: 0 }}>
                  No matching discoverable athletes found. Try their exact Friend Code (e.g.
                  IRON-XXXX).
                </p>
              ) : (
                <div className="stack-sm">
                  {searchResults.map((u) => (
                    <div
                      key={u.user_id}
                      className="row-between"
                      style={{
                        borderTop: "1px solid var(--border)",
                        paddingTop: 10,
                        flexWrap: "wrap",
                        gap: 8,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600 }}>
                          {u.display_name}{" "}
                          <span className="card-meta" style={{ fontWeight: 400 }}>
                            @{u.username}
                          </span>
                        </div>
                        <div className="card-meta">
                          {u.phase_goal} · {u.primary_focus}
                        </div>
                      </div>
                      <div className="row" style={{ gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => openFriendProfile(u.user_id)}
                        >
                          View Profile
                        </button>
                        {u.friendship_status === "accepted" ? (
                          <span className="badge badge-positive">Friends</span>
                        ) : u.friendship_status === "pending_outgoing" ? (
                          <span className="badge">Requested</span>
                        ) : u.friendship_status === "pending_incoming" ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => respondRequest(u.friendship_id, "accept")}
                          >
                            Accept
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => sendRequest(u.friend_code)}
                          >
                            Add Friend
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {incoming.length > 0 && (
            <div className="card stack-sm">
              <h2 className="card-title">Incoming Friend Requests ({incoming.length})</h2>
              {incoming.map((r) => (
                <div
                  key={r.friendship_id}
                  className="row-between"
                  style={{
                    borderTop: "1px solid var(--border)",
                    paddingTop: 10,
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {r.display_name}{" "}
                      <span className="card-meta" style={{ fontWeight: 400 }}>
                        @{r.username}
                      </span>
                    </div>
                    <div className="card-meta">
                      {r.phase_goal} Phase · {r.friend_code}
                    </div>
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => openFriendProfile(r.user_id)}
                    >
                      Preview Profile
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => respondRequest(r.friendship_id, "accept")}
                    >
                      <Check size={13} strokeWidth={1.7} /> Accept
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => respondRequest(r.friendship_id, "decline")}
                    >
                      <X size={13} strokeWidth={1.7} /> Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {outgoing.length > 0 && (
            <div className="card stack-sm">
              <h2 className="card-title">Sent Requests ({outgoing.length})</h2>
              {outgoing.map((r) => (
                <div
                  key={r.friendship_id}
                  className="row-between"
                  style={{ borderTop: "1px solid var(--border)", paddingTop: 8 }}
                >
                  <span>
                    {r.display_name} <span className="card-meta">@{r.username}</span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => removeFriend(r.friendship_id)}
                  >
                    Cancel
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="grid-2">
            {accepted.length === 0 ? (
              <div className="card">
                <p className="card-meta" style={{ margin: 0 }}>
                  No accepted friends yet. Search or enter a Friend Code above.
                </p>
              </div>
            ) : (
              accepted.map((f) => (
                <div key={f.friendship_id} className="card stack-sm">
                  <div className="row-between">
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 15 }}>{f.display_name}</div>
                      <div className="card-meta">
                        @{f.username} · {f.phase_goal} · {f.training_environment}
                      </div>
                    </div>
                    <span className="badge num">
                      <Flame size={12} strokeWidth={1.6} /> {f.weekly_streak} wk
                    </span>
                  </div>

                  <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
                    <span className="badge num">
                      {f.sessions_this_week !== null
                        ? `${f.sessions_this_week} workouts / wk`
                        : "Workouts hidden"}
                    </span>
                    <span className="badge num">
                      {f.weekly_run_km !== null ? `${f.weekly_run_km} km / wk` : "Runs hidden"}
                    </span>
                    {f.current_weight_kg !== null && (
                      <span className="badge num">{f.current_weight_kg} kg</span>
                    )}
                  </div>

                  <div className="row-between" style={{ marginTop: 4 }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => openFriendProfile(f.user_id)}
                    >
                      <Users size={13} strokeWidth={1.6} /> View Stats
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: "var(--negative)" }}
                      onClick={() => removeFriend(f.friendship_id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === "leaderboard" && (
        <div className="card stack-md">
          <div className="row-between" style={{ flexWrap: "wrap", gap: 10 }}>
            <div>
              <h2 className="card-title">Weekly Leaderboard</h2>
              <span className="card-meta">
                {lbMode === "workouts"
                  ? "Ranked by weekly gym/home sessions & volume (only athletes sharing workouts)"
                  : lbMode === "running"
                  ? "Ranked by weekly running distance (only athletes sharing runs)"
                  : "Combined score across workouts, running km, and active streak"}
              </span>
            </div>
            <div className="segmented">
              {[
                ["workouts", "Workouts"],
                ["running", "Running"],
                ["combined", "Combined"],
              ].map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  className={lbMode === m ? "active" : ""}
                  onClick={() => setLbMode(m)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="table-wrap">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Athlete</th>
                  {lbMode !== "running" && <th>Workouts / Wk</th>}
                  {lbMode === "workouts" && <th>Volume / Wk</th>}
                  {lbMode !== "workouts" && <th>Run km / Wk</th>}
                  {lbMode === "combined" && <th>Score</th>}
                  <th>Streak</th>
                </tr>
              </thead>
              <tbody>
                {rankedRows.map((row, idx) => (
                  <tr
                    key={row.user_id}
                    className={!row.is_self ? "clickable-row" : ""}
                    onClick={() => !row.is_self && openFriendProfile(row.user_id)}
                    style={{ background: row.is_self ? "var(--accent-soft)" : undefined }}
                  >
                    <td className="num" style={{ fontWeight: 600 }}>
                      {idx === 0 ? <Award size={14} strokeWidth={1.7} /> : idx + 1}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{row.display_name}</div>
                      <div className="card-meta">@{row.username}</div>
                    </td>
                    {lbMode !== "running" && (
                      <td className="num">
                        {row.sessions_this_week !== null ? row.sessions_this_week : "Hidden"}
                      </td>
                    )}
                    {lbMode === "workouts" && (
                      <td className="num">
                        {row.weekly_volume_kg !== null
                          ? `${Number(row.weekly_volume_kg).toLocaleString()} kg`
                          : "Hidden"}
                      </td>
                    )}
                    {lbMode !== "workouts" && (
                      <td className="num">
                        {row.weekly_run_km !== null ? `${row.weekly_run_km} km` : "Hidden"}
                      </td>
                    )}
                    {lbMode === "combined" && (
                      <td className="num" style={{ fontWeight: 600 }}>
                        {row.combined_score}
                      </td>
                    )}
                    <td className="num">{row.weekly_streak} wk</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(profileModalData)}
        onClose={() => setProfileModalData(null)}
        title={pModalProf ? pModalProf.name : "Athlete Profile"}
        subtitle={
          pModalProf
            ? `@${pModalProf.username} · ${pModalProf.phase_goal} Phase · ${pModalProf.experience_level} · ${pModalProf.training_environment}`
            : ""
        }
        maxWidth={580}
      >
        {profileModalData && pModalProf && (
          <div className="stack-md">
            <div className="row" style={{ flexWrap: "wrap", gap: 6 }}>
              <span className="badge badge-accent">{pModalProf.primary_focus}</span>
              <span className="badge">{pModalProf.activity_status}</span>
              <span className="badge num">Streak: {pModalStats.weekly_streak} wk</span>
              {pModalProf.current_weight_kg !== null && (
                <span className="badge num">{pModalProf.current_weight_kg} kg</span>
              )}
              {pModalProf.recommended_calories_kcal !== null && (
                <span className="badge num">{pModalProf.recommended_calories_kcal} kcal/d</span>
              )}
            </div>

            {pModalProf.bio_notes && (
              <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                {pModalProf.bio_notes}
              </div>
            )}

            <div className="grid-2" style={{ gap: 10 }}>
              <div className="stat-card">
                <div className="stat-label">Workouts (Week / Total)</div>
                <div className="stat-value num" style={{ fontSize: 18 }}>
                  {pModalPrivacy.share_workouts_with_friends ? (
                    `${pModalStats.sessions_this_week} / ${pModalStats.total_sessions}`
                  ) : (
                    <span className="card-meta">
                      <Lock size={12} /> Hidden
                    </span>
                  )}
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Running (Week / Total)</div>
                <div className="stat-value num" style={{ fontSize: 18 }}>
                  {pModalPrivacy.share_runs_with_friends ? (
                    `${pModalStats.weekly_run_km} km / ${pModalStats.total_runs} runs`
                  ) : (
                    <span className="card-meta">
                      <Lock size={12} /> Hidden
                    </span>
                  )}
                </div>
              </div>
            </div>

            {pModalPrivacy.share_workouts_with_friends &&
              profileModalData.recent_sessions?.length > 0 && (
                <div className="stack-xs">
                  <div className="card-meta" style={{ fontWeight: 600 }}>
                    Recent Workouts
                  </div>
                  {profileModalData.recent_sessions.map((s) => (
                    <div
                      key={s.id}
                      className="row-between"
                      style={{
                        fontSize: 12.5,
                        borderBottom: "1px solid var(--border)",
                        paddingBottom: 6,
                      }}
                    >
                      <span>
                        {fmtShort(s.date)} · <strong>{s.routine_name}</strong>
                      </span>
                      <span className="num card-meta">
                        {s.working_sets} sets · {Number(s.total_volume_kg).toLocaleString()} kg
                      </span>
                    </div>
                  ))}
                </div>
              )}

            {pModalPrivacy.share_runs_with_friends &&
              profileModalData.recent_runs?.length > 0 && (
                <div className="stack-xs">
                  <div className="card-meta" style={{ fontWeight: 600 }}>
                    Recent Runs
                  </div>
                  {profileModalData.recent_runs.map((r) => (
                    <div
                      key={r.id}
                      className="row-between"
                      style={{
                        fontSize: 12.5,
                        borderBottom: "1px solid var(--border)",
                        paddingBottom: 6,
                      }}
                    >
                      <span>
                        {fmtShort(r.date)} · <strong>{r.run_type}</strong>
                      </span>
                      <span className="num card-meta">
                        {r.distance_km} km @ {r.pace_formatted}
                      </span>
                    </div>
                  ))}
                </div>
              )}

            {pModalRel.status === "pending_incoming" && (
              <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => respondRequest(pModalRel.friendship_id, "decline")}
                >
                  Decline
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => respondRequest(pModalRel.friendship_id, "accept")}
                >
                  Accept Friend Request
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
