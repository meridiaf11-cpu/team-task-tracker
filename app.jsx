const { useEffect, useMemo, useRef, useState } = React;

const DAYS_IN_MARCH = 31;
const STORAGE_KEY = "habit-tracker:march:v1";

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function clampInt(n, min, max) {
  const x = Number.parseInt(String(n), 10);
  if (Number.isNaN(x)) return min;
  return Math.min(max, Math.max(min, x));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (!Array.isArray(parsed.habits)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

function MarchHabitTracker() {
  const days = useMemo(
    () => Array.from({ length: DAYS_IN_MARCH }, (_, i) => i + 1),
    []
  );

  const [habits, setHabits] = useState(() => {
    const loaded = loadState();
    if (loaded?.habits?.length) return loaded.habits;
    return [
      { id: uid(), name: "Вода (2л)", color: "good", marks: {} },
      { id: uid(), name: "Шаги (8k)", color: "accent", marks: {} },
      { id: uid(), name: "Чтение (20 мин)", color: "accent", marks: {} },
    ];
  });

  const [newName, setNewName] = useState("");
  const [filter, setFilter] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    saveState({ habits, updatedAt: Date.now() });
  }, [habits]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const visibleHabits = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return habits;
    return habits.filter((h) => (h.name || "").toLowerCase().includes(q));
  }, [habits, filter]);

  const totalChecked = useMemo(() => {
    let sum = 0;
    for (const h of habits) sum += Object.values(h.marks || {}).filter(Boolean).length;
    return sum;
  }, [habits]);

  function addHabit() {
    const name = newName.trim();
    if (!name) return;
    setHabits((prev) => [{ id: uid(), name, color: "accent", marks: {} }, ...prev]);
    setNewName("");
    inputRef.current?.focus();
  }

  function removeHabit(id) {
    setHabits((prev) => prev.filter((h) => h.id !== id));
  }

  function toggleMark(habitId, day) {
    const d = clampInt(day, 1, DAYS_IN_MARCH);
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h;
        const marks = { ...(h.marks || {}) };
        const key = String(d);
        marks[key] = !marks[key];
        return { ...h, marks };
      })
    );
  }

  function clearAllMarks() {
    if (!confirm("Очистить все отметки за март?")) return;
    setHabits((prev) => prev.map((h) => ({ ...h, marks: {} })));
  }

  function resetAll() {
    if (!confirm("Удалить все задачи и отметки?")) return;
    setHabits([]);
  }

  function exportJson() {
    const payload = {
      month: "March",
      year: new Date().getFullYear(),
      days: DAYS_IN_MARCH,
      habits,
      exportedAt: new Date().toISOString(),
      version: 1,
    };
    downloadText("habit-tracker-march.json", JSON.stringify(payload, null, 2));
  }

  async function importJson(file) {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const incoming = Array.isArray(parsed?.habits) ? parsed.habits : null;
      if (!incoming) throw new Error("bad format");
      const sanitized = incoming
        .filter((h) => h && typeof h === "object")
        .map((h) => ({
          id: typeof h.id === "string" ? h.id : uid(),
          name: typeof h.name === "string" ? h.name : "Без названия",
          color: typeof h.color === "string" ? h.color : "accent",
          marks: typeof h.marks === "object" && h.marks ? h.marks : {},
        }));
      if (!sanitized.length) throw new Error("empty");
      setHabits(sanitized);
    } catch {
      alert("Не получилось импортировать. Нужен JSON из этого трекера.");
    }
  }

  const today = new Date();
  const isMarch = today.getMonth() === 2; // 0-based
  const todayDay = isMarch ? today.getDate() : null;

  return (
    <div className="app">
      <div className="header">
        <div className="titleBlock">
          <h1>Трекер привычек — март (1–31)</h1>
          <p>
            Добавляй задачи и отмечай дни. Фокус в поле добавления: <span className="kbd">Ctrl</span>+
            <span className="kbd">K</span>. Данные сохраняются локально в браузере.
          </p>
        </div>

        <div className="toolbar">
          <div className="input" title="Ctrl/⌘ + K">
            <input
              ref={inputRef}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addHabit();
              }}
              placeholder="Новая привычка/задача… (Enter — добавить)"
              aria-label="Новая задача"
            />
            <button className="btn btnPrimary" onClick={addHabit}>
              Добавить
            </button>
          </div>

          <div className="input" style={{ padding: "10px 12px" }}>
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Поиск…"
              aria-label="Поиск"
              style={{ width: "min(220px, 46vw)" }}
            />
          </div>

          <span className="pill">Задач: {habits.length} · Отметок: {totalChecked}</span>
          <button className="btn" onClick={clearAllMarks} disabled={!habits.length}>
            Очистить отметки
          </button>
          <button className="btn" onClick={exportJson} disabled={!habits.length}>
            Экспорт JSON
          </button>
          <label className="btn" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            Импорт
            <input
              type="file"
              accept="application/json"
              style={{ display: "none" }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importJson(f);
                e.target.value = "";
              }}
            />
          </label>
          <button className="btn btnDanger" onClick={resetAll}>
            Сбросить всё
          </button>
        </div>
      </div>

      <div className="board">
        <div className="boardScroll">
          <div className="grid head">
            <div className="cell cellSticky" style={{ justifyContent: "flex-start" }}>
              <span style={{ color: "rgba(255,255,255,.78)", fontSize: 12 }}>Задача</span>
            </div>
            {days.map((d) => (
              <div
                key={d}
                className="cell"
                style={{
                  color: d === todayDay ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.65)",
                  background: d === todayDay ? "rgba(124,92,255,.16)" : undefined,
                }}
                title={d === todayDay ? "Сегодня" : ""}
              >
                {d}
              </div>
            ))}
          </div>

          {visibleHabits.length === 0 ? (
            <div style={{ padding: 18, color: "rgba(255,255,255,.7)" }}>
              Ничего не найдено. Попробуй убрать фильтр или добавь новую задачу.
            </div>
          ) : (
            visibleHabits.map((h) => {
              const done = Object.values(h.marks || {}).filter(Boolean).length;
              return (
                <div key={h.id} className="grid row">
                  <div className="cell cellSticky">
                    <div className="habitName">
                      <div className="name">{h.name}</div>
                      <div className="meta">
                        {done}/{DAYS_IN_MARCH} · {Math.round((done / DAYS_IN_MARCH) * 100)}%
                      </div>
                    </div>
                    <button className="iconBtn" onClick={() => removeHabit(h.id)} title="Удалить задачу">
                      ✕
                    </button>
                  </div>

                  {days.map((d) => {
                    const on = !!h.marks?.[String(d)];
                    return (
                      <div key={d} className="cell">
                        <div
                          className={"tick" + (on ? " on" : "")}
                          role="checkbox"
                          aria-checked={on}
                          tabIndex={0}
                          onClick={() => toggleMark(h.id, d)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              toggleMark(h.id, d);
                            }
                          }}
                          title={on ? "Снять отметку" : "Отметить"}
                        >
                          {on ? "✓" : ""}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        <div className="footer">
          <div>
            Подсказка: можно прокручивать таблицу горизонтально. Сегодня подсвечивается только если сейчас март.
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <span className="pill">Хранилище: localStorage</span>
            <span className="pill">Месяц: март · Дней: {DAYS_IN_MARCH}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<MarchHabitTracker />);

