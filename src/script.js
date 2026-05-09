function nav(target, el) {
    if(target === "#results") results();

    if (el && el.disabled) return;
    ui("#load"); 
    
    setTimeout(() => {
        ui(target);
    }, Math.floor(Math.random() * (1000 - 500 + 1)) + 500);
};

//Data
let model;
let g_firmware;
let registered;

//Model Verification
(async () => {
    const response = await fetch("https://kindlemodding.org/models.json");
    const models = await response.json();
    let invalid = false;

    const parse = (s) => {
        const serial = s.toUpperCase().replace(/\s/g, "");

        const v1 = serial[0] === "G";
        return {
            ver: v1 ? 1 : 0,
            code: v1 ? serial.substring(3, 6) : serial.substring(2, 4)
        };
    };

    document.querySelector("#serial").addEventListener("input", (e) => {
        const val = e.target.value.toUpperCase().replace(/\s/g, "");
        const info = parse(e.target.value);
        const name = document.querySelector("#name");
        const codename = document.querySelector("#codename");
        const release = document.querySelector("#release");
        const wrapper = document.querySelector("#wrapper1");
        const next = document.querySelector("#next1");
        const table = document.querySelector("table");
    
        table.classList.add("hidden");
        next.setAttribute("disabled", "");
    
        const old = wrapper.querySelector("output.invalid");
        if (old) old.remove();
        wrapper.classList.remove("invalid");
        invalid = false;

        if (!info) return;
        if (!val.length > 0) return;

        const found = models.find(k => 
            k.serial_version >= info.ver && info.code in k.device_codes
        );

        if(found) {
            name.textContent = found.amazon_name;
            codename.textContent = found.generation_nickname;
            release.textContent = found.release_year;

            table.classList.add("active");
            next.removeAttribute("disabled");

            model = found.generation_nickname;
        } else {
            wrapper.classList.add("invalid");

            const err = document.createElement("output");
            err.classList.add("invalid");

            err.textContent = "Invalid Serial!";
            wrapper.appendChild(err);

            table.classList.remove("active");
            next.setAttribute("disabled", "");

            model = "";
            invalid = true;
        };
    });
})();

//Firmware 'Verification'
document.querySelector("#firmware").addEventListener("input", (e) => {
    const wrapper = document.querySelector("#wrapper2");
    const next2 = document.querySelector("#next2");
    
    //Only Allow 0-9, '.'
    e.target.value = e.target.value.replace(/[^0-9.]/g, "");
    
    const val = e.target.value;
    const firmware = /^\d{1,2}(\.\d{1,2}){1,5}$/;

    const old = wrapper.querySelector("output.invalid");
    if (old) old.remove();
    wrapper.classList.remove("invalid");

    if (val.length === 0) {
        next2.setAttribute("disabled", "");
        return;
    }

    if (firmware.test(val)) {
        next2.removeAttribute("disabled");

        g_firmware = val;
    } else {
        next2.setAttribute("disabled", "");

        wrapper.classList.add("invalid");
        const err = document.createElement("output");
        err.classList.add("invalid");
        err.textContent = "Invalid Format (E.g. 5.18.1)";
        wrapper.appendChild(err);

        g_firmware = "";
    }
});

//Blacklist Status
const yes = document.querySelector("#yes");
const no = document.querySelector("#no");
const next3 = document.querySelector("#next3");

yes.addEventListener("click", () => {
    next3.removeAttribute("disabled");
    
    if(registered === undefined || registered === false) {
        no.classList.remove("active");
        yes.classList.add("active");

        registered = true;
    };
});

no.addEventListener("click", () => {
    next3.removeAttribute("disabled");

    if(registered === undefined || registered === true) {
        yes.classList.remove("active"); //If registered
        no.classList.add("active");

        registered = false;
    };
});

function versions(v1, v2) {
    const a = v1.split(".").map(Number);
    const b = v2.split(".").map(Number);
    const len = Math.max(a.length, b.length);
    
    for (let i = 0; i < len; i++) {
        const num1 = a[i] || 0;
        const num2 = b[i] || 0;
        if (num1 > num2) return 1;
        if (num1 < num2) return -1;
    }
    return 0;
}

async function results() {
    const response = await fetch("/jailbreaks.json");
    const data = await response.json();

    const result = document.querySelector("#result");
    const next4 = document.querySelector("#next4");
    
    const matches = data.filter(jb => {
        if (!jb.models.includes(model)) return false;
        if (jb.registration && !registered) return false;

        return jb.firmwares.some(rule => {
            if (rule.models && !rule.models.includes("all") && !rule.models.includes(model)) {
                return false;
            };

            if (rule.outliers && rule.outliers.includes(g_firmware)) return true;

            const min = versions(g_firmware, rule.min) >= 0;
            const max = versions(g_firmware, rule.max) <= 0;
            return min && max;
        });
    });

    matches.sort((a, b) => {
        if (a.registration === b.registration) return 0; 
        return a.registration ? 1 : -1; //No Registration Priority
    });

    if (matches.length > 0) {
        const best = matches[0];

        result.textContent = best.name;
        next4.setAttribute("onclick", `document.location = "${best.url}";`);
        next4.removeAttribute("disabled");
    } else {
        next4.removeAttribute("onclick");
        next4.setAttribute("disabled", "");
        result.textContent = "None Available";
    };
}
