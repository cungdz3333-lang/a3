// Điều hướng hai tầng. Mỗi nút chỉ điều khiển danh sách ngay bên cạnh.
const find = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));
const mobile = matchMedia("(max-width: 1140px)");
const toggle = find("#toggle");
const menu = find("#menu");
function branchState(item, state) {
  item.classList.toggle("open", state);
  const button = item.querySelector(":scope > button");
  button.setAttribute("aria-expanded", state);
  button.querySelector("i").className = state ? "fa-solid fa-minus" : "fa-solid fa-plus";
  if (!state) item.querySelectorAll("li.open").forEach((child) => branchState(child, false));
}
function showMenu(state) {
  all("#menu>li.open").forEach((li) => branchState(li, false));
  menu.classList.toggle("open", state);
  toggle.setAttribute("aria-expanded", state);
  toggle.setAttribute("aria-label", state ? "Đóng menu" : "Mở menu");
  toggle.firstElementChild.className = "fa-solid " + (state ? "fa-xmark" : "fa-bars");
}
toggle.onclick = () => showMenu(!menu.classList.contains("open"));
all(".branch").forEach((li) => {
  const button = li.querySelector(":scope>button");
  function expand() {
    li.parentElement.querySelectorAll(":scope>li.open").forEach((el) => {
      if (el !== li) branchState(el, false);
    });
    branchState(li, true);
  }
  // Khi dùng bàn phím, Tab đến tên mục cũng mở được menu con.
  const link = li.querySelector(":scope > a");
  link.onfocus = () => {
    if (!mobile.matches && link.matches(":focus-visible")) expand();
  };
  li.onpointerenter = (e) => {
    if (!mobile.matches && e.pointerType === "mouse") expand();
  };
  li.onpointerleave = (e) => {
    if (!mobile.matches && e.pointerType === "mouse") branchState(li, false);
  };
  button.onclick = () => (li.classList.contains("open") ? branchState(li, false) : expand());
  li.onfocusout = (e) => {
    if (!mobile.matches && !li.contains(e.relatedTarget)) branchState(li, false);
  };
});
mobile.onchange = () => showMenu(false);
document.addEventListener("click", (e) => {
  if (!e.target.closest("header") || e.target.closest("a")) showMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") showMenu(false);
});

// Dùng chung cho trình chiếu, danh sách tin và ảnh phóng to.
function controls(box, move) {
  box.querySelectorAll(".arrows button").forEach((btn, i) => (btn.onclick = () => move(i ? 1 : -1)));
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") move(1);
    if (e.key === "ArrowLeft") move(-1);
  });
  let x, y;
  box.addEventListener(
    "touchstart",
    (e) => {
      x = e.touches[0].clientX;
      y = e.touches[0].clientY;
    },
    { passive: true },
  );
  box.addEventListener(
    "touchend",
    (e) => {
      const dx = e.changedTouches[0].clientX - x,
        dy = e.changedTouches[0].clientY - y;
      if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.4)) move(dx < 0 ? 1 : -1);
    },
    { passive: true },
  );
}
const hero = find(".hero");
if (hero) {
  const slides = all(".slide"),
    steps = all(".steps button");
  let current = 0;
  function go(n) {
    current = (n + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle("current", i === current);
      slide.inert = i !== current;
      steps[i].setAttribute("aria-pressed", i === current);
    });
  }
  steps.forEach((btn, i) => (btn.onclick = () => go(i)));
  controls(hero, (dx) => go(current + dx));
  // Không chuyển tự động khi người dùng đang đọc bài hoặc tập trung vào liên kết.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setInterval(() => {
      if (
        !document.hidden &&
        !find("dialog[open]") &&
        !find(".slide a:focus") &&
        hero.getBoundingClientRect().bottom > 0
      )
        go(current + 1);
    }, 7500);
  }
}

// Chọn số tin hiển thị dựa trên chiều rộng, đặt trong biến --count ở CSS.
const box = find(".newsbox"),
  reader = find("#reader");
