const API = "";
let state = { catalog: null, actor: null, speciesFilter: "all" };

function token() {
  return localStorage.getItem("petrealm_admin_token") || "";
}

async function api(path, options = {}) {
  const headers = Object.assign(
    { "Content-Type": "application/json" },
    options.headers || {},
  );
  if (token()) {
    headers.Authorization = `Bearer ${token()}`;
  }
  const res = await fetch(`${API}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `http_${res.status}`);
  }
  return data;
}

function showApp(on) {
  document.getElementById("login").classList.toggle("hidden", on);
  document.getElementById("app").classList.toggle("hidden", !on);
}

function switchTab(name) {
  document.querySelectorAll(".tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === name);
  });
  document.querySelectorAll(".tab-pane").forEach((p) => {
    p.classList.toggle("hidden", p.id !== `tab-${name}`);
  });
}

document.querySelectorAll(".tab").forEach((btn) => {
  btn.onclick = () => {
    switchTab(btn.dataset.tab);
    if (btn.dataset.tab === "audit") loadAudit();
  };
});

document.getElementById("btnLogin").onclick = async () => {
  const secret = document.getElementById("secret").value;
  const username = document.getElementById("username").value.trim();
  try {
    const body = { secret };
    if (username) body.username = username;
    const res = await api("/api/v1/admin/login", {
      method: "POST",
      body: JSON.stringify(body),
    });
    localStorage.setItem("petrealm_admin_token", res.token);
    state.actor = res.actor;
    showApp(true);
    await refresh();
  } catch {
    alert("登录失败");
  }
};

document.getElementById("btnLogout").onclick = () => {
  localStorage.removeItem("petrealm_admin_token");
  showApp(false);
};

function renderPartners(catalog, listed) {
  const set = new Set(listed);
  const filter = state.speciesFilter;
  const box = document.getElementById("partnerFoods");
  box.innerHTML = catalog.foods
    .filter((f) => f.deliver_qty > 0 && !f.own_brand)
    .filter((f) => filter === "all" || f.species === filter)
    .map(
      (f) => `
    <label class="partner-row">
      <input type="checkbox" data-sku="${f.sku}" ${set.has(f.sku) ? "checked" : ""} />
      <span><strong>${f.brand_zh}</strong> ${f.product_zh}
      <span class="tag">${f.species === "dog" ? "犬" : "猫"}</span><br/>
      <span class="sub">${f.benefit_zh} · ${f.sku}</span></span>
    </label>`,
    )
    .join("");
}

function skuRowsHtml(catalog) {
  const rows = [];
  for (const h of catalog.hardware_skus) {
    const ov = h.override || {};
    rows.push({
      sku: h.sku,
      name: h.name,
      type: h.item_type,
      price: ov.price_cents ?? h.price_cents,
      hidden: ov.shop_hidden === true,
      note: ov.admin_note || "",
    });
  }
  for (const f of catalog.foods) {
    if (f.own_brand && f.deliver_qty === 0) continue;
    const ov = f.override || {};
    rows.push({
      sku: f.sku,
      name: `${f.brand_zh} ${f.product_zh}`,
      type: f.species === "all" ? "food" : `food_${f.species}`,
      price: ov.price_cents ?? f.price_cents,
      hidden: ov.shop_hidden === true,
      note: ov.admin_note || "",
    });
  }
  return rows
    .map(
      (r) => `<tr data-sku="${r.sku}">
      <td><code>${r.sku}</code></td>
      <td>${r.name}</td>
      <td>${r.type}</td>
      <td><input class="sku-price" type="number" value="${r.price}" min="0" /></td>
      <td><input class="sku-hidden" type="checkbox" ${r.hidden ? "checked" : ""} /></td>
      <td><input class="sku-note" value="${r.note.replace(/"/g, "&quot;")}" /></td>
    </tr>`,
    )
    .join("");
}

async function loadAudit() {
  try {
    const data = await api("/api/v1/admin/audit?limit=150");
    document.getElementById("auditRows").innerHTML = data.audit
      .map(
        (a) => `<tr>
        <td>${a.at}</td>
        <td>${a.actor_id} <span class="sub">(${a.actor_role})</span></td>
        <td>${a.action}</td>
        <td><code>${JSON.stringify(a.detail)}</code></td>
      </tr>`,
      )
      .join("");
  } catch (e) {
    document.getElementById("auditRows").innerHTML = `<tr><td colspan="4">${e.message}</td></tr>`;
  }
}

async function loadUsers() {
  try {
    const data = await api("/api/v1/admin/users");
    document.getElementById("userRows").innerHTML = data.users
      .map(
        (u) => `<tr>
        <td>${u.user_id}</td>
        <td>${u.display_name}</td>
        <td>${u.role}</td>
        <td>${u.disabled ? "停用" : "正常"}</td>
        <td>
          ${u.disabled ? "" : `<button class="ghost btn-disable" data-id="${u.user_id}">停用</button>`}
        </td>
      </tr>`,
      )
      .join("");
    document.querySelectorAll(".btn-disable").forEach((btn) => {
      btn.onclick = async () => {
        await api(`/api/v1/admin/users/${btn.dataset.id}`, {
          method: "PATCH",
          body: JSON.stringify({ disabled: true }),
        });
        await loadUsers();
      };
    });
  } catch {
    document.getElementById("userRows").innerHTML =
      "<tr><td colspan='5'>无权限或加载失败</td></tr>";
  }
}

async function refresh() {
  const me = await api("/api/v1/admin/me");
  state.actor = me.actor;
  document.getElementById("actorBadge").textContent =
    `${me.actor.display_name} · ${me.actor.role}`;

  const overview = await api("/api/v1/admin/overview");
  const catalog = await api("/api/v1/admin/catalog");
  const worlds = await api("/api/v1/admin/worlds?limit=120");
  state.catalog = catalog;

  const s = overview.counts;
  document.getElementById("stats").innerHTML = [
    ["账号", s.accounts],
    ["境", s.worlds],
    ["宠物", s.pets],
    ["订单", s.orders],
    ["库存行", s.inventory_rows],
    ["合作上架", overview.platform.partner_food_listed.length],
  ]
    .map(
      ([k, v]) =>
        `<div class="stat"><div class="sub">${k}</div><strong>${v}</strong></div>`,
    )
    .join("");

  document.getElementById("shopPreview").innerHTML = catalog.shop_preview
    .map(
      (f) =>
        `<li>${f.name} — ${f.benefit_zh} · ¥${(f.price_cents / 100).toFixed(2)}</li>`,
    )
    .join("");

  renderPartners(catalog, overview.platform.partner_food_listed || []);
  document.getElementById("skuRows").innerHTML = skuRowsHtml(catalog);

  document.getElementById("worldRows").innerHTML = worlds.worlds
    .map(
      (w) => `<tr>
      <td>${w.realm_id}</td>
      <td>${w.host_mode}</td>
      <td>${w.device_online ? "在线" : "离线"} ${w.device_id || "-"}</td>
      <td>${w.gps_city || "-"}</td>
      <td><code>${w.owner_id}</code></td>
    </tr>`,
    )
    .join("");

  const grantSelect = document.getElementById("grantSku");
  grantSelect.innerHTML = catalog.grantable
    .map((g) => `<option value="${g.sku}">${g.name} (${g.sku})</option>`)
    .join("");

  if (me.actor.role === "super") {
    await loadUsers();
  }
}

document.querySelectorAll('input[name="speciesFilter"]').forEach((el) => {
  el.onchange = () => {
    state.speciesFilter = el.value;
    if (state.catalog) {
      api("/api/v1/admin/overview").then((overview) => {
        renderPartners(
          state.catalog,
          overview.platform.partner_food_listed || [],
        );
      });
    }
  };
});

document.getElementById("btnSavePartners").onclick = async () => {
  try {
    const checked = [
      ...document.querySelectorAll("#partnerFoods input:checked"),
    ].map((el) => el.dataset.sku);
    await api("/api/v1/admin/partner-foods", {
      method: "POST",
      body: JSON.stringify({ partner_food_listed: checked }),
    });
    alert("已保存");
    await refresh();
  } catch (e) {
    alert(e.message || "保存失败");
  }
};

document.getElementById("btnSaveSkus").onclick = async () => {
  const overrides = {};
  document.querySelectorAll("#skuRows tr[data-sku]").forEach((row) => {
    const sku = row.dataset.sku;
    const price = Number(row.querySelector(".sku-price").value);
    const hidden = row.querySelector(".sku-hidden").checked;
    const note = row.querySelector(".sku-note").value.trim();
    overrides[sku] = {
      price_cents: price,
      shop_hidden: hidden,
      ...(note ? { admin_note: note } : {}),
    };
  });
  try {
    await api("/api/v1/admin/sku-overrides", {
      method: "POST",
      body: JSON.stringify({ sku_overrides: overrides }),
    });
    alert("SKU 已更新");
    await refresh();
  } catch (e) {
    alert(e.message || "失败");
  }
};

document.getElementById("btnGrant").onclick = async () => {
  const owner_id = document.getElementById("grantOwner").value.trim();
  const item_sku = document.getElementById("grantSku").value;
  const quantity = Number(document.getElementById("grantQty").value) || 1;
  try {
    await api("/api/v1/admin/inventory/grant", {
      method: "POST",
      body: JSON.stringify({ owner_id, item_sku, quantity }),
    });
    alert("已发放");
  } catch (e) {
    alert(e.message || "失败");
  }
};

document.getElementById("btnRefreshAudit").onclick = () => loadAudit();
document.getElementById("btnCreateUser").onclick = async () => {
  const user_id = document.getElementById("newUserId").value.trim();
  const display_name = document.getElementById("newDisplay").value.trim();
  const role = document.getElementById("newRole").value;
  const password = document.getElementById("newPassword").value;
  try {
    await api("/api/v1/admin/users", {
      method: "POST",
      body: JSON.stringify({ user_id, display_name, role, password }),
    });
    alert("已创建");
    document.getElementById("newPassword").value = "";
    await loadUsers();
  } catch (e) {
    alert(e.message || "失败");
  }
};

if (token()) {
  showApp(true);
  refresh()
    .then(() => loadAudit())
    .catch(() => showApp(false));
}