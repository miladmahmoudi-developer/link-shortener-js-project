// ========================
//  URL Shortener - نسخه کامل با کامنت
// ========================

const urlInput = document.getElementById("urlInput");
const expireSelect = document.getElementById("expireSelect");
const shortBtn = document.getElementById("shortBtn");

const resultBox = document.getElementById("resultBox");
const shortLink = document.getElementById("shortLink");

const historyList = document.getElementById("historyList");
const searchInput = document.getElementById("searchInput");

// ==================== متغیرهای اصلی ====================

// آرایه تاریخچه لینک‌ها - از localStorage خوانده می‌شود
let history = JSON.parse(localStorage.getItem("history")) || [];


// ==================== اعتبارسنجی URL ====================

/**
 * بررسی معتبر بودن لینک وارد شده توسط کاربر
 * @param {string} url - لینک وارد شده
 * @returns {Object} - نتیجه اعتبارسنجی (valid + message)
 */
function validateURL(url) {

    if (!url) {
        return {
            valid: false,
            message: "لطفاً یک لینک وارد کن"
        };
    }

    // بررسی شروع با http یا https
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
        return {
            valid: false,
            message: "لینک باید با http:// یا https:// شروع شود"
        };
    }

    // بررسی ساختار صحیح URL
    try {
        new URL(url);
    }
    catch {
        return {
            valid: false,
            message: "ساختار لینک صحیح نیست"
        };
    }

    return {
        valid: true
    };
}


// ==================== کوتاه کردن لینک ====================

/**
 * تابع اصلی کوتاه کردن لینک
 * شامل اعتبارسنجی، تولید کد تصادفی، ذخیره در تاریخچه و نمایش نتیجه
 */
async function shortenURL() {

    const url = urlInput.value.trim();

    // اعتبارسنجی ورودی
    const result = validateURL(url);

    if (!result.valid) {
        Swal.fire({
            icon: "warning",
            title: "ورودی نامعتبر",
            text: result.message,
            confirmButtonText: "باشه، اصلاح می‌کنم"
        });
        return;
    }

    try {
        // غیرفعال کردن دکمه در حین پردازش
        shortBtn.disabled = true;
        shortBtn.innerText = "در حال ساخت...";

        // شبیه‌سازی تأخیر برای تجربه کاربری بهتر
        await new Promise(resolve => setTimeout(resolve, 1500));

        // تولید کد تصادفی ۶ کاراکتری
        const randomCode = Math.random().toString(36).substring(2, 8);

        // ساخت لینک کوتاه
        const data = `${window.location.origin}?code=${randomCode}`;

        // فعال کردن دوباره دکمه
        shortBtn.disabled = false;
        shortBtn.innerText = "کوتاه کن";

        // نمایش بخش نتیجه
        resultBox.style.display = "block";
        shortLink.href = data;
        shortLink.innerText = data;

        // محاسبه زمان انقضا
        const expireHours = parseInt(expireSelect.value);
        let expiresAt = null;

        if (expireHours > 0) {
            expiresAt = Date.now() + expireHours * 60 * 60 * 1000;
        }

        // اضافه کردن لینک جدید به ابتدای تاریخچه
        history.unshift({
            id: Date.now(),
            code: randomCode,
            original: url,
            short: data,
            createdAt: new Date().toLocaleString(),
            expiresAt: expiresAt
        });

        // ذخیره‌سازی در مرورگر
        localStorage.setItem("history", JSON.stringify(history));

        // به‌روزرسانی نمایش تاریخچه
        renderHistory(history);

    } catch (error) {
        shortBtn.disabled = false;
        shortBtn.innerText = "کوتاه کن";

        Swal.fire({
            icon: "error",
            title: "خطا",
            text: "مشکلی رخ داده است"
        });
    }
}


// ==================== رویدادها ====================

// اتصال دکمه کوتاه کردن به تابع
shortBtn.addEventListener("click", shortenURL);


// ==================== مدیریت انقضا ====================

/**
 * بررسی اینکه آیا لینک منقضی شده است یا خیر
 * @param {Object} item - آیتم تاریخچه
 * @returns {boolean}
 */
function isExpired(item) {
    if (!item.expiresAt) return false;
    return Date.now() > item.expiresAt;
}


// ==================== نمایش تاریخچه ====================

/**
 * رندر کردن لیست تاریخچه لینک‌ها در صفحه
 * @param {Array} items - آرایه لینک‌ها برای نمایش
 */
function renderHistory(items) {
    historyList.innerHTML = "";

    items.forEach((item) => {
        const expired = isExpired(item);

        const li = document.createElement("li");
        li.className = expired ? "history-item expired" : "history-item";

        li.innerHTML = `
            <div class="link-info">
                <span class="original-link">${item.original}</span>
                <a class="short-link" href="${expired ? "#" : item.short}" 
                   target="_blank" 
                   onclick="handleLinkClick(event,'${item.short}', ${expired})">
                    ${expired ? "لینک منقضی شده" : item.short}
                </a>
                <small>${item.createdAt || "زمان ثبت نشده"}</small>

                <div class="timer" id="timer-${item.id}">
                    ${item.expiresAt ? `⏳ ${formatTime(item.expiresAt - Date.now())}` : "♾ بدون انقضا"}
                </div>

                <div class="btn-container">
                    <button class="share-btn" onclick="shareLink('${item.short}', ${expired})"> ⤴ </button>
                    <button class="delete-btn" onclick="deleteItem('${item.id}')"> ✕ </button>
                </div>
            </div>
            
            <div class="qrcode" id="qrcode-${item.id}"></div>
        `;

        historyList.appendChild(li);

        // تولید QR Code فقط برای لینک‌های فعال
        if (expired) return;

        const qrContainer = document.getElementById(`qrcode-${item.id}`);
        if (qrContainer.innerHTML !== "") return;

        new QRCode(qrContainer, {
            text: item.short,
            width: 100,
            height: 100
        });
    });
}


