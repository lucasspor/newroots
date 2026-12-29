import React, { useState } from "react";
import { states } from "@newroots/contracts";
import { api, useAction } from "../../../shared/api/index.js";

export function LocationFields({ job = {}, editable = true, onEdit }) {
  const [point, setPoint] = useState({
    latitude: job.latitude ?? "",
    longitude: job.longitude ?? "",
  });
  const [results, setResults] = useState([]);
  const { run, pending, message, setMessage } = useAction();
  function reset() {
    setPoint({ latitude: "", longitude: "" });
    setResults([]);
    setMessage("");
  }
  function search(event) {
    const data = new FormData(event.currentTarget.form);
    const fields = Object.fromEntries(
      ["city", "neighborhood", "uf", "address"].map((key) => [
        key,
        data.get(key).trim(),
      ]),
    );
    setResults([]);
    if (!fields.city || !fields.address)
      return setMessage("Preencha a cidade e o endereço para buscar.");
    run(async () => {
      const matches = await api("/applications/locate", "POST", fields);
      setResults(matches);
      setMessage(
        matches.length
          ? "Selecione o local correto antes de salvar."
          : "Endereço não encontrado. Revise os dados ou informe as coordenadas.",
      );
    });
  }
  return (
    <>
      <label>
        Estado (UF)
        <select
          name="uf"
          defaultValue={job.uf || ""}
          onChange={reset}
          disabled={pending}
        >
          <option value="">Sem UF</option>
          {Object.entries(states).map(([key, name]) => (
            <option key={key} value={key}>
              {key} · {name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Cidade
        <input
          name="city"
          required
          defaultValue={job.city}
          onChange={reset}
          disabled={pending}
          placeholder="Ex.: Curitiba"
        />
      </label>
      <label>
        Região
        <input name="region" defaultValue={job.region} placeholder="Ex.: Sul" />
      </label>
      <label>
        Bairro
        <input
          name="neighborhood"
          defaultValue={job.neighborhood}
          onChange={reset}
          disabled={pending}
          placeholder="Ex.: Batel"
        />
      </label>
      {(editable || job.shareAddress) && (
        <>
          <label>
            Endereço da vaga
            <input
              name="address"
              defaultValue={job.address}
              maxLength={200}
              placeholder="Rua e número"
              onChange={reset}
              disabled={pending}
            />
          </label>
          {editable && (
            <div className="full-field address-lookup">
              <small>
                Ao buscar, você envia endereço, bairro, cidade e UF ao Photon (©
                OpenStreetMap). Salvar sem buscar mantém a vaga sem ponto exato.
              </small>
              <button
                type="button"
                className="secondary-action"
                aria-busy={pending}
                onClick={search}
                disabled={pending}
              >
                {pending ? "Buscando…" : "Localizar endereço"}
              </button>
              <small role="status">{message}</small>
              {results.map(({ latitude, longitude, label }, index) => (
                <button
                  type="button"
                  className="secondary-action"
                  key={index}
                  onClick={() => {
                    setPoint({ latitude, longitude });
                    setResults([]);
                    setMessage("Local selecionado · " + label);
                    onEdit?.();
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {["latitude", "longitude"].map((key, i) => (
            <label key={key}>
              {i ? "Longitude" : "Latitude"}
              <input
                type="number"
                step="any"
                name={key}
                placeholder={i ? "Ex.: -49.291" : "Ex.: -25.442"}
                min={i ? -180 : -90}
                max={i ? 180 : 90}
                required={point[i ? "latitude" : "longitude"] !== ""}
                value={point[key]}
                onChange={(e) => {
                  setPoint({ ...point, [key]: e.target.value });
                  setResults([]);
                  setMessage("");
                }}
                disabled={pending}
              />
            </label>
          ))}
        </>
      )}
    </>
  );
}
