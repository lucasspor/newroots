import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "./map.css";
import { mapLocations } from "../model/geography.js";

function pin(job, photo, navigate) {
  const face = document.createElement("span");
  if (photo) {
    const img = new Image();
    img.src = photo;
    img.alt = "";
    face.append(img);
  } else face.textContent = job.ownerInitials;
  const title = [
    job.ownerName,
    job.company,
    job.role,
    job.neighborhood || job.city,
    job.approximate ? "Centro aproximado do bairro" : job.address,
  ]
    .filter(Boolean)
    .join(" · ");
  const tooltip = document.createElement("span");
  tooltip.textContent = title;
  return L.marker(job.point, {
    title,
    icon: L.divIcon({
      html: face,
      className: "application-map-pin",
      iconSize: [34, 34],
    }),
  })
    .bindTooltip(tooltip)
    .on("click", () => navigate("/candidaturas/" + job.id));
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
    if (jobs.length)
      map.fitBounds(
        jobs.map((j) => j.point),
        { padding: [35, 35], maxZoom: 15 },
      );
    else if (Array.isArray(mapLocations[city]))
      map.setView(mapLocations[city], 12);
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
      maxClusterRadius: 50,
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
