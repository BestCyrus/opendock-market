const plugin = require("@opencode/plugin");
const ui = require("@opencode/ui");

const PAGE_ID = "opendock-market";
const PAGE_SIZE = 30;

const STR = {
  en: {
    title: "Plugin Market",
    description: "Browse the OpenDock catalog, install plugins, and remove installed plugins without editing config files.",
    searchPlaceholder: "Search plugins by name or what they do",
    allCategories: "All categories",
    sortScore: "Sort: recommended",
    sortDownloads: "Sort: monthly downloads",
    sortStars: "Sort: stars",
    sortUpdated: "Sort: recently updated",
    sortName: "Sort: name",
    allPlugins: "All plugins",
    installedTab: "Installed",
    countLine: "{count} plugins listed · {installed} installed",
    refresh: "Refresh",
    retry: "Try again",
    loading: "Loading the OpenDock catalog…",
    loadFailed: "Could not load the catalog",
    installedFailed: "Could not load installed plugins",
    install: "Install",
    installAnyway: "Install anyway",
    installing: "Installing {name}…",
    installed: "Installed {name}",
    installFailed: "Install failed",
    remove: "Remove",
    removeTitle: "Remove {name}?",
    removeBody: "OpenCode will stop loading this plugin after the configuration reloads.",
    removing: "Removing {name}…",
    removed: "Removed {name}",
    removeFailed: "Remove failed",
    cancel: "Cancel",
    unknownTitle: "Install {name} anyway?",
    unknownBody: "This package does not declare OpenCode 2 support, so it may fail to load.",
    actionFailed: "Plugin action failed",
    rpcFailed: "The OpenDock server plugin returned an error.",
    installedBadge: "Installed",
    updateBadge: "Update available",
    failedBadge: "Failed to load",
    pendingBadge: "Waiting to install",
    projectBadge: "This project",
    desktopBadge: "Desktop UI",
    officialBadge: "Official",
    v1Only: "OpenCode 1 only",
    v2Unknown: "OpenCode 2 not declared",
    notListed: "Not listed on OpenDock",
    emptySearch: "No plugin matches these filters.",
    emptyInstalled: "No package plugins are installed yet.",
    emptyCatalog: "The catalog is empty.",
    pageInfo: "Page {page} of {pages} · {total} plugins",
    prev: "Previous",
    next: "Next",
    perMonth: "/mo",
    sourceNote: "Catalog data from opendock.net, refreshed daily. Installing a plugin runs third-party code; only install plugins you trust.",
    commandOpen: "Plugin Market: browse plugins",
    commandInstalled: "Plugin Market: installed plugins",
  },
  zh: {
    title: "插件市场",
    description: "在界面中浏览 OpenDock 插件目录、安装插件、卸载已安装插件，无需手动编辑配置文件。",
    searchPlaceholder: "按名称或功能搜索插件",
    allCategories: "全部分类",
    sortScore: "排序：综合排名",
    sortDownloads: "排序：月下载量",
    sortStars: "排序：星标数",
    sortUpdated: "排序：最近更新",
    sortName: "排序：名称",
    allPlugins: "全部插件",
    installedTab: "已安装",
    countLine: "已收录 {count} 个插件 · 已安装 {installed} 个",
    refresh: "刷新",
    retry: "重试",
    loading: "正在加载 OpenDock 插件目录…",
    loadFailed: "加载插件目录失败",
    installedFailed: "加载已安装插件失败",
    install: "安装",
    installAnyway: "仍然安装",
    installing: "正在安装 {name}…",
    installed: "已安装 {name}",
    installFailed: "安装失败",
    remove: "卸载",
    removeTitle: "卸载 {name}？",
    removeBody: "配置重新加载后，OpenCode 将不再加载这个插件。",
    removing: "正在卸载 {name}…",
    removed: "已卸载 {name}",
    removeFailed: "卸载失败",
    cancel: "取消",
    unknownTitle: "仍然安装 {name}？",
    unknownBody: "这个包没有声明支持 OpenCode 2，安装后可能无法加载。",
    actionFailed: "插件操作失败",
    rpcFailed: "OpenDock 服务端插件返回错误。",
    installedBadge: "已安装",
    updateBadge: "有更新",
    failedBadge: "加载失败",
    pendingBadge: "等待安装",
    projectBadge: "当前项目",
    desktopBadge: "桌面界面",
    officialBadge: "官方",
    v1Only: "仅支持 OpenCode 1",
    v2Unknown: "未声明支持 OpenCode 2",
    notListed: "不在 OpenDock 上",
    emptySearch: "没有匹配当前筛选条件的插件。",
    emptyInstalled: "还没有安装任何插件包。",
    emptyCatalog: "插件目录为空。",
    pageInfo: "第 {page} / {pages} 页 · 共 {total} 个插件",
    prev: "上一页",
    next: "下一页",
    perMonth: "/月",
    sourceNote: "目录数据来自 opendock.net，每天更新。安装插件会运行第三方代码，请只安装你信任的插件。",
    commandOpen: "插件市场：浏览插件",
    commandInstalled: "插件市场：已安装的插件",
  },
};

