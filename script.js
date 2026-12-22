const isCharPage = location.pathname.includes("/char/");
const basePath = isCharPage ? "../../" : "";

//キャラ一覧
const grid = document.getElementById("grid");
if (grid) {
    let draggedCard = null;
    fetch(basePath + "characters.json")
        .then(response => response.json())
        .then(characters => {
            for (let i = characters.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [characters[i], characters[j]] = [characters[j], characters[i]];
            }
            characters.forEach(character => {
                const card = document.createElement("a");
                card.className = "card";
                card.href = character.link;
                const img = document.createElement("img");
                img.src = character.image;
                img.alt = character.name;
                img.loading = "lazy";
                const overlay = document.createElement("div");
                overlay.className = "card-overlay";
                const name = document.createElement("span");
                name.className = "chara-name";
                name.textContent = character.name;
                overlay.appendChild(name);
                card.appendChild(img);
                card.appendChild(overlay);
                grid.appendChild(card);
            });
            const isTouchDevice = "ontouchstart" in window;
            if (!isTouchDevice) {
                new Sortable(grid, {
                    animation: 150,
                    ghostClass: "sortable-ghost",
                    dragClass: "sortable-drag",
                    onStart: () => { grid.classList.add("dragging"); },
                    onEnd: () => { grid.classList.remove("dragging"); }
                });
            }
        });
}

// ヘッダー
fetch(basePath + "header.html")
    .then(r => r.text())
    .then(t => {
        const el = document.getElementById("header");
        if (el) el.innerHTML = t;
    });

// フッター
fetch(basePath + "footer.html")
    .then(r => r.text())
    .then(t => {
        const el = document.getElementById("footer");
        if (el) el.innerHTML = t;
    });

// キャラページ用フッター
fetch(basePath + "footer_char.html")
    .then(r => r.text())
    .then(t => {
        const el = document.getElementById("footer_char");
        if (el) el.innerHTML = t;
    });

// ライトボックス
const images = document.querySelectorAll(".gallery img");
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");

if (lightbox && lightboxImg) {
    images.forEach(img => {
        img.addEventListener("click", () => {
            lightboxImg.src = img.src;
            lightbox.classList.add("active");
        });
    });

    lightbox.addEventListener("click", () => {
        lightbox.classList.remove("active");
    });
}
// 個別HTMLは管理画面の読み込み元でもあるため、表示時だけ組み替える。
function showProfile(table) {
    const title = table.previousElementSibling;
    if (!title?.matches("h1")) return;
    const rows = Array.from(table.rows);
    const description = rows.pop()?.cells[0];
    if (!description || ![0, 2].includes(rows.length)) return;

    const lines = cell => Array.from(cell.childNodes, node =>
        node.nodeName === "BR" ? "\n" : node.textContent.trim()
    ).join("").split("\n").map(line => line.trim()).filter(Boolean);
    const fields = rows.length ? Array.from(rows[0].cells, (label, i) => ({
        label: label.textContent.trim(),
        values: lines(rows[1].cells[i])
    })).filter(field => field.values.length) : [];
    const name = fields.find(field => field.label === "名前");
    const profile = document.createElement("section");
    profile.className = "profile";
    function add(parent, tag, text, className) {
        const el = document.createElement(tag);
        if (className) el.className = className;
        el.textContent = text;
        parent.append(el);
        return el;
    }

    const heading = title.textContent.trim();
    const [mainName, ...aliases] = name?.values ?? [heading];
    if (name && heading && heading !== mainName) {
        const caption = add(profile, "p", heading, "profile-title");
        caption.dataset.headingColor = "red";
        async function applyColor(mode, cover) {
            if (mode && mode !== "auto") {
                caption.dataset.headingColor = mode;
            } else if (cover) {
                const {detectColor} = await import("./heading-color.js");
                caption.dataset.headingColor = await detectColor(basePath + cover);
            }
        }
        // 旧データには同じidがあるため、個別ページのフォルダー名で照合する。
        if (isCharPage) {
            const slug = location.pathname.split("/char/")[1].split("/")[0];
            fetch(basePath + "characters.json", {cache: "no-cache"})
                .then(response => response.json())
                .then(rows => {
                    const card = rows.find(row => row.link?.split("/")[1] === slug);
                    return applyColor(card?.headingColor, card?.image);
                })
                .catch(() => { /* 一覧を取得できない場合も標準色で表示 */ });
        } else {
            applyColor(title.dataset.headingColor, title.dataset.cover).catch(() => {});
        }
    }
    const parts = mainName.match(/^(.+?)\s+([（(].+[）)])$/);
    const h1 = add(profile, "h1", "");
    (parts ? parts[1] : mainName).split("・").forEach((word, index) => {
        if (index) h1.append("・", document.createElement("wbr"));
        h1.append(word);
    });
    if (parts) add(h1, "span", parts[2]);
    if (aliases.length) add(profile, "p", aliases.join("\n"), "profile-alias");

    const facts = fields.filter(field => field !== name);
    if (facts.length) {
        const list = add(profile, "dl", "");
        for (const {label, values} of facts) {
            const item = add(list, "div", "");
            add(item, "dt", label);
            add(item, "dd", values.join("・"));
        }
    }
    const notes = lines(description);
    if (notes.length) {
        const body = add(profile, "div", "", "profile-description");
        for (const line of notes) add(body, "p", line.replace(/^・\s*/, ""));
    }
    title.replaceWith(profile);
    table.remove();
}

const profileTable = document.querySelector("main > h1 + table");
if (profileTable) showProfile(profileTable);
