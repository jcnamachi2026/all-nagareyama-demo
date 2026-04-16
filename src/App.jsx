import React, { useEffect, useMemo, useState } from "react";
import {
  Users,
  MapPin,
  ClipboardCheck,
  ShieldCheck,
  Settings,
  Download,
  CheckCircle2,
  Circle,
  Search,
  Plus,
  Flag,
  Trash2,
  RotateCcw,
  Database,
  Clock3,
} from "lucide-react";

const STORAGE_KEY = "all_nagareyama_mvp_data_v2";

const INITIAL_CHECKPOINTS = [
  {
    id: 1,
    name: "流山本町エリア",
    area_name: "本町エリア",
    description: "歴史を感じる街並みを見つけよう",
    mission_text: "このエリアで見つけた印象的な場所を一言で回答してください",
    sort_order: 1,
    is_active: true,
  },
  {
    id: 2,
    name: "運河水辺エリア",
    area_name: "運河エリア",
    description: "自然と水辺の魅力を体感しよう",
    mission_text: "水辺で見つけたおすすめポイントを回答してください",
    sort_order: 2,
    is_active: true,
  },
  {
    id: 3,
    name: "おおたかの森エリア",
    area_name: "おおたかの森エリア",
    description: "新しい流山の魅力を再発見しよう",
    mission_text: "このエリアで家族や友人に勧めたい場所を回答してください",
    sort_order: 3,
    is_active: true,
  },
  {
    id: 4,
    name: "江戸川台エリア",
    area_name: "江戸川台エリア",
    description: "地域らしさのある景色を見つけよう",
    mission_text: "街歩きで発見した地域の魅力を回答してください",
    sort_order: 4,
    is_active: true,
  },
];

const INITIAL_TEAMS = [
  {
    id: 1,
    team_name: "チーム流山A",
    representative_name: "山田 太郎",
    members_count: 4,
    status: "active",
    registered_at: "2026-04-16T09:00:00",
  },
  {
    id: 2,
    team_name: "チームまち探検",
    representative_name: "佐藤 花子",
    members_count: 3,
    status: "pending",
    registered_at: "2026-04-16T09:20:00",
  },
];

const INITIAL_ARRIVALS = [
  {
    id: 1001,
    team_id: 1,
    checkpoint_id: 1,
    checked_by: "staff-demo",
    checked_at: "2026-04-16T10:05:00",
  },
  {
    id: 1002,
    team_id: 1,
    checkpoint_id: 3,
    checked_by: "staff-demo",
    checked_at: "2026-04-16T10:40:00",
  },
];

const INITIAL_MISSION_ANSWERS = [
  {
    id: 2001,
    team_id: 1,
    checkpoint_id: 1,
    answer_text: "古い街並みと看板が印象的でした。",
    answered_at: "2026-04-16T10:10:00",
  },
  {
    id: 2002,
    team_id: 1,
    checkpoint_id: 3,
    answer_text: "駅前の過ごしやすさが魅力でした。",
    answered_at: "2026-04-16T10:50:00",
  },
];

function buildInitialData() {
  return {
    teams: INITIAL_TEAMS,
    checkpoints: INITIAL_CHECKPOINTS,
    missionAnswers: INITIAL_MISSION_ANSWERS,
    arrivals: INITIAL_ARRIVALS,
    selectedTeamId: INITIAL_TEAMS[0]?.id ?? null,
  };
}

function getStatusLabel(status) {
  if (status === "completed") return "完了";
  if (status === "active") return "参加中";
  return "未開始";
}

function getStatusClass(status) {
  if (status === "completed") return "bg-emerald-100 text-emerald-700";
  if (status === "active") return "bg-sky-100 text-sky-700";
  return "bg-slate-200 text-slate-700";
}

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("ja-JP");
}

function escapeCsv(value) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function getTeamStatus(teamId, arrivals, checkpoints) {
  const activeCheckpointCount = checkpoints.filter((cp) => cp.is_active).length;
  const arrivalCount = arrivals.filter((a) => a.team_id === teamId).length;

  if (arrivalCount === 0) return "pending";
  if (activeCheckpointCount > 0 && arrivalCount >= activeCheckpointCount) return "completed";
  return "active";
}

