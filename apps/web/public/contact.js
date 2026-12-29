async function showContact() {
  const response = await fetch("/api/public/contact");
  if (!response.ok) return;
  const { controller, email, legal } = await response.json();
  if (!controller || !email) return;
  const link = document.createElement("a");
  link.href = "mailto:" + email;
  link.textContent = email;
  document
    .querySelector("aside")
    .replaceChildren(
      legal
        ? "Revisão de " + legal.date.split("-").reverse().join("/")
        : "Versão de teste. Use dados fictícios.",
      document.createElement("br"),
      "Controlador dos dados — " + controller,
      document.createElement("br"),
      "Privacidade e incidentes — ",
      link,
    );
  const footer = document.querySelector("footer");
  if (legal && location.pathname.endsWith("privacidade.html")) {
    for (const [title, text] of [
      ["Bases legais e finalidades", legal.bases],
      ["Transferências internacionais", legal.transfers],
      [
        "Retenção de backups",
        "O prazo configurado é de " +
          legal.days +
          " dias. A remoção ocorre após uma nova cópia verificada.",
      ],
    ]) {
      const heading = document.createElement("h2");
      const body = document.createElement("p");
      heading.textContent = title;
      body.textContent = text;
      footer.before(heading, body);
    }
  }
}
showContact().catch(() => {}); // O aviso original continua visível sem a API.