if (box) {
  const track = find(".track"),
    cards = all(".story"),
    more = find("#allnews");
  let start = 0;
  function render() {
    const count = Number(getComputedStyle(box).getPropertyValue("--count"));
    const expanded = box.classList.contains("expanded");
    if (start > cards.length - count) start = 0;
    if (start < 0) start = cards.length - count;
    const gap = parseFloat(getComputedStyle(track).columnGap);
    track.style.transform =
      "translateX(-" + (expanded ? 0 : start * (cards[0].getBoundingClientRect().width + gap)) + "px)";
    cards.forEach((card, i) => (card.inert = !expanded && (i < start || i >= start + count)));
  }
  controls(box, (step) => {
    if (!box.classList.contains("expanded")) {
      start += step;
      render();
    }
  });
  more.onclick = () => {
    const expanded = box.classList.toggle("expanded");
    more.setAttribute("aria-expanded", expanded);
    more.firstChild.textContent = expanded ? "Thu gọn " : "Tất cả tin tức ";
    start = 0;
    render();
  };
  window.addEventListener("resize", render);
  render();

  // Liên kết #tin-... mở bài ngay tại chỗ và có thể dùng từ trang giới thiệu.
  const articles = all("[data-news]");
  let selected = 0;
  function display() {
    const pos = articles.findIndex((el) => el.dataset.news === location.hash.slice(1));
    if (pos < 0) {
      reader.close();
      return;
    }
    selected = pos;
    articles.forEach((el, i) => (el.hidden = i !== selected));
    if (!reader.open) reader.showModal();
    reader.scrollTop = 0;
  }
  function change(step) {
    const n = (selected + step + articles.length) % articles.length;
    history.replaceState(null, "", "#" + articles[n].dataset.news);
    display();
  }
  find("#reader .prev").onclick = () => change(-1);
  find("#reader .next").onclick = () => change(1);
  reader.addEventListener("close", () => {
    if (location.hash.startsWith("#tin-") && location.hash !== "#tin-tuc")
      history.replaceState(null, "", location.pathname + location.search);
  });
  window.addEventListener("hashchange", display);
  display();
}

// Tìm theo tiêu đề bài, tên đơn vị và nội dung của cả hai trang.
const finder = find("#finder"),
  field = find("#finder input"),
  results = find(".results");
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
const entries = new Map();
function addEntry(path, name) {
  const href = new URL(path, location.href).href;
  if (!entries.has(href)) entries.set(href, name.trim().replace(/\s+/g, " "));
}
all("#menu a,.story,footer .footgrid a").forEach((a) =>
  addEntry(a.href, a.querySelector("h3")?.textContent || a.textContent),
);
all("main section[id],.album").forEach((el) => addEntry("#" + el.id, el.querySelector("h2,h3").textContent));
function search() {
  results.replaceChildren();
  const q = normalize(field.value);
  for (const [href, title] of entries) {
    if (!normalize(title).includes(q)) continue;
    const link = document.createElement("a");
    link.href = href;
    link.textContent = title;
    const icon = document.createElement("i");
    icon.className = "fa-solid fa-arrow-right";
    link.append(icon);
    link.onclick = () => finder.close();
    results.append(link);
  }
  if (!results.childElementCount) results.textContent = "Không tìm thấy kết quả. Hãy thử từ khóa khác.";
}
field.oninput = search;
field.onkeydown = (e) => {
  if (e.key === "Enter") results.firstElementChild?.click();
};
find("#search").onclick = () => {
  showMenu(false);
  field.value = "";
  search();
  finder.showModal();
  field.focus();
};
all("dialog").forEach((dialog) => {
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
});

// Phóng to và duyệt từng nhóm ảnh.
const viewer = find("#viewer");
let photos = [],
  index = 0;
