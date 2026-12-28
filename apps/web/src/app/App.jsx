import React, { useEffect, useState } from "react";
import { getCurrentPage, getCurrentId } from "./routes.js";
import { usePersistentState } from "./usePersistentState.js";
import { initialApplications } from "../entities/application/index.js";
import { initialGroups } from "../entities/group/index.js";
import { LoginPage } from "../pages/login/index.js";
import { SignupPage } from "../pages/sign-up/index.js";
import { RecoveryPage } from "../pages/forgot-password/index.js";
import { DashboardPage } from "../pages/dashboard/index.js";
import {
  ApplicationsPage,
  NewApplicationPage,
  ApplicationDetailPage,
} from "../pages/applications/index.js";
import { JourneyPage } from "../pages/journey/index.js";
import { GroupsPage, GroupDetailPage } from "../pages/groups/index.js";
import { SettingsPage } from "../pages/profile-settings/index.js";

export default function App() {
  const [page, setPage] = useState(getCurrentPage);
  const [applications, setApplications] = usePersistentState(
    "applications",
    initialApplications,
  );
  const [groups, setGroups] = usePersistentState("groups", initialGroups);
  const [profilePhoto, setProfilePhoto] = useState("");
  useEffect(() => {
    const onPopState = () => setPage(getCurrentPage());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  const navigate = (path) => {
    if (window.location.pathname !== path)
      window.history.pushState({}, "", path);
    setPage(getCurrentPage());
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  useEffect(() => {
    document.title = page === "signup" ? "Criar conta | Newroots" : "Newroots";
  }, [page]);

  if (page === "signup") return <SignupPage navigate={navigate} />;
  if (page === "recovery") return <RecoveryPage navigate={navigate} />;
  if (page === "dashboard")
    return (
      <DashboardPage
        navigate={navigate}
        applications={applications}
        groups={groups}
        profilePhoto={profilePhoto}
      />
    );
  if (page === "applications")
    return <ApplicationsPage applications={applications} navigate={navigate} />;
  if (page === "applicationNew")
    return (
      <NewApplicationPage
        navigate={navigate}
        onCreate={(application) =>
          setApplications((current) => [application, ...current])
        }
      />
    );
  if (page === "applicationDetail")
    return (
      <ApplicationDetailPage
        key={getCurrentId()}
        application={applications.find((item) => item.id === getCurrentId())}
        navigate={navigate}
        onUpdate={(id, changes) =>
          setApplications((current) =>
            current.map((item) =>
              item.id === id ? { ...item, ...changes } : item,
            ),
          )
        }
      />
    );
  if (page === "journey") return <JourneyPage navigate={navigate} />;
  if (page === "groups")
    return (
      <GroupsPage
        groups={groups}
        navigate={navigate}
        onCreate={(group) => setGroups((current) => [group, ...current])}
      />
    );
  if (page === "groupDetail")
    return (
      <GroupDetailPage
        group={groups.find((item) => item.id === getCurrentId())}
        navigate={navigate}
      />
    );
  if (page === "settings")
    return (
      <SettingsPage
        navigate={navigate}
        profilePhoto={profilePhoto}
        onPhotoChange={setProfilePhoto}
      />
    );
  return <LoginPage navigate={navigate} />;
}
