import React, { useState, useRef, useEffect, useId, useMemo } from "react";
import { findCity, suggestCities } from "../../../shared/lib/cities.js";

import { useUser } from "../../../entities/session/index.js";
import { SavedLocation } from "../../../widgets/destination-map/index.js";

const empty = { latitude: "", longitude: "", pointPrecision: "point" };
export function LocationFields({ lookup, job = {}, editable = true, onEdit }) {
  const [data, setData] = useState(() =>
    Object.fromEntries(
      [
        "uf",
        "city",
        "neighborhood",
        "address",
        "latitude",
        "longitude",
        "pointPrecision",
      ].map((k) => [k, job[k] ?? empty[k] ?? ""]),
    ),
  );
  const user = useUser();
  const street = useRef(
    job.pointPrecision === "street"
      ? job.address?.replace(/,\s*\d+[a-z]?$/i, "")
      : "",
  );
  const [results, setResults] = useState([]);
  const [active, setActive] = useState(-1);
  const [message, setMessage] = useState("");
  const [field, setField] = useState("");
  const id = useId();
  const city = findCity(data.city, data.uf);
  const request = useRef(0);

  function close() {
    clearTimeout(request.current);
    request.current = 0;
    setResults([]);
    setActive(-1);
    setMessage("");
    setField("");
  }
  useEffect(
    () => () => {
      clearTimeout(request.current);
      request.current = 0;
    },
    [],
  );

  function search(key, values, focus = false) {
    close();
    setField(key);
    const query = values[key].trim();
    if (key === "city") {
      const matches = suggestCities(query);
      setResults(matches);
      if (query && !matches.length)
        setMessage("Cidade não encontrada. Confira a grafia.");
      return;
    }
    if (!findCity(values.city, values.uf)) {
      setMessage("Escolha uma cidade para ver sugestões.");
      return;
    }
    if (key === "address" && !values.neighborhood.trim() && !query) {
      setMessage("Escolha um bairro para ver as ruas.");
      return;
    }
    const timer = setTimeout(
      async () => {
        setMessage("Buscando…");
        try {
          const matches = await lookup.search(
            key,
            values,
            () => request.current === timer,
          );
          if (request.current !== timer) return;
          setResults(matches);
          setMessage(
            matches.length
              ? ""
              : query.length < 3
                ? "Digite mais letras para buscar em outras fontes."
                : "Sem sugestões para este local. Você pode preencher manualmente.",
          );
        } catch (error) {
          if (request.current === timer)
            setMessage(
              error.status === 429
                ? error.message
                : "Busca indisponível. Você pode salvar mesmo assim.",
            );
        }
      },
      focus || query.length < 3 ? 0 : 90,
    );
    request.current = timer;
  }
  function change(key, value) {
    const sameStreet =
      data.pointPrecision === "street" &&
      street.current &&
      value.startsWith(street.current) &&
      /^(?:[, ]+\d*[a-z]?)?$/i.test(value.slice(street.current.length));
    const keepPoint =
      key === "address" &&
      (data.pointPrecision === "neighborhood" || sameStreet);
    const next = { ...data, ...(keepPoint ? {} : empty), [key]: value };
    if (key === "city") {
      next.uf = findCity(value)?.uf || "";
      next.neighborhood = "";
      next.address = "";
    }
    if (key === "neighborhood") next.address = "";
    setData(next);
    search(key, next);
  }
  function choose(item) {
    close();
    const next = { ...data, city: item.city, uf: item.uf };
    if (field === "city") {
      if (city !== item)
        Object.assign(next, empty, { neighborhood: "", address: "" });
    } else {
      if (field === "neighborhood" && data.neighborhood !== item.neighborhood)
        next.address = "";
      next.latitude = item.latitude;
      next.longitude = item.longitude;
      next.pointPrecision = item.precision;
      next.neighborhood = item.neighborhood || data.neighborhood;
      if (field === "address") {
        street.current = item.precision === "street" ? item.address : "";
        const number = data.address.match(/(?:,\s*|\s+)(\d+[a-z]?)$/i)?.[1];
        next.address =
          item.precision === "street" && number
            ? item.address + ", " + number
            : item.address;
      }
    }
    setData(next);
    onEdit?.();
  }
  function input(key, title, placeholder) {
    const open = field === key && results.length > 0;
    return (
      <div
        className={"geo-input" + (key === "address" ? " full-field" : "")}
        onBlur={(e) => {
          if (field === key && !e.currentTarget.contains(e.relatedTarget))
            close();
        }}
      >
        <label htmlFor={id + key}>
          {title}
          {key === "city" && data.uf ? " · " + data.uf : ""}
        </label>
        <input
          id={id + key}
          name={key}
          value={data[key]}
          required={key === "city"}
          maxLength={key === "address" ? 200 : 160}
          placeholder={placeholder}
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? id + "list" : undefined}
          aria-activedescendant={open && active >= 0 ? id + active : undefined}
          onFocus={() => {
            if (editable) search(key, data, true);
          }}
          onChange={(e) => change(key, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" || e.key === "Tab") {
              close();
              return;
            }
            if (!open) {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                search(key, data, true);
              }
              return;
            }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const index =
                (active +
                  (e.key === "ArrowDown" ? 1 : active < 0 ? 0 : -1) +
                  results.length) %
                results.length;
              setActive(index);
              document
                .getElementById(id + index)
                ?.scrollIntoView({ block: "nearest" });
            }
            if (e.key === "Enter") {
              e.preventDefault();
              if (active >= 0 || data[key].trim())
                choose(results[Math.max(0, active)]);
            }
          }}
        />
        {field === key && message && <small role="status">{message}</small>}
        {open && (
          <div
            role="listbox"
            tabIndex={-1}
            id={id + "list"}
            className="geo-options"
          >
            {results.map((item, i) => (
              <button
                id={id + i}
                role="option"
                tabIndex={-1}
                aria-selected={active === i}
                type="button"
                key={item.label}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(item)}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }
  // Keep the current map mounted while typing unconfirmed text.
  const { latitude, longitude, pointPrecision, uf } = data;
  const town = city?.city || data.city;
  const district =
    latitude !== "" || job.neighborhood === data.neighborhood
      ? data.neighborhood
      : "";
  const road =
    pointPrecision === "street"
      ? street.current
      : latitude !== "" && pointPrecision === "point"
        ? data.address
        : "";
  const preview = useMemo(
    () => ({
      ownerId: user.id,
      ownerName: user.name,
      city: town,
      uf,
      neighborhood: district,
      address: road,
      latitude,
      longitude,
      pointPrecision,
    }),
    [
      user.id,
      user.name,
      town,
      uf,
      district,
      road,
      latitude,
      longitude,
      pointPrecision,
    ],
  );
  return (
    <>
      <input type="hidden" name="uf" value={data.uf} />
      {input("city", "Cidade", "Ex.: Curitiba")}
      {input(
        "neighborhood",
        "Bairro",
        city ? "Escolha ou digite o bairro" : "Escolha a cidade primeiro",
      )}
      {(editable || job.shareAddress) && (
        <>
          {input(
            "address",
            "Rua e número",
            data.neighborhood
              ? "Escolha a rua e complete com o número"
              : "Escolha o bairro primeiro",
          )}
          {["pointPrecision", "latitude", "longitude"].map((key) => (
            <input type="hidden" key={key} name={key} value={data[key]} />
          ))}
        </>
      )}
      {editable && (
        <div className="full-field address-lookup">
          <small>
            A busca usa o catálogo local. Para encontrar um número ou um local
            ausente, o aplicativo pode consultar o Photon com os dados do
            endereço.
          </small>
          <SavedLocation job={preview} user={user} preview />
        </div>
      )}
    </>
  );
}