// ==================== مدیریت کلیک روی لینک ====================

/**
 * مدیریت کلیک روی لینک کوتاه در تاریخچه
 */
function handleLinkClick(event, link, expired) {
    event.preventDefault();

    if (expired) {
        Swal.fire({
            icon: "error",
            title: "لینک منقضی شده است"
        });
        return;
    }

    copyLink(link);
}


// ==================== حذف لینک‌های منقضی شده ====================

// حذف خودکار لینک‌های منقضی شده از تاریخچه
history = history.filter(item => !isExpired(item));
localStorage.setItem("history", JSON.stringify(history));


// ==================== فرمت زمان باقی‌مانده ====================

/**
 * تبدیل میلی‌ثانیه به فرمت زمان خوانا (ساعت:دقیقه:ثانیه)
 */
function formatTime(ms) {
    if (ms <= 0) {
        return "منقضی شده";
    }

    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return `${String(hours).padStart(2, "0")} : ${String(minutes).padStart(2, "0")} : ${String(seconds).padStart(2, "0")}`;
}


// ==================== به‌روزرسانی تایمرها ====================

/**
 * به‌روزرسانی زنده تایمر تمام لینک‌ها هر ثانیه
 */
function updateTimers() {
    history.forEach(item => {
        const timerEl = document.getElementById(`timer-${item.id}`);
        if (!timerEl) return;

        if (!item.expiresAt) {
            timerEl.innerText = "♾ بدون انقضا";
            return;
        }

        const diff = item.expiresAt - Date.now();

        if (diff <= 0) {
            renderHistory(history); // رندر مجدد در صورت انقضا
            return;
        }

        timerEl.innerText = formatTime(diff);
    });
}

// اجرای تایمر هر ثانیه
setInterval(updateTimers, 1000);


// ==================== حذف لینک ====================

/**
 * حذف یک لینک از تاریخچه با امکان بازگردانی
 */
function deleteItem(id) {
    const index = history.findIndex(item => item.id == id);
    if (index === -1) return;

    const deletedItem = history[index];

    history.splice(index, 1);
    localStorage.setItem("history", JSON.stringify(history));
    renderHistory(history);

    // نمایش پیام با امکان Undo
    Swal.fire({
        toast: true,
        position: "bottom",
        icon: "warning",
        title: "لینک حذف شد",
        showConfirmButton: true,
        confirmButtonText: "بازگردانی",
        timer: 5000,
        timerProgressBar: true
    }).then((result) => {
        if (result.isConfirmed) {
            history.unshift(deletedItem);
            localStorage.setItem("history", JSON.stringify(history));
            renderHistory(history);
        }
    });
}


// ==================== جستجو ====================

//جست و جو در تاریخچه
searchInput.addEventListener("input", (e) => {
    const value = e.target.value.toLowerCase();

    const filtered = history.filter(item =>
        item.original.toLowerCase().includes(value) ||
        item.short.toLowerCase().includes(value)
    );

    renderHistory(filtered);
});


// ==================== نمایش اولیه ====================

renderHistory(history);


// ==================== کپی لینک ====================

/**
 * کپی کردن لینک کوتاه در کلیپ‌بورد
 */
async function copyLink(link) {
    try {
        await navigator.clipboard.writeText(link);

        Swal.fire({
            toast: true,
            position: "top-end",
            icon: "success",
            title: "لینک کپی شد",
            showConfirmButton: false,
            timer: 2000
        });
    } catch {
        Swal.fire({
            icon: "error",
            title: "کپی انجام نشد"
        });
    }
}


// ==================== اشتراک‌ گذاری ====================

/**
 * اشتراک‌ گذاری لینک با Web Share API
 */
async function shareLink(link, expired) {
    if (expired) {
        Swal.fire({
            icon: "error",
            title: "لینک منقضی شده"
        });
        return;
    }

    if (navigator.share) {
        await navigator.share({
            title: "Short Link",
            text: "لینک کوتاه شده",
            url: link
        });
    } else {
        Swal.fire({
            icon: "info",
            title: "مرورگر پشتیبانی نمی‌کند"
        });
    }
}


// ==================== هدایت خودکار ====================

/**
 * بررسی پارامتر code در URL و هدایت به لینک اصلی (در صورت وجود)
 */
function redirectToOriginalUrl() {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");

    if (!code) return;

    const foundLink = history.find(item => item.code === code);

    if (!foundLink) {
        Swal.fire({
            icon: "error",
            title: "لینک پیدا نشد"
        });
        return;
    }

    if (isExpired(foundLink)) {
        Swal.fire({
            icon: "error",
            title: "لینک منقضی شده"
        });
        return;
    }

    window.location.href = foundLink.original;
}

// اجرای تابع هدایت در بارگذاری صفحه
redirectToOriginalUrl();