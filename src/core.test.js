import { test, expect, vi, afterEach } from "vitest";
import {
  normalize,
  save,
  read,
  request,
  input,
  labels,
  filter,
} from "./core.js";
afterEach(() => vi.unstubAllGlobals());
const server = "http://localhost:8000";
test("сохраняет нормализованный адрес между обращениями", () => {
  const map = new Map();
  const storage = {
    getItem: (k) => map.get(k),
    setItem: (k, v) => map.set(k, v),
  };
  expect(read(storage)).toBe("");
  save(storage, " localhost:8000/ ");
  expect(read(storage)).toBe(server);
  save(storage, "https://api.example.org/");
  expect(read(storage)).toBe("https://api.example.org");
});
test.each([
  "",
  "ftp://site",
  "http://user:pass@site",
  "https://host/path",
  "localhost:99999",
])("неверный адрес %s", (url) => expect(() => normalize(url)).toThrow());
test("изменение остатка и удаление", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ quantity: 3 }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetch);
  expect(await request(server, "/2/quantity", "PATCH", { delta: 1 })).toEqual({
    quantity: 3,
  });
  expect(fetch).toHaveBeenCalledWith(
    server + "/products/2/quantity",
    expect.objectContaining({
      method: "PATCH",
      body: '{"delta":1}',
      headers: { "Content-Type": "application/json" },
    }),
  );
  expect(await request(server, "/2", "DELETE")).toBeUndefined();
  expect(fetch).toHaveBeenLastCalledWith(
    server + "/products/2",
    expect.objectContaining({ method: "DELETE" }),
  );
});
test("ошибка API, неподходящий ответ и обрыв соединения", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ detail: "Не найден" }, { status: 404 }),
      )
      .mockResolvedValueOnce(new Response("html"))
      .mockRejectedValueOnce(Error()),
  );
  await expect(request(server)).rejects.toThrow("Не найден");
  await expect(request(server)).rejects.toThrow("нет API");
  await expect(request(server)).rejects.toThrow("Нет связи");
});
const p = { name: "Молоко", category: "Напитки", low: true, soon: true };
const q = { name: "Молоко сухое", category: "Бакалея" };
test("совмещает поиск, категорию и состояние", () => {
  expect(filter([p, q], " МОЛ ", "Напитки", "soon")).toEqual([p]);
  expect(filter([p, q], "мол", "Бакалея", "low")).toEqual([]);
  expect(filter([p, q], "", "", "ok")).toEqual([q]);
  expect(filter([p, q], "рис", "", "")).toEqual([]);
});
test("показывает несколько признаков одновременно", () => {
  expect(labels(p)).toEqual(["Докупить", "Срок до 3 дней"]);
  expect(labels(q)).toEqual(["В порядке"]);
  expect(labels({ expired: true })).toEqual(["Просрочено"]);
});
test("проверяет и преобразует поля формы", () => {
  const fields = {
    name: " Рис ",
    category: "Крупы",
    unit: "кг",
    quantity: "0.3",
    minimum: "1",
    expiry: "",
  };
  expect(input(fields)).toEqual({
    ...fields,
    name: "Рис",
    quantity: 0.3,
    minimum: 1,
    expiry: null,
  });
  for (const bad of [
    { name: " " },
    { quantity: "-1" },
    { minimum: "abc" },
    { unit: "" },
  ])
    expect(() => input({ ...fields, ...bad })).toThrow();
});