function changePhoto(step) {
  index = (index + step + photos.length) % photos.length;
  const photo = photos[index],
    full = viewer.querySelector("img");
  full.src = photo.src;
  full.alt = photo.alt;
  viewer.querySelector("strong").textContent = photo.alt;
}
all(".gallery,.mosaic").forEach((album) => {
  album.querySelectorAll("button").forEach(
    (btn, i) =>
      (btn.onclick = () => {
        photos = Array.from(album.querySelectorAll("img"));
        index = i;
        changePhoto(0);
        viewer.showModal();
      }),
  );
});
controls(viewer, changePhoto);

// Thanh nội dung và nút lên đầu trang.
const tabs = all(".tabs a");
function onScroll() {
  find(".back").classList.toggle("show", scrollY > 440);
  if (!tabs.length) return;
  let selected = tabs[0];
  tabs.forEach((a) => {
    if (find(a.hash).getBoundingClientRect().top <= 150) selected = a;
  });
  if (!selected.classList.contains("active")) {
    tabs.forEach((a) => a.classList.toggle("active", a === selected));
    const bar = selected.parentElement;
    bar.scrollLeft = selected.offsetLeft - (bar.clientWidth - selected.offsetWidth) / 2;
  }
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Tuyết mặc định, không chặn click hoặc thao tác vuốt.
const flakes = find("#flakes");
for (let i = 0; i < Math.min(58, innerWidth / 24); i++) {
  const dot = document.createElement("span");
  dot.style.left = Math.random() * 100 + "%";
  dot.style.width = dot.style.height = 2 + Math.random() * 3 + "px";
  dot.style.opacity = 0.35 + Math.random() * 0.5;
  dot.style.animationDuration = 9 + Math.random() * 13 + "s";
  dot.style.animationDelay = -Math.random() * 25 + "s";
  flakes.append(dot);
}

// Chỉ mục liên trang để tìm trong cả hai tệp HTML khi không có máy chủ.
[
  ["index.html#tin-hoc-lieu", "Giảng viên thiết kế bài giảng số và thực hành sử dụng AI có trách nhiệm"],
  ["index.html#tin-phieng-den", "Thầy trò Khoa Khoa học Thể dục thể thao đến với học sinh Phiêng Đén"],
  ["index.html#tin-stem", "Hai tiết học STEM qua góc nhìn của giáo viên trung học cơ sở"],
  ["index.html#tin-hoi-thi", "Sinh viên trường giành giải Nhì hội thi tìm hiểu pháp luật khu vực miền Bắc"],
  ["index.html#tin-intense", "Sinh viên trao đổi về học bổng INTENSE và cơ hội học tập tại Đài Loan"],
  ["index.html#tin-phong-van", "Sinh viên Tiếng Trung Quốc phỏng vấn thực tập với 12 doanh nghiệp"],
  ["index.html#tin-su-pham-so", "Vai trò của người dạy trong lớp học có trí tuệ nhân tạo"],
  ["index.html#tin-ban-doc", "Hội nghị bạn đọc 2026 lắng nghe ý kiến người học về học liệu số"],
  [
    "index.html#tin-giang-vien-stem",
    "Viện Nghiên cứu Khoa học và Ứng dụng hợp tác bồi dưỡng giảng viên STEM",
  ],
  ["gioi-thieu.html#giang-duong", "Giảng đường và khu nhà học"],
  ["gioi-thieu.html#hoi-truong", "Hội trường và không gian hội thảo"],
  ["gioi-thieu.html#thu-vien", "Thư viện và phòng tự học"],
  ["gioi-thieu.html#ky-tuc-xa", "Ký túc xá"],
  ["gioi-thieu.html#the-thao", "Sân vận động và nhà thi đấu"],
  ["gioi-thieu.html#gdqp", "Trung tâm Giáo dục Quốc phòng và An ninh"],
  ["gioi-thieu.html#goc-truong", "Cảnh quan và những góc sân trường"],
  ["gioi-thieu.html#gia-tri", "Giá trị cốt lõi"],
  ["gioi-thieu.html#sau-dai-hoc", "Đào tạo sau đại học"],
  ["index.html#tham-quan", "Một vòng khuôn viên trường"],
].forEach(([path, title]) => addEntry(path, title));
