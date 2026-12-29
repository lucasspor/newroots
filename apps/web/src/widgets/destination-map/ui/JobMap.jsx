import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";

import "./map.css";
import { findCity } from "../../../shared/lib/cities.js";

function avatarIcon(face) {
  return L.divIcon({
    html: face,
    className: "application-map-pin",
    iconSize: [40, 40],
    iconAnchor: [20, 48],
    tooltipAnchor: [0, -26],
  });
}

function clusterIcon(cluster) {
  const marker = cluster.getAllChildMarkers()[0];
  const face = marker.options.icon.options.html.cloneNode(true);
  const count = cluster.getChildCount();
  face.dataset.count = count;
  face.setAttribute(
    "aria-label",
    count + " vagas próximas. Toque para separar.",
  );
  return avatarIcon(face);
}

function pin(job, photo, navigate) {
  const face = document.createElement("span");
  if (photo) {
    const img = new Image();
    img.src = photo;
    img.alt = "";
    face.append(img);
  } else face.textContent = job.ownerInitials || job.ownerName?.[0] || "•";
  const title = [
    job.ownerName,
    job.company,
    job.role,
    job.neighborhood || job.city,
    job.address,
    job.pointPrecision === "city"
      ? "Centro da cidade (aproximado)"
      : job.approximate
        ? "Localização aproximada"
        : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const tooltip = document.createElement("span");
  tooltip.textContent = title;
  return L.marker(job.point, {
    title,
    icon: avatarIcon(face),
  })
    .bindTooltip(tooltip)
    .on("click", () => navigate?.("/candidaturas/" + job.id));
}

export default function JobMap({
  jobs,
  city,
  area,
  profilePhoto,
  userId,
  navigate,
}) {
  const ref = useRef(null);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const map = L.map(ref.current, { scrollWheelZoom: false, maxZoom: 19 });
    const layer = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      },
    );
    layer
      .on("tileerror", () => setOffline(true))
      .on("tileload", () => setOffline(false))
      .addTo(map);
    const center = findCity(city);
    if (jobs.length)
      map.fitBounds(
        jobs.map((j) => j.point),
        {
          padding: [56, 56],
          maxZoom: jobs.every((j) => j.pointPrecision === "city") ? 11 : 15,
        },
      );
    else if (center) map.setView([center.latitude, center.longitude], 12);
    else map.setView([-14, -52], 4);
    if (area)
      L.circleMarker(area.center, {
        radius: 30,
        color: "#187454",
        weight: 2,
        fillOpacity: 0.14,
        interactive: false,
      }).addTo(map);
    const clusters = L.markerClusterGroup({
      iconCreateFunction: clusterIcon,
      maxClusterRadius: 44,
      showCoverageOnHover: false,
      spiderfyDistanceMultiplier: 1.45,
    });
    clusters.addLayers(
      jobs.map((job) =>
        pin(
          job,
          job.ownerPhoto || (job.ownerId === userId && profilePhoto),
          navigate,
        ),
      ),
    );
    map.addLayer(clusters);
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      map.remove();
    };
  }, [jobs, city, area, profilePhoto, userId, navigate]);
  return (
    <div>
      <div
        className="geo-canvas"
        role="region"
        aria-label="Mapa interativo de vagas"
        ref={ref}
      />
      {offline && (
        <p className="map-empty">
          Mapa de fundo indisponível. Os pontos continuam acessíveis.
        </p>
      )}
    </div>
  );
}
