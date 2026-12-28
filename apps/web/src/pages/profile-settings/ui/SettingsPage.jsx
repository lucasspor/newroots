import React, { useState } from "react";
import { WorkspaceFrame } from "../../../widgets/workspace-layout/index.js";

export function SettingsPage({ navigate, profilePhoto, onPhotoChange }) {
  const [saved, setSaved] = useState(false);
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
                <img src={profilePhoto} alt="Foto de Marina Costa" />
              ) : (
                "M"
              )}
            </span>
            <div>
              <span className="section-kicker">PERFIL PESSOAL</span>
              <h2>Marina Costa</h2>
              <p>Essa foto também identifica suas candidaturas no mapa.</p>
            </div>
          </div>
          <form
            className="product-form"
            onSubmit={(event) => {
              event.preventDefault();
              setSaved(true);
            }}
          >
            <label>
              Foto do perfil
              <input
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) onPhotoChange(URL.createObjectURL(file));
                }}
              />
            </label>
            <div className="form-grid">
              <label>
                Nome
                <input defaultValue="Marina Costa" />
              </label>
              <label>
                E-mail
                <input type="email" defaultValue="marina@email.com" />
              </label>
              <label>
                Cidade atual
                <input defaultValue="São Paulo" />
              </label>
              <label>
                Cidade de destino
                <input defaultValue="Curitiba" />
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
                  Receber avisos quando novas vagas forem compartilhadas
                </small>
              </span>
              <input type="checkbox" defaultChecked />
            </label>
            <div className="form-actions">
              <span className="inline-message success-text" role="status">
                {saved ? "Preferências salvas nesta sessão." : ""}
              </span>
              <button className="add-application" type="submit">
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
            onClick={() => navigate("/")}
          >
            Sair da conta <span>→</span>
          </button>
        </aside>
      </div>
    </WorkspaceFrame>
  );
}
