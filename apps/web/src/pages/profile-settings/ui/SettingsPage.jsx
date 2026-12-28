import { Account } from "../../../features/account/index.jsx";
import { useUser } from "../../../entities/session/index.js";
import { api, useAction } from "../../../shared/api/index.js";
import React, { useState } from "react";
import { WorkspaceFrame } from "../../../widgets/workspace-layout/index.js";

async function avatar(file) {
  if (file.size > 8 * 1024 * 1024) throw Error("Escolha uma foto de até 8 MB.");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw Error("Escolha uma imagem válida.");
  });
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 144;
  const size = Math.min(bitmap.width, bitmap.height);
  canvas
    .getContext("2d")
    .drawImage(
      bitmap,
      (bitmap.width - size) / 2,
      (bitmap.height - size) / 2,
      size,
      size,
      0,
      0,
      144,
      144,
    );
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}
export function SettingsPage({ navigate, write, onLogout, groups }) {
  const user = useUser();
  const [profilePhoto, setPhoto] = useState(user.photo);
  const { message, setMessage, pending, run } = useAction();
  function save(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    run(async () => {
      await write("/auth/me", "PATCH", {
        name: data.get("name"),
        city: data.get("city"),
        destination: data.get("destination"),
        notifications: data.has("notifications"),
        photo: profilePhoto,
      });
      setMessage("Perfil salvo.");
    });
  }
  return (
    <WorkspaceFrame
      active=""
      title="Perfil e configurações"
      eyebrow="SUA CONTA"
      description="Atualize suas informações e preferências do Newroots."
      navigate={navigate}
    >
      <div className="settings-layout">
        <section className="dash-card form-card">
          <div className="form-card-heading">
            <span className="profile-avatar settings-avatar">
              {profilePhoto ? (
                <img src={profilePhoto} alt="Sua foto" />
              ) : (
                user.name[0]
              )}
            </span>
            <div>
              <span className="section-kicker">PERFIL PESSOAL</span>
              <h2>{user.name}</h2>
              <p>Essa foto também identifica suas candidaturas no mapa.</p>
            </div>
          </div>
          <form className="product-form" onSubmit={save}>
            <label>
              Foto do perfil
              <input
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) run(async () => setPhoto(await avatar(file)));
                }}
              />
            </label>
            <div className="form-grid">
              <label>
                Nome
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  name="name"
                  defaultValue={user.name}
                />
              </label>
              <label>
                E-mail
                <input type="email" value={user.email} readOnly />
              </label>
              <label>
                Cidade atual
                <input name="city" defaultValue={user.city} />
              </label>
              <label>
                Cidade de destino
                <input name="destination" defaultValue={user.destination} />
              </label>
            </div>
            <div className="settings-divider" />
            <span className="section-kicker">PREFERÊNCIAS</span>
            <label className="settings-preference">
              <span>
                <strong>Aparência</strong>
                <small>
                  Seguir automaticamente a configuração do dispositivo
                </small>
              </span>
              <span className="preference-value">Automática</span>
            </label>
            <label className="settings-preference">
              <span>
                <strong>Notificações de grupo</strong>
                <small>
                  Receber no sino as novas vagas compartilhadas por outros
                  membros. Os lembretes de entrevista ficam sempre ativos.
                </small>
              </span>
              <input
                name="notifications"
                type="checkbox"
                defaultChecked={user.notifications}
              />
            </label>
            <div className="form-actions">
              <span className="inline-message success-text" role="status">
                {message}
              </span>
              <button
                className="add-application"
                disabled={pending}
                type="submit"
              >
                Salvar alterações
              </button>
            </div>
          </form>
        </section>
        <aside className="dash-card settings-side">
          <span className="section-kicker">CONTA</span>
          <h2>Seu espaço, suas escolhas</h2>
          <p>
            Você pode editar seu perfil e as preferências da sua jornada quando
            quiser.
          </p>
          <button
            className="outline-action"
            type="button"
            disabled={pending}
            onClick={() =>
              run(async () => {
                await api("/auth/logout", "POST", {});
                onLogout();
              })
            }
          >
            Sair da conta <span>→</span>
          </button>
          <Account user={user} groups={groups} onLogout={onLogout} />
        </aside>
      </div>
    </WorkspaceFrame>
  );
}
