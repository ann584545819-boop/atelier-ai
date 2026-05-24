const form = document.querySelector("#style-form");
const photoInput = document.querySelector("#photo");
const previewWrap = document.querySelector("#preview-wrap");
const preview = document.querySelector("#preview");
const removePhoto = document.querySelector("#remove-photo");
const emptyState = document.querySelector("#empty-state");
const results = document.querySelector("#results");
const resultTitle = document.querySelector("#result-title");
const imageGallery = document.querySelector("#image-gallery");
const copywriting = document.querySelector("#copywriting");
const copyResult = document.querySelector("#copy-result");
const downloadResult = document.querySelector("#download-result");
const orderList = document.querySelector("#order-list");
const clearOrders = document.querySelector("#clear-orders");
const trialCount = document.querySelector("#trial-count");
const generateButton = document.querySelector("#generate-button");

const STORAGE_KEY = "atelier-ai-orders-v2";
const TRIAL_KEY = "atelier-ai-trials-v2";
const STARTING_TRIALS = 3;
let currentImage = "";
let currentText = "";

const notes = {
  "商品主图": "突出商品轮廓、材质和干净背景，适合主图或橱窗。",
  "细节图": "放大面料、纹理、五金和版型细节，适合详情页展示。",
  "模特上身图": "呈现亚洲模特上身效果，帮助判断穿着比例。",
  "外模上身图": "呈现欧美外模棚拍质感，适合轻奢品牌调性。",
  "搭配组合图": "把上衣、下装、鞋包和配饰做成成套购买建议。",
};

function readOrders() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveOrders(orders) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders.slice(0, 8)));
}

function getTrials() {
  const stored = localStorage.getItem(TRIAL_KEY);
  return stored === null ? STARTING_TRIALS : Number(stored);
}

function setTrials(value) {
  localStorage.setItem(TRIAL_KEY, String(Math.max(0, value)));
  renderTrials();
}

function renderTrials() {
  const left = getTrials();
  trialCount.textContent = `${left} 次`;
  generateButton.textContent = left > 0 ? "生成预览图" : "体验次数已用完";
  generateButton.disabled = left <= 0;
}

function renderOrders() {
  const orders = readOrders();
  if (!orders.length) {
    orderList.innerHTML = '<p class="empty-order">暂无生成作品。</p>';
    return;
  }

  orderList.innerHTML = orders
    .map(
      (order) => `
        <article class="order-item">
          ${order.image ? `<img src="${order.image}" alt="订单商品图" />` : "<div></div>"}
          <div>
            <strong>${order.category}</strong>
            <p>${order.style} / ${order.assets.join("、")}</p>
            <small>${order.channel || "电商详情页 4:5"}</small>
            <small>${order.time}</small>
          </div>
          <span class="status-pill">已生成</span>
        </article>
      `
    )
    .join("");
}

function selectedAssets(formData) {
  const assets = formData.getAll("assets");
  return assets.length ? assets : ["商品主图"];
}

function buildCopy(data) {
  return `这组图片以「${data.style}」为视觉方向，采用${data.scene}场景和${data.modelType}设定，适合${data.channel}。商品重点可突出：${data.features}。面向${data.customer}，建议使用简洁标题、干净背景和统一色调，让商品在不同发布渠道里保持一致的高级感。`;
}

function visualClass(asset) {
  if (asset.includes("模特")) return "model";
  if (asset.includes("组合")) return "combo";
  return "product";
}

function visualCard(asset, data, index) {
  const cls = visualClass(asset);
  const image = currentImage ? `<img class="visual-product" src="${currentImage}" alt="${asset}商品预览" />` : '<div class="visual-product"></div>';
  const model = cls === "model" ? '<div class="model-form"></div>' : "";
  const combo = cls === "combo" ? '<div class="combo-grid"><span></span><span></span><span></span><span></span></div>' : "";

  return `
    <article class="visual-card" data-index="${index}">
      <div class="visual-frame">
        <p class="visual-label">${asset}</p>
        ${model}
        ${combo || image}
        ${cls === "model" ? image : ""}
        <p class="visual-note">${data.style} / ${data.scene}</p>
      </div>
      <div class="visual-meta">
        <strong>${asset}</strong>
        <button type="button" data-download="${index}">下载预览</button>
      </div>
    </article>
  `;
}

