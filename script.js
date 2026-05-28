const urlInput = document.getElementById("urlInput");
const expireSelect = document.getElementById("expireSelect");
const shortBtn = document.getElementById("shortBtn");

const resultBox = document.getElementById("resultBox");
const shortLink = document.getElementById("shortLink");

const historyList = document.getElementById("historyList");

const searchInput = document.getElementById("searchInput");


// گرفتن تاریخچه
let history = JSON.parse(localStorage.getItem("history")) || [];







// بررسی معتبر بودن لینک
function validateURL(url) {

    if (!url) {
        return {
            valid: false,
            message: "لطفاً یک لینک وارد کن"
        };
    }

    if (!url.startsWith("http://") &&
        !url.startsWith("https://")) {
        return {
            valid: false,
            message: "لینک باید با http:// یا https:// شروع شود"
        };
    }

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


// کوتاه کردن لینک
async function shortenURL() {


    const url = urlInput.value.trim();

    // اعتبارسنجی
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



        shortBtn.disabled = true;
        shortBtn.innerText = "در حال ساخت...";

        await new Promise(resolve =>
            setTimeout(resolve, 1500)
        );

        const randomCode =
            Math.random()
                .toString(36)
                .substring(2, 8);

        const data =
            `${window.location.origin}?code=${randomCode}`;

        shortBtn.disabled = false;

        shortBtn.innerText = "کوتاه کن";


        // نمایش خروجی
        resultBox.style.display = "block";

        shortLink.href = data;

        shortLink.innerText = data;

        // نمایش زمان انقضا لینک
        const expireHours =
            parseInt(expireSelect.value);

        let expiresAt = null;

        if (expireHours > 0) {

            expiresAt =
                Date.now()
                +
                expireHours
                * 60
                * 60
                * 1000;

        }



        //  ذخیره در تاریخچه به همراه زمان
        history.unshift({

            id: Date.now(),

            code: randomCode,

            original: url,

            short: data,

            createdAt: new Date().toLocaleString(),

            expiresAt: expiresAt

        });

        // ذخیره در LocalStorage
        localStorage.setItem("history", JSON.stringify(history));

        // رندر مجدد
        renderHistory(history);

    }

    catch (error) {
        shortBtn.disabled = false;

        shortBtn.innerText = "کوتاه کن";
        Swal.fire({
            icon: "error",
            title: "خطا",
            text: "مشکلی رخ داده است"
        });

    }

}


// رویداد دکمه
shortBtn.addEventListener("click", shortenURL);


// تاریخ انقضا
function isExpired(item) {

    if (!item.expiresAt)
        return false;

    return Date.now() > item.expiresAt;

}



// نمایش تاریخچه
function renderHistory(items) {

    historyList.innerHTML = "";

    items.forEach((item, index) => {

        const expired = isExpired(item);

        const li = document.createElement("li");

        li.className = expired ? "history-item expired" : "history-item";

        li.innerHTML = `
    
      <div class="link-info">

        <span class="original-link">${item.original}</span>

        <a class="short-link" href="${expired ? "#" : item.short}" target="_blank" onclick="handleLinkClick(event,'${item.short}', ${expired})"> ${expired ? "لینک منقضی شده" : item.short} </a>

        <small> ${item.createdAt || "زمان ثبت نشده"} </small>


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

        if (expired) return;
        
        const qrContainer =document.getElementById(`qrcode-${item.id}`);

        if (qrContainer.innerHTML !== "")
            return;

        new QRCode(qrContainer, {

            text: item.short,

            width: 100,

            height: 100

        });



    });

}

// مدیریت کلیک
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

// حذف خودکار لینک های منقضی شده
history = history.filter(item => !isExpired(item));

localStorage.setItem("history", JSON.stringify(history));





// تابع تایمر انقضا
function formatTime(ms) {

    if (ms <= 0) {

        return "منقضی شده";

    }

    const totalSeconds =
        Math.floor(ms / 1000);

    const hours =
        Math.floor(totalSeconds / 3600);

    const minutes =
        Math.floor(
            (totalSeconds % 3600) / 60
        );

    const seconds =
        totalSeconds % 60;

    return `
    ${String(hours).padStart(2, "0")} : ${String(minutes).padStart(2, "0")} : ${String(seconds).padStart(2, "0")}
  `;

}

function updateTimers() {

    history.forEach(item => {

        const timerEl =
            document.getElementById(
                `timer-${item.id}`
            );

        if (!timerEl) return;

        if (!item.expiresAt) {
            timerEl.innerText = "♾ بدون انقضا";
            return;
        }

        const diff =
            item.expiresAt - Date.now();

        if (diff <= 0) {

            renderHistory(history);

            return;

        }

        timerEl.innerText =
            formatTime(diff);

    });

}

setInterval(() => {

    updateTimers();

}, 1000);


// حذف دیتا به همراه امکان بازگردانی

function deleteItem(id) {

    const index = history.findIndex(item => item.id == id);
    if (index === -1) return;
    const deletedItem = history[index];

    history.splice(index, 1);

    localStorage.setItem("history", JSON.stringify(history));

    renderHistory(history);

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





// جست و جو
searchInput.addEventListener("input",
    (e) => {

        const value =
            e.target.value.toLowerCase();

        const filtered =
            history.filter(item =>

                item.original
                    .toLowerCase()
                    .includes(value)

                ||

                item.short
                    .toLowerCase()
                    .includes(value)

            );
        renderHistory(filtered);

    }
);



renderHistory(history);




// کپی خودکار لینک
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

    }
    catch {

        Swal.fire({

            icon: "error",

            title: "کپی انجام نشد"

        });

    }

}


// بخش اشتراک گذاری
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

    }

    else {

        Swal.fire({

            icon: "info",

            title: "مرورگر پشتیبانی نمی‌کند"

        });

    }

}

function redirectToOriginalUrl() {

    const params =
        new URLSearchParams(
            window.location.search
        );

    const code =
        params.get("code");

    if (!code) return;

    const foundLink =
        history.find(item =>
            item.code === code
        );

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

    window.location.href =
        foundLink.original;

}

redirectToOriginalUrl();