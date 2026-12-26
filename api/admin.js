// API quản trị (Vercel Serverless Function). Mật khẩu và token GitHub chỉ nằm trên máy chủ.
// Biến môi trường: ADMIN_USERNAME, ADMIN_PASSWORD, SESSION_SECRET, GITHUB_TOKEN
// Tùy chọn: GITHUB_REPO (mặc định PD-141/web), GITHUB_BRANCH (mặc định: nhánh đang deploy)
const crypto = require("crypto");

const COOKIE = "pd_admin";
const MAX_AGE = 60 * 60 * 24 * 400; // giữ đăng nhập (trình duyệt cho tối đa 400 ngày, tự gia hạn mỗi lần mở)

// Không cho sửa các tệp chạy trên máy chủ: ai sửa được chúng sẽ đọc được mật khẩu và token
const LOCKED = [/^api\//i, /^\.github\//i, /^\.git/i, /^vercel\.json$/i, /^package(-lock)?\.json$/i, /^middleware\./i];
const SHA = /^[0-9a-f]{40}$/;

const sha256 = (text) => crypto.createHash("sha256").update(String(text)).digest();
const same = (a, b) => crypto.timingSafeEqual(sha256(a), sha256(b));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function settings() {
  const env = process.env;
  const problems = [];
  if (!env.ADMIN_USERNAME) problems.push("ADMIN_USERNAME");
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 10) problems.push("ADMIN_PASSWORD (từ 10 ký tự)");
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) problems.push("SESSION_SECRET (từ 32 ký tự)");
  if (problems.length) throw fail(500, `Chưa cài đặt biến trên Vercel: ${problems.join(", ")}`);
  return env;
}

// Đổi tên đăng nhập / mật khẩu / SESSION_SECRET sẽ đăng xuất mọi thiết bị
function sign(payload, env) {
  const key = [env.SESSION_SECRET, env.ADMIN_USERNAME, env.ADMIN_PASSWORD].join("\n");
  return crypto.createHmac("sha256", key).update(payload).digest("base64url");
}

function makeToken(env) {
  const payload = String(Date.now() + MAX_AGE * 1000);
  return `${payload}.${sign(payload, env)}`;
}

function isLoggedIn(req, env) {
  const match = new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`).exec(req.headers.cookie || "");
  if (!match) return false;
  const [payload, mac] = match[1].split(".");
  return Boolean(mac) && same(mac, sign(payload, env)) && Number(payload) > Date.now();
}

function setCookie(res, value, maxAge) {
  res.setHeader("Set-Cookie", `${COOKIE}=${value}; Path=/api; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`);
}

function target() {
  const env = process.env;
  const repo = env.GITHUB_REPO || "PD-141/web";
  const branch = env.GITHUB_BRANCH || env.VERCEL_GIT_COMMIT_REF;
  if (!env.GITHUB_TOKEN) throw fail(500, "Chưa cài đặt GITHUB_TOKEN trên Vercel");
  if (!branch) throw fail(500, "Chưa biết nhánh cần cập nhật: hãy thêm biến GITHUB_BRANCH trên Vercel");
  return { repo, branch, token: env.GITHUB_TOKEN };
}

async function github(t, path, method = "GET", body) {
  const response = await fetch(`https://api.github.com/repos/${t.repo}/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${t.token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "pd-admin"
    },
    body: body && JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw fail(502, `GitHub ${response.status}: ${data.message || "lỗi"}`);
  return data;
}

async function snapshot(t) {
  const ref = await github(t, `git/ref/heads/${encodeURIComponent(t.branch)}`);
  const commit = await github(t, `git/commits/${ref.object.sha}`);
  const tree = await github(t, `git/trees/${commit.tree.sha}?recursive=1`);
  const files = tree.tree.filter((item) => item.type === "blob");
  return { head: ref.object.sha, tree: commit.tree.sha, files };
}

function checkPath(path) {
  const parts = typeof path === "string" ? path.split("/") : [];
  if (!parts.length || parts.some((part) => !part || part === "." || part === "..") || path.includes("\\")) {
    throw fail(400, `Đường dẫn không hợp lệ: ${path}`);
  }
  if (LOCKED.some((rule) => rule.test(path))) throw fail(403, `Tệp bị khóa, chỉ sửa trên GitHub: ${path}`);
}

