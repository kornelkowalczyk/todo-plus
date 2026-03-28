import React, { useMemo, useState } from "react";
import { gql } from "@apollo/client";
import { useMutation, useQuery } from "@apollo/client/react";

const ME = gql`
  query Me {
    me {
      id
      email
    }
  }
`;

const REGISTER = gql`
  mutation Register($email: String!, $password: String!) {
    register(email: $email, password: $password) {
      token
    }
  }
`;

const LOGIN = gql`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      token
    }
  }
`;

const GET = gql`
  query Get($tag: String) {
    tasks(tag: $tag) {
      id
      title
      done
      tag
      createdAt
    }
    tags
  }
`;

const ADD = gql`
  mutation Add($title: String!, $tag: String) {
    addTask(title: $title, tag: $tag) {
      id
      title
      done
      tag
      createdAt
    }
  }
`;

const TOGGLE = gql`
  mutation Toggle($id: ID!) {
    toggleTask(id: $id) {
      id
      done
    }
  }
`;

const DEL = gql`
  mutation Del($id: ID!) {
    deleteTask(id: $id)
  }
`;

type Mode = "login" | "register";

type Task = {
  id: string;
  title: string;
  done: boolean;
  tag?: string | null;
  createdAt: string;
};

export default function App() {
  const [mode, setMode] = useState<Mode>("login");
  const [authOpen, setAuthOpen] = useState(false);

  const meQuery = useQuery(ME, { fetchPolicy: "cache-and-network" });
  const me = meQuery.data?.me ?? null;
  const isAuthed = Boolean(me);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const tasksQuery = useQuery(GET, {
    skip: !isAuthed,
    variables: { tag: undefined as string | undefined },
  });

  const [activeTag, setActiveTag] = useState<string | null>(null);
  // kiedy zmieni się tag, dociągnij taski
  React.useEffect(() => {
    if (!isAuthed) return;
    tasksQuery.refetch({ tag: activeTag ?? undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTag, isAuthed]);

  const [title, setTitle] = useState("");
  const [tag, setTag] = useState("");

  const [registerMut, registerState] = useMutation(REGISTER, {
    onCompleted: (res) => {
      localStorage.setItem("token", res.register.token);
      setAuthOpen(false);
      meQuery.refetch();
    },
  });

  const [loginMut, loginState] = useMutation(LOGIN, {
    onCompleted: (res) => {
      localStorage.setItem("token", res.login.token);
      setAuthOpen(false);
      meQuery.refetch();
    },
  });

  const [addTask] = useMutation(ADD, {
    onCompleted: () => tasksQuery.refetch({ tag: activeTag ?? undefined }),
  });
  const [toggleTask] = useMutation(TOGGLE, {
    onCompleted: () => tasksQuery.refetch({ tag: activeTag ?? undefined }),
  });
  const [deleteTask] = useMutation(DEL, {
    onCompleted: () => tasksQuery.refetch({ tag: activeTag ?? undefined }),
  });

  const tags = useMemo(() => (tasksQuery.data?.tags ?? []) as string[], [tasksQuery.data]);
  const tasks = useMemo(() => (tasksQuery.data?.tasks ?? []) as Task[], [tasksQuery.data]);

  function logout() {
    localStorage.removeItem("token");
    setActiveTag(null);
    setTitle("");
    setTag("");
    meQuery.refetch();
  }

  async function onAuthSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const e1 = email.trim().toLowerCase();
    if (!e1 || !password) return;

    if (mode === "register") {
      await registerMut({ variables: { email: e1, password } });
    } else {
      await loginMut({ variables: { email: e1, password } });
    }
  }

  async function onAddTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim()) return;
    await addTask({
      variables: { title: title.trim(), tag: tag.trim() || null },
    });
    setTitle("");
    setTag("");
  }

  // UI styles (prosto, bez Tailwinda)
  const shell: React.CSSProperties = { minHeight: "100vh", background: "#0b1220", color: "white" };
  const container: React.CSSProperties = { maxWidth: 860, margin: "0 auto", padding: 20 };
  const card: React.CSSProperties = { background: "#111a2e", borderRadius: 18, padding: 14 };
  const input: React.CSSProperties = {
    padding: 10,
    borderRadius: 12,
    border: "1px solid #26324f",
    background: "#0b1220",
    color: "white",
    outline: "none",
  };
  const btn: React.CSSProperties = {
    padding: "10px 14px",
    borderRadius: 12,
    border: 0,
    background: "#6366f1",
    color: "white",
    fontWeight: 800,
    cursor: "pointer",
  };
  const btnGhost: React.CSSProperties = {
    padding: "8px 12px",
    borderRadius: 12,
    border: "1px solid #26324f",
    background: "transparent",
    color: "white",
    cursor: "pointer",
  };
  const chip = (active: boolean): React.CSSProperties => ({
    padding: "6px 10px",
    borderRadius: 999,
    border: 0,
    background: active ? "#6366f1" : "#1b2641",
    color: "white",
    cursor: "pointer",
  });

  return (
      <div style={shell}>
        {/* TOPBAR */}
        <div style={{ borderBottom: "1px solid #1f2a44", background: "#0b1220" }}>
          <div style={{ ...container, display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ fontWeight: 900, fontSize: 18 }}>Todo+</div>

            <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>
              {meQuery.loading ? (
                  <span style={{ color: "#94a3b8" }}>Ładowanie…</span>
              ) : isAuthed ? (
                  <>
                <span style={{ color: "#cbd5e1" }}>
                  Zalogowano: <b>{me.email}</b>
                </span>
                    <button style={btnGhost} onClick={logout}>
                      Wyloguj
                    </button>
                  </>
              ) : (
                  <>
                    <button
                        style={btnGhost}
                        onClick={() => {
                          setMode("login");
                          setAuthOpen(true);
                        }}
                    >
                      Zaloguj
                    </button>
                    <button
                        style={btn}
                        onClick={() => {
                          setMode("register");
                          setAuthOpen(true);
                        }}
                    >
                      Zarejestruj
                    </button>
                  </>
              )}
            </div>
          </div>
        </div>

        <div style={{ ...container, display: "grid", gap: 14 }}>
          {/* AUTH PANEL */}
          {!isAuthed && authOpen && (
              <div style={card}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <b>{mode === "login" ? "Logowanie" : "Rejestracja"}</b>
                  <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                    <button
                        style={chip(mode === "login")}
                        onClick={() => setMode("login")}
                        type="button"
                    >
                      Zaloguj
                    </button>
                    <button
                        style={chip(mode === "register")}
                        onClick={() => setMode("register")}
                        type="button"
                    >
                      Zarejestruj
                    </button>
                    <button style={btnGhost} onClick={() => setAuthOpen(false)} type="button">
                      Zamknij
                    </button>
                  </div>
                </div>

                <form onSubmit={onAuthSubmit} style={{ display: "grid", gap: 10 }}>
                  <input
                      style={input}
                      placeholder="Email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                  />
                  <input
                      style={input}
                      placeholder="Hasło"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                  />

                  {(loginState.error || registerState.error) && (
                      <div style={{ color: "#fca5a5" }}>
                        {loginState.error?.message || registerState.error?.message}
                      </div>
                  )}

                  <button style={btn} disabled={loginState.loading || registerState.loading}>
                    {mode === "login" ? "Zaloguj" : "Załóż konto"}
                  </button>
                </form>
              </div>
          )}

          {/* TODO (tylko po zalogowaniu) */}
          {isAuthed ? (
              <>
                <div style={{ ...card, display: "grid", gap: 10 }}>
                  <b>Dodaj zadanie</b>
                  <form onSubmit={onAddTask} style={{ display: "grid", gap: 10 }}>
                    <input
                        style={input}
                        placeholder="Task title…"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                    />
                    <input
                        style={input}
                        placeholder="Tag (optional)…"
                        value={tag}
                        onChange={(e) => setTag(e.target.value)}
                    />
                    <button style={btn}>Add task</button>
                  </form>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button style={chip(activeTag === null)} onClick={() => setActiveTag(null)}>
                    All
                  </button>
                  {tags.map((t) => (
                      <button key={t} style={chip(activeTag === t)} onClick={() => setActiveTag(t)}>
                        #{t}
                      </button>
                  ))}
                </div>

                {tasksQuery.loading && <div style={{ color: "#94a3b8" }}>Ładowanie zadań…</div>}
                {tasksQuery.error && (
                    <div style={{ color: "#fca5a5" }}>Error: {tasksQuery.error.message}</div>
                )}

                <div style={{ display: "grid", gap: 8 }}>
                  {!tasksQuery.loading && tasks.length === 0 ? (
                      <div style={{ ...card, color: "#cbd5e1" }}>
                        No tasks yet — add the first one 👆
                      </div>
                  ) : (
                      tasks.map((t) => (
                          <div key={t.id} style={{ ...card, display: "flex", alignItems: "center", gap: 10 }}>
                            <input
                                type="checkbox"
                                checked={t.done}
                                onChange={() => toggleTask({ variables: { id: t.id } })}
                            />
                            <div style={{ flex: 1 }}>
                              <div style={{ textDecoration: t.done ? "line-through" : "none", color: t.done ? "#94a3b8" : "white" }}>
                                {t.title}
                              </div>
                              {t.tag && <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>#{t.tag}</div>}
                            </div>
                            <button style={btnGhost} onClick={() => deleteTask({ variables: { id: t.id } })}>
                              Delete
                            </button>
                          </div>
                      ))
                  )}
                </div>
              </>
          ) : (
              <div style={{ ...card, color: "#cbd5e1" }}>
                Nie jesteś zalogowany. Kliknij <b>Zaloguj</b> lub <b>Zarejestruj</b> u góry.
              </div>
          )}
        </div>
      </div>
  );
}