function formatNumber(n) {
  const v = Number(n) || 0;
  return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function compactNumber(n) {
  if (n === null || n === undefined) return "—";
  const v = Number(n) || 0;
  if (v < 1000) return String(v);
  if (v < 1000000) {
    const k = v / 1000;
    return (k < 10 ? k.toFixed(1).replace(/\.0$/, "") : String(Math.round(k))) + "k";
  }
  return (v / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
}

function errorText(err) {
  if (!err) return "Unknown error";
  if (typeof err === "string") return err;
  if (err.message) return String(err.message);
  return String(err);
}

module.exports = plugin.defineWindow((ctx) => {
  const Server = ctx.GetService("Server");
  const Dialog = ctx.GetService("Dialog");
  const Toast = ctx.GetService("Toast");
  const I18n = ctx.GetService("I18n");
  const Layout = ctx.GetService("Layout");

  const changed = ctx.CreateSignal();
  const searchEditor = ctx.CreateEditor("");

  const state = {
    catalog: null,
    byName: new Map(),
    installed: [],
    installedByName: new Map(),
    loading: false,
    refreshing: false,
    installedLoading: false,
    error: "",
    installedError: "",
    busy: "",
    query: "",
    category: "all",
    mode: "all",
    sort: "score",
    page: 0,
  };

  function localeInfo() {
    try {
      return I18n.Locale() || {};
    } catch (_) {
      return {};
    }
  }

  function language() {
    const info = localeInfo();
    const tag = String(info.tag || "").toLowerCase();
    const id = String(info.id || "").toLowerCase();
    return tag.startsWith("zh") || id.startsWith("zh") ? "zh" : "en";
  }

  function openDockLocale() {
    const info = localeInfo();
    const tag = String(info.tag || "en").toLowerCase();
    if (tag.startsWith("zh")) return /hant|tw|hk|mo/.test(tag) ? "zh-TW" : "zh";
    return "en";
  }

  function t(key, vars) {
    const table = STR[language()] || STR.en;
    let text = table[key] || STR.en[key] || key;
    if (vars) {
      for (const name of Object.keys(vars)) {
        text = text.split("{" + name + "}").join(String(vars[name]));
      }
    }
    return text;
  }

  function extractError(res, body) {
    if (body && typeof body === "object") {
      if (typeof body.message === "string" && body.message) return body.message;
      if (typeof body.error === "string" && body.error) return body.error;
      if (body.error && typeof body.error === "object" && typeof body.error.message === "string") return body.error.message;
      if (typeof body.type === "string" && body.type) return body.type;
    }
    if (res && res.error) return String(res.error);
    if (res && res.text) {
      try {
        const parsed = JSON.parse(res.text);
        if (parsed && typeof parsed.message === "string") return parsed.message;
      } catch (_) {
        // use the raw text below
      }
      return String(res.text).slice(0, 300);
    }
    return "";
  }

  async function rpc(method, input) {
    let res;
    try {
      res = await Server.RpcAsync("opendock", method, input || {});
    } catch (err) {
      throw new Error(errorText(err));
    }
    const body = res ? res.json : null;
    if (!res || !res.ok || (body && typeof body === "object" && body._tag === "RpcError")) {
      throw new Error(extractError(res, body) || t("rpcFailed"));
    }
    if (body && typeof body === "object" && Object.prototype.hasOwnProperty.call(body, "output")) {
      return body.output;
    }
    return body;
  }

  function prepareCatalog(catalog) {
    const raw = catalog && typeof catalog === "object" ? catalog : {};
    const categories = Array.isArray(raw.categories) ? raw.categories : [];
    const categoryNames = {};
    for (const cat of categories) {
      if (cat && cat.id) categoryNames[cat.id] = cat.name || cat.id;
    }
    const plugins = (Array.isArray(raw.plugins) ? raw.plugins : []).map((p) => {
      const item = p && typeof p === "object" ? p : {};
      const categoryName = categoryNames[item.category] || item.category || "";
      const keywords = Array.isArray(item.keywords) ? item.keywords.join(" ") : "";
      const hay = [item.name, item.title, item.description, keywords, item.owner, categoryName].join(" ").toLowerCase();
      return Object.assign({}, item, { _hay: hay, _categoryName: categoryName });
    });
    const byName = new Map();
    for (const p of plugins) byName.set(p.name, p);
    state.catalog = Object.assign({}, raw, { categories, plugins });
    state.byName = byName;
  }

  async function loadCatalog(refresh) {
    if (state.loading) return;
    state.loading = true;
    state.refreshing = !!refresh;
    state.error = "";
    changed.Fire();
    try {
      const catalog = await rpc("catalog", { locale: openDockLocale(), refresh: refresh === true });
      prepareCatalog(catalog);
    } catch (err) {
      state.error = errorText(err);
    } finally {
      state.loading = false;
      state.refreshing = false;
      changed.Fire();
    }
  }

  async function loadInstalled() {
    state.installedLoading = true;
    try {
      const result = await rpc("installed", {});
      const list = result && Array.isArray(result.plugins) ? result.plugins : [];
      const sorted = list.slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
      const map = new Map();
      for (const item of sorted) {
        if (item && item.name) map.set(item.name, item);
      }
      state.installed = sorted;
      state.installedByName = map;
      state.installedError = "";
    } catch (err) {
      state.installedError = errorText(err);
    } finally {
      state.installedLoading = false;
      changed.Fire();
    }
  }

  function refreshAll() {
    void loadCatalog(true);
    void loadInstalled();
  }

  function setMode(mode) {
    state.mode = mode;
    state.page = 0;
    changed.Fire();
  }

  async function installPlugin(p) {
    if (state.busy) return;
    if (!p || !p.name) return;
    const compat = p.installable || "unknown";
    if (compat === "no") return;
    if (compat === "unknown") {
      const ok = await Dialog.ConfirmAsync({
        title: t("unknownTitle", { name: p.name }),
        body: t("unknownBody"),
        confirmLabel: t("installAnyway"),
        cancelLabel: t("cancel"),
      });
      if (!ok) return;
    }
    state.busy = "install:" + p.name;
    changed.Fire();
    Toast.Info(t("installing", { name: p.name }));
    try {
      const out = await rpc("install", { name: p.name, scope: "global" });
      const detail = out && out.message ? String(out.message) : "";
      Toast.Success(t("installed", { name: p.name }), detail || undefined);
      await loadInstalled();
      task.delay(1, () => {
        void loadInstalled();
      });
    } catch (err) {
      Toast.Error(t("installFailed"), errorText(err));
    } finally {
      state.busy = "";
      changed.Fire();
    }
  }

  async function removePlugin(p) {
    if (state.busy) return;
    if (!p || !p.name) return;
    const mine = state.installedByName.get(p.name);
    const target = (mine && mine.target) || p.name;
    const scope = mine && mine.project ? "project" : "global";
    const ok = await Dialog.ConfirmAsync({
      title: t("removeTitle", { name: p.name }),
      body: t("removeBody"),
      confirmLabel: t("remove"),
      cancelLabel: t("cancel"),
      destructive: true,
    });
    if (!ok) return;
    state.busy = "remove:" + p.name;
    changed.Fire();
    Toast.Info(t("removing", { name: p.name }));
    try {
      const out = await rpc("remove", { name: p.name, target, scope });
      const detail = out && out.message ? String(out.message) : "";
      Toast.Success(t("removed", { name: p.name }), detail || undefined);
      await loadInstalled();
      task.delay(1, () => {
        void loadInstalled();
      });
    } catch (err) {
      Toast.Error(t("removeFailed"), errorText(err));
    } finally {
      state.busy = "";
      changed.Fire();
    }
  }

  const SORTERS = {
    score: (a, b) => (Number(b.score) || 0) - (Number(a.score) || 0),
    downloads: (a, b) => (Number(b.downloadsMonth) || 0) - (Number(a.downloadsMonth) || 0),
    stars: (a, b) => (Number(b.stars) || 0) - (Number(a.stars) || 0),
    updated: (a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")),
    name: (a, b) => String(a.name || "").toLowerCase().localeCompare(String(b.name || "").toLowerCase()),
  };

  function filteredPlugins() {
    if (!state.catalog) return [];
    let list = state.catalog.plugins;
    if (state.category !== "all") {
      list = list.filter((p) => p.category === state.category);
    }
    const words = String(state.query || "").toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length) {
      list = list.filter((p) => {
        const hay = p._hay || "";
        return words.every((w) => hay.indexOf(w) !== -1);
      });
    }
    const sorter = SORTERS[state.sort] || SORTERS.score;
    return list.slice().sort(sorter);
  }

  function avatarNode(name) {
    const base = String(name || "?").replace(/^@[^/]+\//, "");
    const letter = (base.match(/[a-z0-9]/i) || ["?"])[0].toUpperCase();
    return ui.box(
      { w: 34, h: 34, radius: 8, fill: "surface-2", center: true, shrink: false },
      [ui.text(letter, { size: 14, weight: "semibold", color: "text-weak" })],
    );
  }

  function badge(text) {
    return ui.badge({ text });
  }

  function renderCatalogRow(view, p) {
    const mine = state.installedByName.get(p.name);
    const compat = p.installable || "unknown";
    const installBusy = state.busy === "install:" + p.name;
    const removeBusy = state.busy === "remove:" + p.name;
    const anyBusy = !!state.busy;

    const titleRow = [];
    titleRow.push(ui.text(p.title || p.name, { size: 13, weight: "semibold", color: "text-strong", wrap: true }));
    if (p.official) titleRow.push(badge(t("officialBadge")));
    if (mine) titleRow.push(badge(t("installedBadge")));
    if (mine && mine.outdated) titleRow.push(badge(t("updateBadge")));
    if (mine && mine.status === "failed") titleRow.push(badge(t("failedBadge")));
    if (mine && mine.status === "configured") titleRow.push(badge(t("pendingBadge")));
    if (mine && mine.project) titleRow.push(badge(t("projectBadge")));
    if (p.desktop) titleRow.push(badge(t("desktopBadge")));
    if (!mine && compat === "no") titleRow.push(badge(t("v1Only")));
    if (!mine && compat === "unknown") titleRow.push(badge(t("v2Unknown")));

    const meta = [];
    if (p.version) meta.push("v" + p.version);
    if (p.stars !== null && p.stars !== undefined) meta.push("★ " + compactNumber(p.stars));
    if (p.downloadsMonth !== null && p.downloadsMonth !== undefined) meta.push(compactNumber(p.downloadsMonth) + t("perMonth"));
    if (p.owner) meta.push("@" + p.owner);
    if (p._categoryName) meta.push(p._categoryName);

    const info = [];
    info.push(ui.row({ w: "full", gap: 6, align: "center", wrap: true }, titleRow));
    info.push(ui.text(p.name, { size: 11, mono: true, color: "text-faint", truncate: true }));
    if (p.description) {
      info.push(ui.text(p.description, { size: 12, color: "text-weak", wrap: true, maxLines: 3 }));
    }
    if (meta.length) {
      info.push(ui.text(meta.join(" · "), { size: 11, color: "text-faint", wrap: true }));
    }

    let action;
    if (mine) {
      action = ui.button({
        text: t("remove"),
        size: "small",
        variant: "ghost",
        disabled: anyBusy,
        loading: removeBusy,
        onPress: view.Handler(() => {
          void removePlugin(p);
        }),
      });
    } else if (compat === "no") {
      action = ui.text(t("v1Only"), { size: 11, color: "text-faint" });
    } else {
      action = ui.button({
        text: compat === "unknown" ? t("installAnyway") : t("install"),
        size: "small",
        variant: compat === "unknown" ? "outline" : "primary",
        disabled: anyBusy,
        loading: installBusy,
        onPress: view.Handler(() => {
          void installPlugin(p);
        }),
      });
    }

    return ui.row(
      {
        key: p.name,
        w: "full",
        gap: 12,
        align: "start",
        pad: 12,
        border: "border-weak",
        radius: 8,
        fill: "surface-1",
      },
      [avatarNode(p.name), ui.col({ grow: 1, minW: 0, gap: 4 }, info), ui.box({ pt: 2, shrink: false }, [action])],
    );
  }

  function renderInstalledRow(view, item) {
    const p = state.byName.get(item.name) || {
      name: item.name,
      title: item.name,
      description: "",
      installable: "unknown",
    };
    const removeBusy = state.busy === "remove:" + item.name;
    const anyBusy = !!state.busy;

    const titleRow = [];
    titleRow.push(ui.text(p.title || item.name, { size: 13, weight: "semibold", color: "text-strong", wrap: true }));
    titleRow.push(badge(t("installedBadge")));
    if (item.outdated) titleRow.push(badge(t("updateBadge")));
    if (item.project) titleRow.push(badge(t("projectBadge")));
    if (item.status === "failed") titleRow.push(badge(t("failedBadge")));
    if (item.status === "configured") titleRow.push(badge(t("pendingBadge")));

    const meta = [];
    if (item.version) meta.push("v" + item.version);
    else if (item.status === "configured") meta.push(t("pendingBadge"));
    if (item.target && item.target !== item.name) meta.push(item.target);
    if (p._categoryName) meta.push(p._categoryName);

    const info = [];
    info.push(ui.row({ w: "full", gap: 6, align: "center", wrap: true }, titleRow));
    info.push(ui.text(item.name, { size: 11, mono: true, color: "text-faint", truncate: true }));
    let desc = p.description;
    if (!desc) desc = state.byName.has(item.name) ? "" : t("notListed");
    if (desc) info.push(ui.text(desc, { size: 12, color: "text-weak", wrap: true, maxLines: 3 }));
    if (item.status === "failed" && item.error) {
      info.push(ui.text(item.error, { size: 11, color: "status-danger", wrap: true, maxLines: 2 }));
    }
    if (meta.length) info.push(ui.text(meta.join(" · "), { size: 11, color: "text-faint", wrap: true }));

    return ui.row(
      {
        key: item.name,
        w: "full",
        gap: 12,
        align: "start",
        pad: 12,
        border: "border-weak",
        radius: 8,
        fill: "surface-1",
      },
      [
        avatarNode(item.name),
        ui.col({ grow: 1, minW: 0, gap: 4 }, info),
        ui.box({ pt: 2, shrink: false }, [
          ui.button({
            text: t("remove"),
            size: "small",
            variant: "ghost",
            disabled: anyBusy,
            loading: removeBusy,
            onPress: view.Handler(() => {
              void removePlugin(p);
            }),
          }),
        ]),
      ],
    );
  }

  function renderEmpty(view, message) {
    return ui.box(
      {
        w: "full",
        pad: 28,
        gap: 8,
        center: true,
        border: "border-weak",
        radius: 8,
        fill: "surface-1",
      },
      [ui.text(message, { size: 13, color: "text-weak" })],
    );
  }

  function renderPage(view) {
    const root = [];

    // Mode tabs and actions (the host already draws the page title and description)
    const installedCount = state.installed.length;
    const catalogCount = state.catalog ? state.catalog.plugins.length : 0;
    const modeRow = ui.row({ w: "full", gap: 6, align: "center", wrap: true }, [
      ui.button({
        text: t("allPlugins") + (state.catalog ? " (" + formatNumber(catalogCount) + ")" : ""),
        size: "small",
        variant: state.mode === "all" ? "primary" : "ghost",
        onPress: view.Handler(() => setMode("all")),
      }),
      ui.button({
        text: t("installedTab") + (installedCount ? " (" + formatNumber(installedCount) + ")" : ""),
        size: "small",
        variant: state.mode === "installed" ? "primary" : "ghost",
        onPress: view.Handler(() => setMode("installed")),
      }),
      ui.text(
        t("countLine", {
          count: state.catalog ? formatNumber(catalogCount) : "…",
          installed: formatNumber(installedCount),
        }),
        { size: 11, color: "text-faint", grow: 1, textAlign: "end" },
      ),
      ui.button({
        text: t("refresh"),
        icon: "refresh",
        size: "small",
        variant: "outline",
        disabled: state.loading,
        loading: state.loading && !!state.catalog,
        onPress: view.Handler(() => {
          refreshAll();
        }),
      }),
    ]);
    root.push(modeRow);

    // Filters
    const categories = state.catalog && Array.isArray(state.catalog.categories) ? state.catalog.categories : [];
    const categoryOptions = [{ value: "all", label: t("allCategories") }].concat(
      categories.map((c) => ({ value: c.id, label: c.name || c.id })),
    );
    const sortOptions = [
      { value: "score", label: t("sortScore") },
      { value: "downloads", label: t("sortDownloads") },
      { value: "stars", label: t("sortStars") },
      { value: "updated", label: t("sortUpdated") },
      { value: "name", label: t("sortName") },
    ];
    const toolbar = ui.row({ w: "full", gap: 8, align: "center", wrap: true }, [
      ui.field({
        editor: searchEditor,
        placeholder: t("searchPlaceholder"),
        icon: "magnifying-glass",
        clearable: state.query.length > 0,
        grow: 1,
        minW: 220,
        onSubmit: view.Handler((e) => {
          state.query = e.text !== undefined ? String(e.text) : searchEditor.Text();
          state.page = 0;
          changed.Fire();
        }),
      }),
      ui.select({
        value: state.category,
        options: categoryOptions,
        w: 180,
        disabled: state.mode === "installed",
        onChange: view.Handler((e) => {
          state.category = e.value || "all";
          state.page = 0;
          changed.Fire();
        }),
      }),
      ui.select({
        value: state.sort,
        options: sortOptions,
        w: 190,
        disabled: state.mode === "installed",
        onChange: view.Handler((e) => {
          state.sort = e.value || "score";
          state.page = 0;
          changed.Fire();
        }),
      }),
    ]);
    root.push(toolbar);

    // Errors
    if (state.error) {
      root.push(
        ui.row(
          {
            w: "full",
            pad: 10,
            gap: 10,
            align: "center",
            fill: "status-danger-bg",
            radius: 8,
            border: "border-weak",
          },
          [
            ui.text(t("loadFailed"), { size: 12, weight: "medium", color: "status-danger" }),
            ui.text(state.error, { size: 12, color: "text-weak", grow: 1, wrap: true }),
            ui.button({
              text: t("retry"),
              size: "small",
              variant: "outline",
              onPress: view.Handler(() => {
                void loadCatalog(false);
              }),
            }),
          ],
        ),
      );
    }
    if (state.mode === "installed" && state.installedError) {
      root.push(
        ui.row(
          {
            w: "full",
            pad: 10,
            gap: 10,
            align: "center",
            fill: "status-danger-bg",
            radius: 8,
            border: "border-weak",
          },
          [
            ui.text(t("installedFailed"), { size: 12, weight: "medium", color: "status-danger" }),
            ui.text(state.installedError, { size: 12, color: "text-weak", grow: 1, wrap: true }),
            ui.button({
              text: t("retry"),
              size: "small",
              variant: "outline",
              onPress: view.Handler(() => {
                void loadInstalled();
              }),
            }),
          ],
        ),
      );
    }

    // Body
    if (state.mode === "installed") {
      if (!state.installed.length) {
        root.push(renderEmpty(view, state.installedLoading ? t("loading") : t("emptyInstalled")));
      } else {
        const words = String(state.query || "").toLowerCase().split(/\s+/).filter(Boolean);
        let items = state.installed;
        if (words.length) {
          items = items.filter((item) => {
            const p = state.byName.get(item.name);
            const hay = [item.name, p && p.title, p && p.description, p && p._hay].filter(Boolean).join(" ").toLowerCase();
            return words.every((w) => hay.indexOf(w) !== -1);
          });
        }
        if (!items.length) {
          root.push(renderEmpty(view, t("emptySearch")));
        } else {
          const rows = items.map((item) => renderInstalledRow(view, item));
          root.push(ui.col({ w: "full", gap: 8 }, rows));
        }
      }
    } else if (!state.catalog) {
      if (state.loading) {
        root.push(
          ui.row({ w: "full", gap: 10, align: "center", pad: 24, justify: "center" }, [
            ui.loader({ size: 16 }),
            ui.text(t("loading"), { size: 13, color: "text-weak" }),
          ]),
        );
      } else if (!state.error) {
        root.push(renderEmpty(view, t("emptyCatalog")));
      }
    } else {
      const list = filteredPlugins();
      const total = list.length;
      const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
      const page = Math.max(0, Math.min(state.page, pages - 1));
      if (!total) {
        root.push(renderEmpty(view, t("emptySearch")));
      } else {
        const slice = list.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
        root.push(ui.col({ w: "full", gap: 8 }, slice.map((p) => renderCatalogRow(view, p))));
        if (total > PAGE_SIZE) {
          root.push(
            ui.row({ w: "full", gap: 8, align: "center", pt: 4 }, [
              ui.text(t("pageInfo", { page: page + 1, pages, total: formatNumber(total) }), {
                size: 11,
                color: "text-faint",
                grow: 1,
              }),
              ui.button({
                text: t("prev"),
                size: "small",
                variant: "outline",
                disabled: page <= 0,
                onPress: view.Handler(() => {
                  state.page = Math.max(0, page - 1);
                  changed.Fire();
                }),
              }),
              ui.button({
                text: t("next"),
                size: "small",
                variant: "outline",
                disabled: page >= pages - 1,
                onPress: view.Handler(() => {
                  state.page = Math.min(pages - 1, page + 1);
                  changed.Fire();
                }),
              }),
            ]),
          );
        }
      }
    }

    root.push(ui.text(t("sourceNote"), { size: 11, color: "text-faint", wrap: true, pt: 4 }));

    return ui.col({ w: "full", gap: 12, pb: 24 }, root);
  }

  // React to typing, locale changes, and server plugin reloads.
  searchEditor.Changed.Connect((text) => {
    state.query = typeof text === "string" ? text : searchEditor.Text();
    state.page = 0;
    changed.Fire();
  });
  I18n.Changed.Connect(() => {
    changed.Fire();
  });
  Server.OnEvent("plugin.updated").Connect(() => {
    void loadInstalled();
  });

  ctx.AddSettingsPage({
    id: PAGE_ID,
    title: t("title"),
    description: t("description"),
    icon: "extensions",
    entries: [
      {
        id: PAGE_ID,
        title: t("title"),
        description: t("description"),
        keywords: "plugins market extensions install uninstall 插件 市场 安装 卸载",
      },
    ],
    render: (view) => {
      const info = localeInfo();
      const version = [changed.Version(), searchEditor.Version(), info.tag || "", info.id || ""].join(":");
      return view.Memo("opendock-market-page", version, () => renderPage(view));
    },
  });

  ctx.AddCommand({
    id: "open",
    title: t("commandOpen"),
    description: t("description"),
    keywords: "plugins market extensions install uninstall opendock 插件 市场 安装 卸载",
    slash: { name: "market" },
    run: () => {
      state.mode = "all";
      state.page = 0;
      if (!state.catalog && !state.loading) void loadCatalog(false);
      if (!state.installed.length) void loadInstalled();
      changed.Fire();
      Layout.OpenSettings(PAGE_ID);
    },
  });

  ctx.AddCommand({
    id: "installed",
    title: t("commandInstalled"),
    keywords: "plugins installed market uninstall 插件 已安装 卸载",
    slash: { name: "market-installed" },
    run: () => {
      state.mode = "installed";
      void loadInstalled();
      changed.Fire();
      Layout.OpenSettings(PAGE_ID);
    },
  });

  task.spawn(async () => {
    await Promise.all([loadCatalog(false), loadInstalled()]);
  });
});
