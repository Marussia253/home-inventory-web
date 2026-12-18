import {
  normalize,
  save,
  read,
  request,
  labels,
  filter,
  input,
} from "./core.js";
const $ = (id) => document.getElementById(id);
const text = (tag, value, cls = "") => {
  const node = document.createElement(tag);
  node.textContent = value;
  node.className = cls;
  return node;
};
const button = (caption, title, action) => {
  const b = text("button", caption, "sub");
  b.title = title;
  b.setAttribute("aria-label", title);
  b.onclick = action;
  return b;
};
let server = read(localStorage),
  data,
  buying = false,
  editing,
  busy = false;
const form = $("product");
const number = (n) => n.toLocaleString("ru-RU");
function render() {
  $("stats").replaceChildren();
  for (const [key, label] of Object.entries({
    total: "Всего продуктов",
    low: "Нужно докупить",
    soon: "Срок до 3 дней",
    expired: "Просрочено",
  })) {
    const card = text("button", "");
    card.append(text("span", label), text("b", data?.stats[key] ?? "—"));
    card.onclick = () => {
      reset();
      $("state").value = key === "total" ? "" : key;
      render();
    };
    $("stats").append(card);
  }
  $("all").setAttribute("aria-pressed", !buying);
  $("buy").setAttribute("aria-pressed", buying);
  $("state").disabled = buying;
  $("list").replaceChildren();
  if (!data) return;
  const items = filter(
    buying ? data.shopping : data.items,
    $("search").value,
    $("category").value,
    $("state").value,
  );
  if (!items.length) {
    const msg = !data.items.length
      ? "Запасов пока нет. Добавьте первый продукт."
      : buying && !data.shopping.length
        ? "Покупки не нужны. Все запасы в норме по количеству."
        : "Ничего не найдено. Измените условия поиска.";
    $("list").append(text("p", msg, "empty"));
  }
  for (const p of items) {
    const row = text("article", "");
    const info = text("div", "");
    info.append(text("h3", p.name), text("small", p.category));
    const detail = text("div", "");
    detail.append(
      text(
        "small",
        p.expiry
          ? "До " + p.expiry.split("-").reverse().join(".")
          : "Без срока",
      ),
    );
    for (const tag of labels(p))
      detail.append(text("span", tag, tag === "В порядке" ? "good" : "tag"));
    const count = text("div", "", "count");
    const change = (delta) =>
      mutate("/" + p.id + "/quantity", "PATCH", { delta });
    const minus = button("−", "Уменьшить " + p.name, () =>
      change(-Math.min(p.quantity, 1)),
    );
    minus.disabled = !p.quantity;
    const plus = button("+", "Увеличить " + p.name, () => change(1));
    plus.disabled = p.quantity > 999999;
    count.append(
      minus,
      text("b", number(p.quantity) + " " + p.unit),
      plus,
      text(
        "small",
        (buying
          ? "Докупить " + number(p.needed)
          : "Мин. " + number(p.minimum)) +
          " " +
          p.unit,
      ),
    );
    const actions = text("div", "", "actions");
    actions.append(
      button("Изменить", "Изменить " + p.name, () => edit(p)),
      button("Удалить", "Удалить " + p.name, () => {
        if (confirm("Удалить «" + p.name + "»?")) mutate("/" + p.id, "DELETE");
      }),
    );
    row.append(info, detail, count, actions);
    $("list").append(row);
  }
}
function reset(shop = false) {
  buying = shop;
  for (const id of ["search", "category", "state"]) $(id).value = "";
}
function edit(p) {
  editing = p?.id;
  form.reset();
  form.querySelector(".error").textContent = "";
  $("title").textContent = editing ? "Изменить продукт" : "Новый продукт";
  if (p)
    for (const field of form.elements) {
      if (field.name) field.value = p[field.name] ?? "";
    }
  $("editor").showModal();
}
function settings() {
  if (busy) return;
  $("connect").elements.address.value = server || "http://localhost:8000";
  $("connect").querySelector(".error").textContent = "";
  $("connection").showModal();
}
function status(online) {
  $("status").textContent = online ? "Подключено" : "Нет связи";
  $("settings").classList.toggle("online", online);
  $("add").disabled = !online;
}
async function load(address = server, connecting = false) {
  if (!address) return settings();
  if (busy) return;
  busy = true;
  const error = $("connect").querySelector(".error");
  error.textContent = connecting ? "Подключение…" : "";
  $("notice").textContent = "Загрузка…";
  try {
    const next = await request(address);
    if (connecting) {
      save(localStorage, address);
      reset();
      $("connection").close();
    }
    server = address;
    data = next;
    status(true);
    const cats = [...new Set(data.items.map((p) => p.category))].sort();
    const old = $("category").value;
    $("category").replaceChildren(
      new Option("Все категории", ""),
      ...cats.map((c) => new Option(c, c)),
    );
    if (cats.includes(old)) $("category").value = old;
    $("suggest").replaceChildren(
      ...[
        ...new Set([
          "Овощи",
          "Фрукты",
          "Молочные продукты",
          "Крупы",
          "Напитки",
          ...cats,
        ]),
      ].map((c) => new Option(c, c)),
    );
    $("notice").textContent = "";
  } catch (e) {
    error.textContent = e.message;
    $("notice").textContent = e.message;
    if (!connecting || address === server || !data) {
      data = null;
      status(false);
    }
  } finally {
    busy = false;
    render();
  }
}
async function mutate(path, method, payload) {
  if (busy) return;
  busy = true;
  $("notice").textContent = "Сохранение…";
  try {
    await request(server, path, method, payload);
    if ($("editor").open) $("editor").close();
    if (method === "POST") reset();
  } catch (e) {
    busy = false;
    $("notice").textContent = e.message;
    form.querySelector(".error").textContent = e.message;
    if (e.message.startsWith("Нет связи")) status(false);
    return;
  }
  busy = false;
  await load();
}
$("connect").onsubmit = (e) => {
  e.preventDefault();
  try {
    load(normalize(e.target.elements.address.value), true);
  } catch (err) {
    e.target.querySelector(".error").textContent = err.message;
  }
};
form.onsubmit = (e) => {
  e.preventDefault();
  try {
    mutate(
      editing ? "/" + editing : "",
      editing ? "PUT" : "POST",
      input(Object.fromEntries(new FormData(form))),
    );
  } catch (err) {
    form.querySelector(".error").textContent = err.message;
  }
};
for (const b of document.querySelectorAll(".cancel"))
  b.onclick = () => b.closest("dialog").close();
$("settings").onclick = settings;
$("refresh").onclick = () => load();
$("add").onclick = () => edit();
$("all").onclick = () => {
  reset();
  render();
};
$("buy").onclick = () => {
  reset(true);
  render();
};
for (const id of ["category", "search", "state"]) $(id).oninput = render;
render();
load();
