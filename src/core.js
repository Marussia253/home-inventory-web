const key = "inventory.server";
export function normalize(raw) {
  const value = raw.trim();
  let url;
  try {
    url = new URL(value.includes("://") ? value : "http://" + value);
  } catch {
    throw Error("Проверьте адрес сервера и порт.");
  }
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  )
    throw Error("Укажите только адрес и порт, например http://localhost:8000.");
  return url.origin;
}
export function save(storage, value) {
  storage.setItem(key, normalize(value));
}
export function read(storage) {
  return storage.getItem(key) || "";
}
export async function request(server, path = "", method = "GET", body) {
  let res;
  try {
    res = await fetch(server + "/products" + path, {
      method,
      signal: AbortSignal.timeout(8000),
      ...(body && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
  } catch {
    throw Error(
      "Нет связи. Проверьте адрес, запуск контейнера и разрешение браузера на доступ к локальной сети.",
    );
  }
  if (res.status === 204) return;
  const data = await res.json().catch(() => null);
  if (!res.ok)
    throw Error(
      typeof data?.detail === "string"
        ? data.detail
        : res.status === 422
          ? "Проверьте поля и точность количества (до трёх знаков)."
          : "Ошибка сервера " + res.status,
    );
  if (
    !data ||
    (!path &&
      method === "GET" &&
      (!Array.isArray(data.items) ||
        !Array.isArray(data.shopping) ||
        !data.stats))
  )
    throw Error("По адресу нет API домашних запасов.");
  return data;
}
export function labels(p) {
  const tags = [];
  if (p.low) tags.push("Докупить");
  if (p.expired) tags.push("Просрочено");
  if (p.soon) tags.push("Срок до 3 дней");
  return tags.length ? tags : ["В порядке"];
}
export function filter(items, text, category, state) {
  return items.filter(
    (p) =>
      p.name.toLowerCase().includes(text.trim().toLowerCase()) &&
      (!category || category === p.category) &&
      (!state || (state === "ok" ? !p.low && !p.soon && !p.expired : p[state])),
  );
}
export function input(fields) {
  const p = { ...fields };
  for (const k of ["name", "category", "unit"]) {
    p[k] = p[k].trim();
    if (!p[k])
      throw Error("Заполните название, категорию и единицу измерения.");
  }
  for (const k of ["quantity", "minimum"]) {
    if (!p[k].trim() || !Number.isFinite(+p[k]) || +p[k] < 0 || +p[k] > 1000000)
      throw Error("Количество и минимум должны быть от 0 до 1 000 000.");
    p[k] = Number(p[k]);
  }
  p.expiry ||= null;
  return p;
}
