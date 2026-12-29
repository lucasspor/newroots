import React, { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { api, useAction } from "../../../shared/api/index.js";
import { useUser } from "../../../entities/session/index.js";
import { inviteUrl } from "../../../entities/group/invite.js";

const labels = {
  owner: "Responsável",
  admin: "Administrador",
  member: "Membro",
};
export function Members({ group, navigate, write }) {
  const user = useUser();
  const { message, setMessage, pending, run } = useAction();
  const [leaving, setLeaving] = useState(false);
  const owner = group.role === "owner";
  const solo = owner && group.members === 1;
  const path = "/groups/" + group.id;
  function action(route, method, data, success) {
    run(async () => {
      await write(path + route, method, data);
      setMessage(success);
    });
  }
  function leave(e) {
    e.preventDefault();
    const successorId = new FormData(e.currentTarget).get("successorId");
    run(async () => {
      await write(
        path + "/leave",
        "POST",
        solo ? { close: true } : successorId ? { successorId } : {},
      );
      navigate("/grupos", true);
    });
  }
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Convite copiado.");
    } catch {
      setMessage("Selecione o convite no campo e copie manualmente.");
    }
  }
  return (
    <aside className="dash-card members-card group-controls">
      <span className="section-kicker">PESSOAS</span>
      <h2>No plano com você</h2>
      {group.people.map((person) => (
        <div className="group-person" key={person.id}>
          <div className="member-row">
            <span className="group-avatar g-a">
              {person.photo ? (
                <img alt="" src={person.photo} />
              ) : (
                person.name[0]
              )}
            </span>
            <span>
              <strong>
                {person.name}
                {user.id === person.id ? " (você)" : ""}
              </strong>
              {person.nickname && <small>{person.nickname}</small>}
              <small>
                {labels[person.role]} · {person.applications} vagas ·{" "}
                {person.responses} respostas
              </small>
            </span>
          </div>
          {!!person.tags?.length && (
            <div className="chips">
              {person.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          )}
          {owner && person.id !== user.id && (
            <details>
              <summary>Gerenciar {person.name}</summary>
              <div className="group-buttons">
                <button
                  className="secondary-action"
                  disabled={pending}
                  onClick={() =>
                    action(
                      "/members/" + person.id,
                      "PATCH",
                      { role: person.role === "admin" ? "member" : "admin" },
                      "Permissão atualizada.",
                    )
                  }
                >
                  {person.role === "admin"
                    ? "Tornar membro"
                    : "Tornar administrador"}
                </button>
                <button
                  className="secondary-action"
                  disabled={pending}
                  onClick={() => {
                    if (
                      confirm(
                        "Remover " +
                          person.name +
                          "? As vagas dessa pessoa ficarão privadas e o convite atual será invalidado.",
                      )
                    )
                      action(
                        "/members/" + person.id,
                        "DELETE",
                        {},
                        "Membro removido. Convite renovado.",
                      );
                  }}
                >
                  Remover
                </button>
              </div>
              <small>
                Administradores podem alterar o destino e gerenciar convites.
              </small>
            </details>
          )}
        </div>
      ))}
      {group.inviteCode && (
        <>
          <form
            className="product-form group-block"
            onSubmit={(e) => {
              e.preventDefault();
              action(
                "",
                "PATCH",
                { city: new FormData(e.currentTarget).get("city") },
                "Destino salvo.",
              );
            }}
          >
            <label>
              Destino do grupo
              <input
                key={group.city}
                name="city"
                required
                maxLength={120}
                defaultValue={group.city}
              />
            </label>
            <button disabled={pending} className="secondary-action">
              Salvar destino
            </button>
          </form>
          <div className="product-form group-block">
            <label>
              Código do convite
              <input
                readOnly
                onFocus={(e) => e.target.select()}
                value={group.inviteCode}
              />
            </label>
            <label>
              Link do convite
              <input
                readOnly
                onFocus={(e) => e.target.select()}
                value={inviteUrl(group.inviteCode)}
              />
            </label>
            <div className="group-buttons">
              <button
                className="add-application"
                onClick={() => copy(inviteUrl(group.inviteCode))}
              >
                Copiar link
              </button>
              <button
                className="secondary-action"
                onClick={() => copy(group.inviteCode)}
              >
                Copiar código
              </button>
              <button
                className="secondary-action"
                disabled={pending}
                onClick={() => {
                  if (confirm("Invalidar o link e o código atuais?"))
                    action("/invite", "POST", {}, "Novo convite gerado.");
                }}
              >
                Renovar convite
              </button>
            </div>
          </div>
        </>
      )}
      <p role="status">{message}</p>
      {!leaving ? (
        <button className="outline-action" onClick={() => setLeaving(true)}>
          Sair do grupo
        </button>
      ) : (
        <form className="product-form group-block" onSubmit={leave}>
          <small>
            {solo
              ? "Você é a única pessoa neste grupo. Ele e seu histórico serão excluídos."
              : "Ao sair, você perde acesso ao grupo e o convite atual será invalidado."}{" "}
            Suas candidaturas serão mantidas como privadas.
          </small>
          {owner && !solo && (
            <label>
              Novo responsável
              <select name="successorId" required defaultValue="">
                <option value="">Escolha um membro</option>
                {group.people
                  .filter((p) => p.id !== user.id)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <div className="group-buttons">
            <button
              className="secondary-action"
              type="button"
              disabled={pending}
              onClick={() => setLeaving(false)}
            >
              Cancelar
            </button>
            <button
              className="add-application leave-confirm"
              disabled={pending}
            >
              {solo
                ? "Encerrar grupo"
                : owner
                  ? "Transferir e sair"
                  : "Confirmar saída"}
            </button>
          </div>
        </form>
      )}
    </aside>
  );
}

const dates = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});
function description(item) {
  const person = item.target || "uma conta excluída";
  const job = item.role + " · " + item.company;
  return {
    created: "criou o grupo",
    joined: "entrou no grupo",
    left: "saiu do grupo",
    promoted: "tornou " + person + " administrador",
    demoted: "alterou o acesso de " + person + " para membro",
    transferred: "transferiu a responsabilidade para " + person,
    removed: "removeu " + person + " do grupo",
    destination: "alterou o destino para " + item.detail,
    renewed: "renovou o convite",
    shared: "compartilhou " + job,
    status: "atualizou " + job + " para “" + item.detail + "”",
  }[item.event];
}
export function Activity({ group }) {
  const user = useUser();
  const query = useInfiniteQuery({
    queryKey: ["workspace", user.id, "group-activity", group.id],
    initialPageParam: null,
    queryFn: ({ pageParam, signal }) =>
      api(
        "/groups/" +
          group.id +
          "/activity" +
          (pageParam ? "?before=" + pageParam : ""),
        "GET",
        undefined,
        signal,
      ),
    getNextPageParam: (page) => page.next,
    gcTime: 0,
  });
  const items = query.data?.pages.flatMap((page) => page.items) || [];
  return (
    <section className="group-block group-activity">
      <h2>Histórico do grupo</h2>
      {query.isPending ? (
        <p>Carregando atividades…</p>
      ) : query.isError ? (
        <button className="secondary-action" onClick={() => query.refetch()}>
          Tentar novamente
        </button>
      ) : !items.length ? (
        <p>As próximas atividades aparecerão aqui.</p>
      ) : (
        <>
          <ol>
            {items.map((item) => (
              <li key={item.id}>
                <span>
                  <strong>{item.actor || "Conta excluída"}</strong>{" "}
                  {description(item)}
                </span>
                <time dateTime={item.recordedAt}>
                  {dates.format(new Date(item.recordedAt))}
                </time>
              </li>
            ))}
          </ol>
          {query.hasNextPage && (
            <button
              disabled={query.isFetching}
              className="secondary-action"
              onClick={() => query.fetchNextPage()}
            >
              Mostrar mais
            </button>
          )}
        </>
      )}
    </section>
  );
}