function renderResult(data) {
  emptyState.hidden = true;
  results.hidden = false;
  resultTitle.textContent = `已生成 ${data.assets.length} 张预览图`;
  imageGallery.innerHTML = data.assets.map((asset, index) => visualCard(asset, data, index)).join("");
  copywriting.textContent = buildCopy(data);
  currentText = [
    "发布文案",
    buildCopy(data),
    "",
    "生成图片类型",
    ...data.assets.map((asset) => `- ${asset}: ${notes[asset] || "高级视觉素材"}`),
  ].join("\n");
}

function downloadVisual(index) {
  const card = imageGallery.querySelector(`[data-index="${index}"] .visual-frame`);
  if (!card) return;

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  const isDark = Number(index) % 2 === 1;
  ctx.fillStyle = isDark ? "#171512" : "#f7f3ec";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = isDark ? "#c3a56a" : "#8b713f";
  ctx.lineWidth = 3;
  ctx.strokeRect(54, 54, 972, 1242);
  ctx.fillStyle = isDark ? "#fffdf8" : "#0d0d0c";
  ctx.font = "52px Georgia";
  ctx.fillText(card.querySelector(".visual-label").textContent, 90, 140);
  ctx.font = "34px Arial";
  ctx.fillText(card.querySelector(".visual-note").textContent, 90, 1230);

  if (currentImage) {
    const img = new Image();
    img.onload = () => {
      const size = 560;
      ctx.fillStyle = "#fffdf8";
      ctx.fillRect(260, 360, size, size);
      ctx.drawImage(img, 290, 390, 500, 500);
      finishDownload(canvas, `atelier-preview-${Number(index) + 1}.png`);
    };
    img.src = currentImage;
    return;
  }

  ctx.fillStyle = isDark ? "#f0e7d9" : "#151412";
  ctx.fillRect(390, 360, 300, 560);
  finishDownload(canvas, `atelier-preview-${Number(index) + 1}.png`);
}

function finishDownload(canvas, filename) {
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = filename;
  link.click();
}

photoInput.addEventListener("change", () => {
  const file = photoInput.files && photoInput.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    currentImage = String(reader.result);
    preview.src = currentImage;
    previewWrap.hidden = false;
  };
  reader.readAsDataURL(file);
});

removePhoto.addEventListener("click", () => {
  photoInput.value = "";
  currentImage = "";
  preview.removeAttribute("src");
  previewWrap.hidden = true;
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const left = getTrials();
  if (left <= 0) return;

  const formData = new FormData(form);
  const data = {
    category: formData.get("category"),
    occasion: formData.get("occasion"),
    channel: formData.get("channel"),
    modelType: formData.get("modelType"),
    scene: formData.get("scene"),
    style: formData.get("style"),
    customer: formData.get("customer"),
    features: formData.get("features"),
    paidLead: document.querySelector("#paid-lead").checked,
    assets: selectedAssets(formData),
  };

  renderResult(data);
  setTrials(left - 1);

  const orders = readOrders();
  orders.unshift({
    ...data,
    image: currentImage,
    time: new Date().toLocaleString("zh-CN", { hour12: false }),
  });
  saveOrders(orders);
  renderOrders();
});

imageGallery.addEventListener("click", (event) => {
  const button = event.target.closest("[data-download]");
  if (!button) return;
  downloadVisual(button.dataset.download);
});

copyResult.addEventListener("click", async () => {
  if (!currentText) return;
  await navigator.clipboard.writeText(currentText);
  copyResult.title = "已复制";
  setTimeout(() => {
    copyResult.title = "复制文案";
  }, 1400);
});

downloadResult.addEventListener("click", () => {
  if (!currentText) return;
  const blob = new Blob([currentText], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "atelier-ai-script.txt";
  link.click();
  URL.revokeObjectURL(url);
});

clearOrders.addEventListener("click", () => {
  saveOrders([]);
  renderOrders();
});

renderTrials();
renderOrders();