const actions = {
  async status(t) {
    const snap = await snapshot(t);
    const site = snap.files.find((file) => file.path === "data/site.json");
    const siteJson = site
      ? Buffer.from((await github(t, `git/blobs/${site.sha}`)).content, "base64").toString("utf8")
      : "{}";
    return {
      repo: t.repo,
      branch: t.branch,
      head: snap.head,
      site: siteJson,
      files: snap.files.map(({ path, size, sha }) => ({ path, size, sha }))
        .filter((file) => !LOCKED.some((rule) => rule.test(file.path)))
    };
  },

  async read(t, { sha }) {
    if (!SHA.test(sha)) throw fail(400, "Mã tệp không hợp lệ");
    return { content: (await github(t, `git/blobs/${sha}`)).content };
  },

  async history(t) {
    const list = await github(t, `commits?sha=${encodeURIComponent(t.branch)}&per_page=15`);
    return {
      commits: list.map((item) => ({
        sha: item.sha,
        message: item.commit.message.split("\n")[0],
        date: item.commit.author.date
      }))
    };
  },

  // Đưa nội dung web về một commit cũ bằng một commit mới (không xóa lịch sử)
  async restore(t, { head, sha }) {
    if (!SHA.test(sha)) throw fail(400, "Mã phiên bản không hợp lệ");
    const snap = await snapshot(t);
    if (snap.head !== head) throw fail(409, "Kho đã có bản mới hơn. Hãy đóng rồi mở lại bảng.");
    const commit = await github(t, `git/commits/${sha}`);
    const old = (await github(t, `git/trees/${commit.tree.sha}?recursive=1`)).tree.filter((item) => item.type === "blob");
    const open = (path) => !LOCKED.some((rule) => rule.test(path));
    const now = new Map(snap.files.map((file) => [file.path, file.sha]));
    const before = new Set(old.map((file) => file.path));
    const tree = [
      ...old.filter((file) => open(file.path) && now.get(file.path) !== file.sha)
        .map((file) => ({ path: file.path, mode: file.mode, type: "blob", sha: file.sha })),
      ...snap.files.filter((file) => open(file.path) && !before.has(file.path))
        .map((file) => ({ path: file.path, mode: "100644", type: "blob", sha: null }))
    ];
    if (!tree.length) throw fail(400, "Bản này giống bản đang dùng");
    const newTree = await github(t, "git/trees", "POST", { base_tree: snap.tree, tree });
    const next = await github(t, "git/commits", "POST", {
      message: `admin: khôi phục về ${sha.slice(0, 7)}`,
      tree: newTree.sha,
      parents: [snap.head]
    });
    await github(t, `git/refs/heads/${encodeURIComponent(t.branch)}`, "PATCH", { sha: next.sha, force: false });
    return { head: next.sha };
  },

  // changes: [{ path, content (base64) }] để thêm/sửa, [{ path, remove: true }] để xóa
  async publish(t, { head, changes }) {
    if (!Array.isArray(changes) || !changes.length) throw fail(400, "Không có thay đổi nào");
    changes.forEach((change) => checkPath(change.path));

    const snap = await snapshot(t);
    if (snap.head !== head) throw fail(409, "Kho đã có bản mới hơn. Hãy đóng rồi mở lại bảng và làm lại.");

    const tree = [];
    for (const change of changes) {
      let sha = null;
      if (!change.remove) {
        const body = { content: change.content, encoding: "base64" };
        sha = (await github(t, "git/blobs", "POST", body)).sha;
      }
      tree.push({ path: change.path, mode: "100644", type: "blob", sha });
    }

    const newTree = await github(t, "git/trees", "POST", { base_tree: snap.tree, tree });
    const names = changes.map((change) => change.path).join(", ");
    const commit = await github(t, "git/commits", "POST", {
      message: `admin: cập nhật ${names}`.slice(0, 200),
      tree: newTree.sha,
      parents: [snap.head]
    });
    await github(t, `git/refs/heads/${encodeURIComponent(t.branch)}`, "PATCH", { sha: commit.sha, force: false });
    return { head: commit.sha };
  }
};

module.exports = async function handler(req, res) {
  const reply = (status, body) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify(body));
  };

  try {
    if (req.method !== "POST") return reply(405, { error: "Chỉ nhận POST" });
    if (!String(req.headers["content-type"]).startsWith("application/json")) {
      return reply(415, { error: "Sai kiểu dữ liệu" });
    }
    const env = settings();
    const body = (typeof req.body === "string" ? JSON.parse(req.body) : req.body) || {};

    if (body.action === "login") {
      const userOk = same(body.username || "", env.ADMIN_USERNAME);
      const passOk = same(body.password || "", env.ADMIN_PASSWORD);
      if (!userOk || !passOk) {
        await sleep(1500); // làm chậm việc dò mật khẩu
        return reply(401, { error: "Sai tài khoản hoặc mật khẩu" });
      }
      setCookie(res, makeToken(env), MAX_AGE);
      return reply(200, { ok: true });
    }

    if (body.action === "logout") {
      setCookie(res, "", 0);
      return reply(200, { ok: true });
    }

    if (!isLoggedIn(req, env)) return reply(401, { error: "Chưa đăng nhập" });
    if (!Object.prototype.hasOwnProperty.call(actions, body.action)) return reply(400, { error: "Lệnh không tồn tại" });

    setCookie(res, makeToken(env), MAX_AGE);
    return reply(200, await actions[body.action](target(), body));
  } catch (error) {
    return reply(error.status || 500, { error: error.message });
  }
};
