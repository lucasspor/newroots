import { Security } from "../../../features/account/Security.jsx";
import "./profile.css";
import { Account } from "../../../features/account/index.jsx";
import { useUser } from "../../../entities/session/index.js";
import { api, useAction } from "../../../shared/api/index.js";
import React, { useState } from "react";
import { WorkspaceFrame } from "../../../widgets/workspace-layout/index.js";

async function avatar(file) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw Error("Escolha uma imagem PNG, JPEG ou WebP.");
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
  const [tags, setTags] = useState(user.tags || []);
  const [tag, setTag] = useState("");
  const [name, setName] = useState(user.name);
  const [nickname, setNickname] = useState(user.nickname?.slice(1) || "");
  function addTag() {
    const label = tag.trim();
    if (!label) return tags;
    if (
      tags.length >= 5 ||
      tags.some((item) => item.toLowerCase() === label.toLowerCase())
    ) {
      setMessage("Use até cinco tags diferentes.");
      return null;
    }
    const next = [...tags, label];
    setTags(next);
    setTag("");
    setMessage("");
    return next;
  }
  const [profilePhoto, setPhoto] = useState(user.photo);
  const { message, setMessage, pending, run } = useAction();
  function save(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next = addTag();
    if (!next) return;
    run(async () => {
      await write("/auth/me", "PATCH", {
        name,
        nickname,
        tags: next,
        city: data.get("city"),
        destination: data.get("destination"),
        notifications: data.has("notifications"),
        photo: profilePhoto,
      });
      setNickname(nickname.toLowerCase());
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
                name[0]?.toUpperCase()
              )}
            </span>
            <div>
              <span className="section-kicker">PERFIL PESSOAL</span>
              <h2>{name || "Seu nome"}</h2>
              {nickname && <strong>@{nickname.toLowerCase()}</strong>}
              <p>Essa foto também identifica suas candidaturas no mapa.</p>
            </div>
          </div>
          <form className="product-form" onSubmit={save}>
            <label className="photo-picker">
              {profilePhoto
                ? "Trocar foto do perfil"
                : "Adicionar foto do perfil"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) run(async () => setPhoto(await avatar(file)));
                }}
              />
            </label>
            {profilePhoto && (
              <button
                type="button"
                className="secondary-action"
                onClick={(e) => {
                  setPhoto("");
                  e.currentTarget.form.querySelector("[type=file]").value = "";
                }}
              >
                Remover foto
              </button>
            )}
            <div className="form-grid">
              <label>
                Nome
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  name="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label>
                Nickname
                <div className="nickname-input">
                  <span>@</span>
                  <input
                    name="nickname"
                    required={!user.email}
                    placeholder="seu_nome"
                    value={nickname}
                    onChange={(e) =>
                      setNickname(e.target.value.replace(/^@/, ""))
                    }
                    pattern="[a-zA-Z0-9_]{3,24}"
                    maxLength={24}
                    title="3 a 24 letras sem acentos, números ou sublinhado"
                  />
                </div>
              </label>
              {user.email && (
                <label>
                  E-mail
                  <input type="email" value={user.email} readOnly />
                </label>
              )}
              <label>
                Cidade atual
                <input name="city" defaultValue={user.city} />
              </label>
              <label>
                Cidade de destino
                <input name="destination" defaultValue={user.destination} />
              </label>
            </div>
            <section className="profile-tags">
              <label htmlFor="new-tag">Sobre mim · {tags.length}/5 tags</label>
              <small>
                Seu nome, foto, @ e tags aparecem nos seus grupos. Evite dados
                pessoais sensíveis.
              </small>
              <div className="chips">
                {tags.map((item) => (
                  <button
                    type="button"
                    key={item}
                    aria-label={"Remover " + item}
                    onClick={() => setTags(tags.filter((t) => t !== item))}
                  >
                    {item} ×
                  </button>
                ))}
              </div>
              {tags.length < 5 && (
                <div className="tag-entry">
                  <input
                    id="new-tag"
                    placeholder="Ex. Gosto de design"
                    maxLength={40}
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="secondary-action"
                    onClick={addTag}
                  >
                    Adicionar
                  </button>
                </div>
              )}
            </section>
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
          <Security user={user} />
          <Account user={user} groups={groups} onLogout={onLogout} />
        </aside>
      </div>
    </WorkspaceFrame>
  );
}
