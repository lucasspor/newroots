import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { goalMetrics } from "@newroots/contracts";
import { useUser } from "../../../entities/session/index.js";
import { api, useAction } from "../../../shared/api/index.js";
import "./goals.css";

const medals = {
  applications: "Primeiras raízes",
  responses: "Portas abertas",
  interviews: "Hora de conversar",
  approvals: "Novo horizonte",
};

export function Goals({ group }) {
  const user = useUser();
  const groupId = group?.id ?? null;
  const canEdit = !group || ["admin", "owner"].includes(group.role);
  const [editing, setEditing] = useState(null);
  const query = useQuery({
    queryKey: ["workspace", user.id, "goals"],
    queryFn: ({ signal }) => api("/goals", "GET", undefined, signal),
    gcTime: 0,
  });
  const { run, message, pending, setMessage } = useAction();
  const goals = (query.data || []).filter((g) => g.groupId === groupId);
  const badges = goals.filter((g) => g.best > 0);
  function save(metric, target) {
    run(async () => {
      await api("/goals", "PUT", { groupId, metric, target });
      const { data } = await query.refetch({ throwOnError: true });
      const updated = data.find(
        (g) => g.groupId === groupId && g.metric === metric,
      );
      setEditing(null);
      setMessage(
        !target
          ? "Meta removida."
          : updated?.current >= target
            ? "Meta atingida! Confira suas conquistas."
            : "Meta salva.",
      );
    });
  }
  return (
    <section
      className="dash-card goals-panel"
      aria-label={group ? "Metas coletivas" : "Metas individuais"}
    >
      <div className="card-heading">
        <div>
          <span className="section-kicker">OBJETIVOS E CONQUISTAS</span>
          <h2>{group ? "Metas coletivas" : "Minhas metas"}</h2>
        </div>
        <span className="group-count">★ {badges.length} / 4</span>
      </div>
      <p>
        {group
          ? "Valem as vagas compartilhadas neste grupo."
          : "Valem todas as suas candidaturas, inclusive as privadas."}{" "}
        {canEdit
          ? "Defina quantas vagas quer alcançar por categoria."
          : "A administração do grupo define as metas."}
      </p>
      {query.isPending ? (
        <p>Carregando metas…</p>
      ) : query.isError ? (
        <button
          type="button"
          className="secondary-action"
          onClick={() => query.refetch()}
        >
          Tentar carregar metas novamente
        </button>
      ) : (
        <div className="goal-grid">
          {Object.entries(goalMetrics).map(([metric, label]) => {
            const goal = goals.find((g) => g.metric === metric);
            const hasTarget = Boolean(goal?.target);
            const done = hasTarget && goal.current >= goal.target;
            return (
              <article key={metric} className={done ? "goal done" : "goal"}>
                <strong>{label}</strong>
                {hasTarget ? (
                  <>
                    <span>
                      {goal.current} de {goal.target}
                      {done ? " · Atingida ✓" : ""}
                    </span>
                    <progress
                      aria-label={label}
                      value={Math.min(goal.current, goal.target)}
                      max={goal.target}
                    />
                  </>
                ) : (
                  <span>Sem meta definida</span>
                )}
                {canEdit &&
                  (editing === metric ? (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        save(
                          metric,
                          Number(event.currentTarget.elements.target.value),
                        );
                      }}
                    >
                      <label>
                        Quantidade
                        <input
                          name="target"
                          type="number"
                          required
                          min="1"
                          max="10000"
                          defaultValue={goal?.target ?? 1}
                          autoFocus
                        />
                      </label>
                      <button disabled={pending}>Salvar meta</button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => setEditing(null)}
                      >
                        Cancelar
                      </button>
                      {hasTarget && (
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => save(metric, null)}
                        >
                          Remover meta
                        </button>
                      )}
                    </form>
                  ) : (
                    <button
                      type="button"
                      aria-label={
                        (hasTarget ? "Editar meta de " : "Definir meta de ") +
                        label.toLowerCase()
                      }
                      disabled={pending}
                      onClick={() => {
                        setEditing(metric);
                        setMessage("");
                      }}
                    >
                      {hasTarget ? "Editar meta" : "Definir meta"}
                    </button>
                  ))}
              </article>
            );
          })}
        </div>
      )}
      {message && <p role="status">{message}</p>}
      <h3>Conquistas {group ? "do grupo" : "pessoais"}</h3>
      {badges.length ? (
        <ul>
          {badges.map((g) => (
            <li key={g.id}>
              <strong>★ {medals[g.metric]}</strong> · {goalMetrics[g.metric]} ·{" "}
              {g.best}{" "}
              <small>{new Date(g.earnedAt).toLocaleDateString("pt-BR")}</small>
            </li>
          ))}
        </ul>
      ) : (
        <p>Alcance uma meta para desbloquear a primeira medalha.</p>
      )}
    </section>
  );
}