export default function App() {
  const [activeScreen, setActiveScreen] = useState("participant");
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const [staffCheckpointId, setStaffCheckpointId] = useState(1);
  const [adminSearch, setAdminSearch] = useState("");

  const [teams, setTeams] = useState([]);
  const [checkpoints, setCheckpoints] = useState([]);
  const [missionAnswers, setMissionAnswers] = useState([]);
  const [arrivals, setArrivals] = useState([]);

  const [teamForm, setTeamForm] = useState({
    teamName: "",
    representative: "",
    members: 2,
  });
  const [missionDrafts, setMissionDrafts] = useState({});
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const teamsData = Array.isArray(parsed.teams) ? parsed.teams : INITIAL_TEAMS;
        const checkpointsData = Array.isArray(parsed.checkpoints) && parsed.checkpoints.length > 0
          ? parsed.checkpoints
          : INITIAL_CHECKPOINTS;
        const missionAnswersData = Array.isArray(parsed.missionAnswers)
          ? parsed.missionAnswers
          : INITIAL_MISSION_ANSWERS;
        const arrivalsData = Array.isArray(parsed.arrivals) ? parsed.arrivals : INITIAL_ARRIVALS;
        const selected =
          teamsData.some((team) => team.id === parsed.selectedTeamId)
            ? parsed.selectedTeamId
            : teamsData[0]?.id ?? null;

        setTeams(syncStatuses(teamsData, arrivalsData, checkpointsData));
        setCheckpoints(checkpointsData);
        setMissionAnswers(missionAnswersData);
        setArrivals(arrivalsData);
        setSelectedTeamId(selected);
        setStaffCheckpointId(checkpointsData[0]?.id ?? 1);
      } else {
        const initial = buildInitialData();
        setTeams(syncStatuses(initial.teams, initial.arrivals, initial.checkpoints));
        setCheckpoints(initial.checkpoints);
        setMissionAnswers(initial.missionAnswers);
        setArrivals(initial.arrivals);
        setSelectedTeamId(initial.selectedTeamId);
        setStaffCheckpointId(initial.checkpoints[0]?.id ?? 1);
      }
    } catch (error) {
      const initial = buildInitialData();
      setTeams(syncStatuses(initial.teams, initial.arrivals, initial.checkpoints));
      setCheckpoints(initial.checkpoints);
      setMissionAnswers(initial.missionAnswers);
      setArrivals(initial.arrivals);
      setSelectedTeamId(initial.selectedTeamId);
      setStaffCheckpointId(initial.checkpoints[0]?.id ?? 1);
      console.error("localStorage read error:", error);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    const payload = {
      teams,
      checkpoints,
      missionAnswers,
      arrivals,
      selectedTeamId,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [teams, checkpoints, missionAnswers, arrivals, selectedTeamId, isLoaded]);

  const activeCheckpoints = useMemo(
    () => [...checkpoints].filter((cp) => cp.is_active).sort((a, b) => a.sort_order - b.sort_order),
    [checkpoints]
  );

  const selectedTeam = useMemo(
    () => teams.find((team) => team.id === selectedTeamId) || teams[0] || null,
    [teams, selectedTeamId]
  );

  const teamStatsMap = useMemo(() => {
    const map = {};
    teams.forEach((team) => {
      const teamArrivals = arrivals.filter((item) => item.team_id === team.id);
      const teamAnswers = missionAnswers.filter((item) => item.team_id === team.id);
      map[team.id] = {
        arrivalsCount: teamArrivals.length,
        answersCount: teamAnswers.length,
        arrivalIds: teamArrivals.map((item) => item.checkpoint_id),
        answerIds: teamAnswers.map((item) => item.checkpoint_id),
        progressRate:
          activeCheckpoints.length === 0
            ? 0
            : Math.round((teamArrivals.length / activeCheckpoints.length) * 100),
      };
    });
    return map;
  }, [teams, arrivals, missionAnswers, activeCheckpoints.length]);

  const participantProgress = useMemo(() => {
    if (!selectedTeam) return { arrived: 0, answered: 0, progressRate: 0 };
    return teamStatsMap[selectedTeam.id] || { arrived: 0, answered: 0, progressRate: 0 };
  }, [selectedTeam, teamStatsMap]);

  const filteredTeams = useMemo(() => {
    const keyword = adminSearch.trim().toLowerCase();
    if (!keyword) return teams;
    return teams.filter(
      (team) =>
        team.team_name.toLowerCase().includes(keyword) ||
        team.representative_name.toLowerCase().includes(keyword)
    );
  }, [teams, adminSearch]);

  const summary = useMemo(() => {
    const totalTeams = teams.length;
    const activeTeams = teams.filter((team) => team.status === "active").length;
    const completedTeams = teams.filter((team) => team.status === "completed").length;
    const totalAnswers = missionAnswers.length;
    return { totalTeams, activeTeams, completedTeams, totalAnswers };
  }, [teams, missionAnswers]);

  function syncStatuses(nextTeams, nextArrivals, nextCheckpoints) {
    return nextTeams.map((team) => ({
      ...team,
      status: getTeamStatus(team.id, nextArrivals, nextCheckpoints),
    }));
  }

  function registerTeam() {
    const teamName = teamForm.teamName.trim();
    const representative = teamForm.representative.trim();
    const members = Number(teamForm.members);

    if (!teamName) {
      alert("チーム名を入力してください。");
      return;
    }
    if (!representative) {
      alert("代表者名を入力してください。");
      return;
    }
    if (!Number.isFinite(members) || members < 1) {
      alert("参加人数は1以上で入力してください。");
      return;
    }

    const newTeam = {
      id: Date.now(),
      team_name: teamName,
      representative_name: representative,
      members_count: members,
      status: "pending",
      registered_at: new Date().toISOString(),
    };

    setTeams((prev) => [newTeam, ...prev]);
    setSelectedTeamId(newTeam.id);
    setTeamForm({ teamName: "", representative: "", members: 2 });
  }

  function getCheckpointAnswer(teamId, checkpointId) {
    return (
      missionAnswers.find(
        (item) => item.team_id === teamId && item.checkpoint_id === checkpointId
      ) || null
    );
  }

  function saveMissionAnswer(checkpointId) {
    if (!selectedTeam) {
      alert("対象チームを選択してください。");
      return;
    }

    const answer = (missionDrafts[checkpointId] ?? getCheckpointAnswer(selectedTeam.id, checkpointId)?.answer_text ?? "").trim();
    if (!answer) {
      alert("回答を入力してください。");
      return;
    }

    const now = new Date().toISOString();

    setMissionAnswers((prev) => {
      const existing = prev.find(
        (item) => item.team_id === selectedTeam.id && item.checkpoint_id === checkpointId
      );

      if (existing) {
        return prev.map((item) =>
          item.id === existing.id
            ? { ...item, answer_text: answer, answered_at: now }
            : item
        );
      }

      return [
        {
          id: Date.now() + checkpointId,
          team_id: selectedTeam.id,
          checkpoint_id: checkpointId,
          answer_text: answer,
          answered_at: now,
        },
        ...prev,
      ];
    });

    setMissionDrafts((prev) => ({ ...prev, [checkpointId]: answer }));
  }

  function markArrival(teamId, checkpointId) {
    const alreadyExists = arrivals.some(
      (item) => item.team_id === teamId && item.checkpoint_id === checkpointId
    );
    if (alreadyExists) return;

    const nextArrivals = [
      {
        id: Date.now() + checkpointId,
        team_id: teamId,
        checkpoint_id: checkpointId,
        checked_by: "staff-demo",
        checked_at: new Date().toISOString(),
      },
      ...arrivals,
    ];

    setArrivals(nextArrivals);
    setTeams((prev) => syncStatuses(prev, nextArrivals, checkpoints));
  }

  function deleteTeam(teamId) {
    const target = teams.find((team) => team.id === teamId);
    if (!target) return;

    const ok = window.confirm(`「${target.team_name}」を削除します。関連する回答と到着記録も削除されます。`);
    if (!ok) return;

    const nextTeams = teams.filter((team) => team.id !== teamId);
    const nextMissionAnswers = missionAnswers.filter((item) => item.team_id !== teamId);
    const nextArrivals = arrivals.filter((item) => item.team_id !== teamId);

    setTeams(syncStatuses(nextTeams, nextArrivals, checkpoints));
    setMissionAnswers(nextMissionAnswers);
    setArrivals(nextArrivals);

    if (selectedTeamId === teamId) {
      setSelectedTeamId(nextTeams[0]?.id ?? null);
    }
  }

  function resetDemoData() {
    const ok = window.confirm("デモデータを初期状態に戻します。現在の保存内容は上書きされます。");
    if (!ok) return;

    const initial = buildInitialData();
    setTeams(syncStatuses(initial.teams, initial.arrivals, initial.checkpoints));
    setCheckpoints(initial.checkpoints);
    setMissionAnswers(initial.missionAnswers);
    setArrivals(initial.arrivals);
    setSelectedTeamId(initial.selectedTeamId);
    setStaffCheckpointId(initial.checkpoints[0]?.id ?? 1);
    setAdminSearch("");
    setMissionDrafts({});
    setActiveScreen("participant");
  }

  function clearSavedData() {
    const ok = window.confirm("ブラウザに保存されたデータを削除し、初期状態へ戻します。よろしいですか？");
    if (!ok) return;
    localStorage.removeItem(STORAGE_KEY);
    resetDemoData();
  }

  function exportCsv() {
    const header = [
      "team_id",
      "team_name",
      "representative_name",
      "members_count",
      "status",
      "registered_at",
      "arrivals_count",
      "answers_count",
      "arrival_checkpoint_ids",
      "answer_checkpoint_ids",
      "answer_texts",
    ];

    const rows = teams.map((team) => {
      const teamArrivals = arrivals
        .filter((item) => item.team_id === team.id)
        .sort((a, b) => a.checkpoint_id - b.checkpoint_id);
      const teamAnswers = missionAnswers
        .filter((item) => item.team_id === team.id)
        .sort((a, b) => a.checkpoint_id - b.checkpoint_id);

      const answerTexts = teamAnswers
        .map((item) => `${item.checkpoint_id}:${item.answer_text}`)
        .join(" | ");

      return [
        team.id,
        escapeCsv(team.team_name),
        escapeCsv(team.representative_name),
        team.members_count,
        escapeCsv(getStatusLabel(team.status)),
        escapeCsv(formatDateTime(team.registered_at)),
        teamArrivals.length,
        teamAnswers.length,
        escapeCsv(teamArrivals.map((item) => item.checkpoint_id).join("|")),
        escapeCsv(teamAnswers.map((item) => item.checkpoint_id).join("|")),
        escapeCsv(answerTexts),
      ];
    });

    const csv = [header.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `all_nagareyama_demo_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="mx-auto max-w-7xl p-4 sm:p-6">
        <header className="mb-6 rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-500 p-5 text-white shadow-lg">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm font-medium tracking-wide text-emerald-50">
                ALL NAGAREYAMA まち再発見チャレンジ事業
              </p>
              <h1 className="mt-2 text-2xl font-bold sm:text-3xl">MVP改善版デモ</h1>
              <p className="mt-2 text-sm text-emerald-50 sm:text-base">
                データ分離、localStorage保存、CSV拡張、チーム削除、初期化まで対応した1ファイル版です。
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={exportCsv}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-emerald-700 shadow hover:translate-y-[-1px] transition"
              >
                <Download className="h-4 w-4" />
                CSV出力
              </button>
            </div>
          </div>
        </header>

        <section className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <SummaryCard icon={<Users className="h-5 w-5" />} label="参加チーム数" value={`${summary.totalTeams}件`} />
          <SummaryCard icon={<Flag className="h-5 w-5" />} label="参加中" value={`${summary.activeTeams}件`} />
          <SummaryCard icon={<CheckCircle2 className="h-5 w-5" />} label="全到着完了" value={`${summary.completedTeams}件`} />
          <SummaryCard icon={<ClipboardCheck className="h-5 w-5" />} label="回答数" value={`${summary.totalAnswers}件`} />
        </section>

        <section className="mb-6 flex flex-wrap gap-2 rounded-3xl bg-white p-2 shadow-sm">
          <ScreenButton
            active={activeScreen === "participant"}
            onClick={() => setActiveScreen("participant")}
            icon={<Users className="h-4 w-4" />}
            label="参加者画面"
          />
          <ScreenButton
            active={activeScreen === "staff"}
            onClick={() => setActiveScreen("staff")}
            icon={<ShieldCheck className="h-4 w-4" />}
            label="スタッフ画面"
          />
          <ScreenButton
            active={activeScreen === "admin"}
            onClick={() => setActiveScreen("admin")}
            icon={<Settings className="h-4 w-4" />}
            label="管理者画面"
          />
        </section>

        {activeScreen === "participant" && (
          <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
            <div className="space-y-6">
              <Card>
                <div className="mb-4 flex items-center gap-2">
                  <Plus className="h-5 w-5 text-emerald-600" />
                  <h2 className="text-lg font-bold">チーム登録</h2>
                </div>
                <div className="space-y-3">
                  <Input
                    label="チーム名"
                    value={teamForm.teamName}
                    onChange={(e) =>
                      setTeamForm((prev) => ({ ...prev, teamName: e.target.value }))
                    }
                    placeholder="例：チーム流山さんぽ"
                  />
                  <Input
                    label="代表者名"
                    value={teamForm.representative}
                    onChange={(e) =>
                      setTeamForm((prev) => ({ ...prev, representative: e.target.value }))
                    }
                    placeholder="例：澁谷 一人"
                  />
                  <Input
                    label="人数"
                    type="number"
                    min="1"
                    value={teamForm.members}
                    onChange={(e) =>
                      setTeamForm((prev) => ({ ...prev, members: e.target.value }))
                    }
                  />
                  <button
                    onClick={registerTeam}
                    className="w-full rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 transition"
                  >
                    チーム登録する
                  </button>
                </div>
              </Card>

              <Card>
                <div className="mb-4 flex items-center gap-2">
                  <Users className="h-5 w-5 text-emerald-600" />
                  <h2 className="text-lg font-bold">対象チーム選択</h2>
                </div>
                <select
                  value={selectedTeamId ?? ""}
                  onChange={(e) => setSelectedTeamId(Number(e.target.value))}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                >
                  {teams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.team_name} / {team.representative_name}
                    </option>
                  ))}
                </select>

                {selectedTeam && (
                  <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold">{selectedTeam.team_name}</p>
                        <p className="text-slate-600">代表者：{selectedTeam.representative_name}</p>
                        <p className="text-slate-500">登録日時：{formatDateTime(selectedTeam.registered_at)}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(selectedTeam.status)}`}>
                        {getStatusLabel(selectedTeam.status)}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <MiniInfo label="到着済み" value={`${participantProgress.arrivalsCount}/${activeCheckpoints.length}`} />
                      <MiniInfo label="回答済み" value={`${participantProgress.answersCount}/${activeCheckpoints.length}`} />
                      <MiniInfo label="進捗" value={`${participantProgress.progressRate}%`} />
                    </div>
                  </div>
                )}
              </Card>
            </div>

            <div className="space-y-6">
              <Card>
                <div className="mb-4 flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-emerald-600" />
                  <h2 className="text-lg font-bold">チェックポイント一覧</h2>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {activeCheckpoints.map((checkpoint) => {
                    const arrived = Boolean(
                      arrivals.find(
                        (item) =>
                          item.team_id === selectedTeam?.id && item.checkpoint_id === checkpoint.id
                      )
                    );
                    const answer = getCheckpointAnswer(selectedTeam?.id, checkpoint.id);
                    return (
                      <div
                        key={checkpoint.id}
                        className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                      >
                        <div className="mb-2 flex items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold">{checkpoint.name}</p>
                            <p className="mt-1 text-xs text-slate-500">{checkpoint.area_name}</p>
                            <p className="mt-1 text-sm text-slate-600">{checkpoint.description}</p>
                          </div>
                          {arrived ? (
                            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
                          ) : (
                            <Circle className="mt-0.5 h-5 w-5 text-slate-300" />
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs">
                          <span className={`rounded-full px-2.5 py-1 font-medium ${arrived ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>
                            {arrived ? "到着済み" : "未到着"}
                          </span>
                          <span className={`rounded-full px-2.5 py-1 font-medium ${answer ? "bg-sky-100 text-sky-700" : "bg-slate-200 text-slate-600"}`}>
                            {answer ? "回答済み" : "未回答"}
                          </span>
                        </div>
                        {answer && (
                          <p className="mt-3 text-xs text-slate-500">
                            最終保存：{formatDateTime(answer.answered_at)}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>

              <Card>
                <div className="mb-4 flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5 text-emerald-600" />
                  <h2 className="text-lg font-bold">ミッション回答</h2>
                </div>
                <div className="space-y-4">
                  {activeCheckpoints.map((checkpoint) => {
                    const savedAnswer = getCheckpointAnswer(selectedTeam?.id, checkpoint.id);
                    return (
                      <div key={checkpoint.id} className="rounded-2xl border border-slate-200 p-4">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="font-semibold">{checkpoint.name}</p>
                            <p className="mt-1 text-sm text-slate-600">{checkpoint.mission_text}</p>
                          </div>
                          {savedAnswer && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">
                              <Clock3 className="h-3.5 w-3.5" />
                              保存済み
                            </span>
                          )}
                        </div>
                        <textarea
                          value={missionDrafts[checkpoint.id] ?? savedAnswer?.answer_text ?? ""}
                          onChange={(e) =>
                            setMissionDrafts((prev) => ({
                              ...prev,
                              [checkpoint.id]: e.target.value,
                            }))
                          }
                          rows={3}
                          className="mt-3 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500"
                          placeholder="回答を入力してください"
                        />
                        {savedAnswer && (
                          <p className="mt-2 text-xs text-slate-500">
                            最終更新：{formatDateTime(savedAnswer.answered_at)}
                          </p>
                        )}
                        <div className="mt-3 flex justify-end">
                          <button
                            onClick={() => saveMissionAnswer(checkpoint.id)}
                            className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 transition"
                          >
                            回答を保存
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          </div>
        )}

        {activeScreen === "staff" && (
          <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
            <Card>
              <div className="mb-4 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <h2 className="text-lg font-bold">到着確認設定</h2>
              </div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                確認するチェックポイント
              </label>
              <select
                value={staffCheckpointId}
                onChange={(e) => setStaffCheckpointId(Number(e.target.value))}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500"
              >
                {activeCheckpoints.map((checkpoint) => (
                  <option key={checkpoint.id} value={checkpoint.id}>
                    {checkpoint.name}
                  </option>
                ))}
              </select>

              <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800">
                スタッフはこの画面で各チームの到着確認を行います。確認結果はブラウザ保存され、管理者画面にも反映されます。
              </div>
            </Card>

            <Card>
              <div className="mb-4 flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-emerald-600" />
                <h2 className="text-lg font-bold">スタッフの到着確認</h2>
              </div>
              <div className="space-y-3">
                {teams.map((team) => {
                  const arrived = arrivals.some(
                    (item) => item.team_id === team.id && item.checkpoint_id === staffCheckpointId
                  );
                  const stats = teamStatsMap[team.id] || {
                    arrivalsCount: 0,
                    answersCount: 0,
                    progressRate: 0,
                  };
                  return (
                    <div
                      key={team.id}
                      className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="font-semibold">{team.team_name}</p>
                        <p className="text-sm text-slate-600">
                          代表者：{team.representative_name} / {team.members_count}名
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                          <span className={`rounded-full px-3 py-1 font-semibold ${getStatusClass(team.status)}`}>
                            {getStatusLabel(team.status)}
                          </span>
                          <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">
                            到着 {stats.arrivalsCount}/{activeCheckpoints.length}
                          </span>
                          <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">
                            進捗 {stats.progressRate}%
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => markArrival(team.id, staffCheckpointId)}
                        disabled={arrived}
                        className={`rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                          arrived
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-emerald-600 text-white hover:bg-emerald-700"
                        }`}
                      >
                        {arrived ? "到着確認済み" : "到着確認する"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {activeScreen === "admin" && (
          <div className="space-y-6">
            <Card>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Settings className="h-5 w-5 text-emerald-600" />
                  <h2 className="text-lg font-bold">管理者の参加状況確認</h2>
                </div>
                <div className="relative w-full sm:max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={adminSearch}
                    onChange={(e) => setAdminSearch(e.target.value)}
                    placeholder="チーム名・代表者名で検索"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
                <div className="overflow-x-auto">
                  <table className="min-w-full bg-white text-sm">
                    <thead className="bg-slate-100 text-slate-700">
                      <tr>
                        <th className="px-4 py-3 text-left font-semibold">チーム名</th>
                        <th className="px-4 py-3 text-left font-semibold">代表者</th>
                        <th className="px-4 py-3 text-left font-semibold">人数</th>
                        <th className="px-4 py-3 text-left font-semibold">状態</th>
                        <th className="px-4 py-3 text-left font-semibold">到着数</th>
                        <th className="px-4 py-3 text-left font-semibold">回答数</th>
                        <th className="px-4 py-3 text-left font-semibold">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTeams.map((team) => {
                        const stats = teamStatsMap[team.id] || {
                          arrivalsCount: 0,
                          answersCount: 0,
                        };
                        return (
                          <tr key={team.id} className="border-t border-slate-100">
                            <td className="px-4 py-3 font-medium">{team.team_name}</td>
                            <td className="px-4 py-3">{team.representative_name}</td>
                            <td className="px-4 py-3">{team.members_count}名</td>
                            <td className="px-4 py-3">
                              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(team.status)}`}>
                                {getStatusLabel(team.status)}
                              </span>
                            </td>
                            <td className="px-4 py-3">{stats.arrivalsCount}/{activeCheckpoints.length}</td>
                            <td className="px-4 py-3">{stats.answersCount}/{activeCheckpoints.length}</td>
                            <td className="px-4 py-3">
                              <button
                                onClick={() => deleteTeam(team.id)}
                                className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                削除
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <h3 className="text-base font-bold">チェックポイント別 到着状況</h3>
                <div className="mt-4 space-y-3">
                  {activeCheckpoints.map((checkpoint) => {
                    const count = arrivals.filter((item) => item.checkpoint_id === checkpoint.id).length;
                    const percent = teams.length ? Math.round((count / teams.length) * 100) : 0;
                    return (
                      <div key={checkpoint.id}>
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <span>{checkpoint.name}</span>
                          <span className="font-semibold">{count}/{teams.length}チーム</span>
                        </div>
                        <div className="h-3 rounded-full bg-slate-200">
                          <div
                            className="h-3 rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>

              <Card>
                <h3 className="text-base font-bold">データ管理</h3>
                <div className="mt-4 space-y-3 text-sm text-slate-700">
                  <button
                    onClick={resetDemoData}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 font-semibold text-white hover:bg-slate-700"
                  >
                    <RotateCcw className="h-4 w-4" />
                    デモデータ再読込
                  </button>
                  <button
                    onClick={clearSavedData}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-100 px-4 py-3 font-semibold text-amber-800 hover:bg-amber-200"
                  >
                    <Database className="h-4 w-4" />
                    localStorage削除＋初期化
                  </button>
                  <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                    この改善版では、チーム、到着記録、回答内容をブラウザに保存します。ページを再読み込みしても状態が残ります。
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ScreenButton({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
        active
          ? "bg-emerald-600 text-white shadow"
          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function SummaryCard({ icon, label, value }) {
  return (
    <div className="rounded-3xl bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-emerald-600">
        {icon}
        <span className="text-xs font-semibold uppercase tracking-wide">Summary</span>
      </div>
      <p className="mt-3 text-sm text-slate-600">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

function Card({ children }) {
  return <section className="rounded-3xl bg-white p-5 shadow-sm">{children}</section>;
}

function Input({ label, ...props }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700">{label}</span>
      <input
        {...props}
        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-500"
      />
    </label>
  );
}

function MiniInfo({ label, value }) {
  return (
    <div className="rounded-2xl bg-white p-3 text-center shadow-sm">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-bold">{value}</p>
    </div>
  );
}
