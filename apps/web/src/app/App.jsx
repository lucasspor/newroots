import { invitation } from "../entities/group/invite.js";
import React, { useEffect, useState } from "react";
import { getCurrentPage, getCurrentId } from "./routes.js";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { api } from "../shared/api/index.js";
import { SessionContext } from "../entities/session/index.js";
import { statusTone } from "../entities/application/index.js";
import { LoginPage } from "../pages/login/index.js";
import { SignupPage } from "../pages/sign-up/index.js";
import { RecoveryPage } from "../pages/forgot-password/index.js";
import { JourneyPage } from "../pages/journey/index.js";
import { GroupsPage, GroupDetailPage } from "../pages/groups/index.js";
const SettingsPage = React.lazy(async () => ({
  default: (await import("../pages/profile-settings/index.js")).SettingsPage,
}));

const DashboardPage = React.lazy(async () => ({
  default: (await import("../pages/dashboard/index.js")).DashboardPage,
}));
function applicationPage(name) {
  return React.lazy(async () => ({
    default: (await import("../pages/applications/index.js"))[name],
  }));
}
const ApplicationsPage = applicationPage("ApplicationsPage");
const NewApplicationPage = applicationPage("NewApplicationPage");
const ApplicationDetailPage = applicationPage("ApplicationDetailPage");

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchInterval: 60000 } },
});
export default function App() {
  return (
    <QueryClientProvider client={client}>
      <React.Suspense fallback={<Feedback />}>
        <Router />
      </React.Suspense>
    </QueryClientProvider>
  );
}
function Feedback({ retry }) {
  return (
    <main className="empty-state" role="status">
      {retry ? (
        <>
          <p>Não foi possível carregar seus dados.</p>
          <button className="add-application" onClick={() => retry()}>
            Tentar novamente
          </button>
        </>
      ) : (
        "Carregando…"
      )}
    </main>
  );
}

function Router() {
  const session = useQuery({
    queryKey: ["session"],
    refetchOnWindowFocus: getCurrentPage() !== "signup",
    refetchOnReconnect: getCurrentPage() !== "signup",
    refetchInterval: getCurrentPage() === "signup" ? false : 60000,
    queryFn: ({ signal }) => api("/auth/me", "GET", undefined, signal),
  });
  const [path, setPath] = useState(
    location.pathname + location.search + location.hash,
  );
  const page = getCurrentPage();
  const invite = invitation(location.hash);
  const home = invite ? "/grupos" + location.hash : "/inicio";
  const user = session.data;

  const isPublic = ["login", "signup", "recovery"].includes(page);
  function navigate(target, replace = false) {
    if (invite && !user && ["/", "/criar-conta"].includes(target))
      target += location.hash;
    if (location.pathname + location.search + location.hash !== target)
      history[replace ? "replaceState" : "pushState"]({}, "", target);
    setPath(location.pathname + location.search + location.hash);
    window.scrollTo(0, 0);
  }
  function changeSession(account) {
    client.cancelQueries();
    client.removeQueries({ queryKey: ["workspace"] });
    client.setQueryData(["session"], account);
    navigate(account ? home : "/", true);
  }
  useEffect(() => {
    const back = () =>
      setPath(location.pathname + location.search + location.hash);
    const expire = () => changeSession(null);
    window.addEventListener("popstate", back);
    window.addEventListener("hashchange", back);
    window.addEventListener("session-ended", expire);
    return () => {
      window.removeEventListener("popstate", back);
      window.removeEventListener("hashchange", back);
      window.removeEventListener("session-ended", expire);
    };
  }, []);
  useEffect(() => {
    if (user === undefined) return;
    if (user && isPublic) navigate(home, true);
    if (!user && !isPublic) navigate("/", true);
    if (!user) client.removeQueries({ queryKey: ["workspace"] });
    document.title = page === "signup" ? "Criar conta | Newroots" : "Newroots";
  }, [path, user]);

  if (session.isError) return <Feedback retry={session.refetch} />;
  if (session.isPending || Boolean(user) === isPublic) return <Feedback />;
  if (!user) {
    const props = { navigate, onAuth: changeSession };
    if (page === "signup") return <SignupPage {...props} />;
    if (page === "recovery") return <RecoveryPage navigate={navigate} />;
    return <LoginPage {...props} />;
  }
  return (
    <SessionContext.Provider value={user}>
      <Workspace
        key={user.id}
        user={user}
        page={page}
        navigate={navigate}
        onLogout={() => changeSession(null)}
      />
    </SessionContext.Provider>
  );
}

async function loadWorkspace(signal) {
  const [groups, rows] = await Promise.all(
    ["/groups", "/applications?scope=visible"].map((path) =>
      api(path, "GET", undefined, signal),
    ),
  );
  const people = new Map(groups.flatMap((g) => g.people.map((p) => [p.id, p])));
  const applications = rows.map((item) => ({
    ...item,
    tone: statusTone(item.status),
    initials: item.company[0].toUpperCase(),
    ownerInitials: item.ownerName[0].toUpperCase(),
    ownerPhoto: people.get(item.ownerId)?.photo,
    date: new Date(item.createdAt).toLocaleDateString("pt-BR"),
  }));
  return { groups, applications };
}

function Workspace({ page, user, navigate, onLogout }) {
  const queryKey = ["workspace", user.id];
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => loadWorkspace(signal),
  });
  useEffect(() => {
    client.invalidateQueries({ queryKey });
  }, [page]);
  async function write(path, method, body) {
    const result = await api(path, method, body);
    if (path === "/auth/me") client.setQueryData(["session"], result);
    await client.invalidateQueries({
      queryKey,
      exact:
        path.endsWith("/leave") ||
        (method === "DELETE" && path.startsWith("/applications/")),
    });
    return result;
  }
  if (query.isError) return <Feedback retry={query.refetch} />;
  if (query.isPending) return <Feedback />;
  const { applications, groups } = query.data;
  const own = applications.filter((a) => a.ownerId === user.id);
  const id = getCurrentId();
  const props = { navigate, groups, write };
  switch (page) {
    case "dashboard":
      return (
        <DashboardPage
          {...props}
          applications={applications}
          profilePhoto={user.photo}
        />
      );
    case "applications":
      return <ApplicationsPage navigate={navigate} applications={own} />;
    case "applicationNew":
      return <NewApplicationPage {...props} />;
    case "applicationDetail": {
      const job = applications.find((a) => a.id === id);
      return (
        <ApplicationDetailPage
          key={job?.ownerId === user.id ? id : JSON.stringify(job)}
          {...props}
          application={job}
        />
      );
    }
    case "groups":
      return (
        <GroupsPage
          key={location.hash}
          {...props}
          invite={invitation(location.hash)}
        />
      );
    case "groupDetail":
      return (
        <GroupDetailPage
          key={id}
          write={write}
          navigate={navigate}
          group={groups.find((g) => g.id === id)}
          applications={applications.filter((a) => a.groupId === id)}
        />
      );
    case "journey":
      return (
        <JourneyPage navigate={navigate} applications={own} groups={groups} />
      );
    case "settings":
      return <SettingsPage {...props} onLogout={onLogout} />;
  }
}
