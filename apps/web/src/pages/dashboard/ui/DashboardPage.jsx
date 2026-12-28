import { useUser } from "../../../entities/session/index.js";
import React, { useState } from "react";
import { DestinationMap } from "../../../widgets/destination-map/index.js";
import { GroupCarousel } from "../../../widgets/group-carousel/index.js";
import { ResponseChart } from "../../../widgets/response-chart/index.js";
import { WorkspaceFrame } from "../../../widgets/workspace-layout/index.js";

export function DashboardPage({
  navigate,
  applications,
  groups,
  profilePhoto,
}) {
  const user = useUser();
  const [groupIndex, setGroupIndex] = useState(0);
  const activeGroup = groups.length ? groups[groupIndex % groups.length] : null;
  const showPreviousGroup = () => {
    setGroupIndex(
      (currentIndex) => (currentIndex - 1 + groups.length) % groups.length,
    );
  };
  const showNextGroup = () => {
    setGroupIndex((currentIndex) => (currentIndex + 1) % groups.length);
  };

  return (
    <WorkspaceFrame
      active="dashboard"
      title={`Olá, ${user.name.split(" ")[0]} ✳`}
      eyebrow="SEU DESTINO, EM MOVIMENTO"
      description="Acompanhe as oportunidades e as respostas do seu grupo."
      navigate={navigate}
      action={
        <button
          className="add-application"
          type="button"
          onClick={() => navigate("/candidaturas/nova")}
        >
          <span>＋</span> Adicionar candidatura
        </button>
      }
    >
      <div className="home-feature-grid">
        <DestinationMap
          key={(activeGroup?.id || "") + activeGroup?.city + user.destination}
          userId={user.id}
          destination={activeGroup?.city || user.destination}
          applications={applications.filter(
            (a) => a.ownerId === user.id || a.groupId === activeGroup?.id,
          )}
          navigate={navigate}
          profilePhoto={profilePhoto}
        />
        <div className="home-side-stack">
          <GroupCarousel
            group={activeGroup}
            groupIndex={groupIndex}
            groupCount={groups.length}
            navigate={navigate}
            onPrevious={showPreviousGroup}
            onNext={showNextGroup}
          />
          <ResponseChart
            group={activeGroup}
            user={user}
            applications={applications}
            navigate={navigate}
          />
        </div>
      </div>
    </WorkspaceFrame>
  );
}
